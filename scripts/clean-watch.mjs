#!/usr/bin/env node
/**
 * LocalSeed Cargo 旧指纹即时清理守护进程
 *
 * 相对定期任务（register-clean-task.ps1）的区别：
 *   - 事件驱动：递归监听 target/ 与 apps/src-tauri/target/，出现新的构建指纹/增量目录后
 *     防抖触发清理（默认 1.2s 静默后执行），构建完成即可回收旧指纹；
 *   - 周期兜底：每 --interval 秒做一次轻量扫描，补齐事件丢失、构建节奏太密
 *     以及保护窗到期后的延迟清理；
 *   - 保护窗：--grace 秒内仍有改动的目录（正在编译 / rust-analyzer 使用中）一律跳过，
 *     叠加每组保留最新 --keep 份，避免误删当前构建；
 *   - 单实例：同一工作区仅允许一个守护进程（锁文件位于系统临时目录）；
 *   - 范围收敛：仅处理 Cargo target 旧指纹/临时目录（cargoOnly），不触碰
 *     node_modules/.vite、dist、源码与 .git。
 *
 * 用法：
 *   node scripts/clean-watch.mjs                       # 常驻守护（推荐配合登录自启）
 *   node scripts/clean-watch.mjs --once                # 立即清理一次后退出
 *   node scripts/clean-watch.mjs --once --dry-run -v   # 仅预览计划
 *   node scripts/clean-watch.mjs --keep 2 --grace 30 --interval 20
 *   node scripts/clean-watch.mjs --log target/.clean-watch.log
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { prune } from './clean-cache.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MB = 1024 * 1024
const GB = 1024 * 1024 * 1024

const HELP = `LocalSeed Cargo 旧指纹即时清理守护进程

用法：
  node scripts/clean-watch.mjs [选项]

选项：
  --once            立即执行一次清理后退出（不驻留）
  --dry-run         仅预览清理计划，不删除（常驻模式可持续观察）
  --keep <N>        每个 crate/pkg 保留最新 N 份指纹（默认 2）
  --grace <秒>      N 秒内有改动的目录视为活跃，暂不清理（默认 30；0 = 关闭保护窗）
  --interval <秒>   周期兜底扫描间隔（默认 20）
  --debounce <毫秒> 检测到变化后的防抖等待（默认 1200）
  --with-size       统计待清理体积（较慢，默认关闭）
  --log <文件>      同时把日志追加写入文件
  --verbose, -v     输出详细条目与保留信息
  --help, -h        显示本帮助

示例：
  pnpm clean:watch                 # 常驻即时清理
  pnpm clean:now                   # 立即清理一次
  node scripts/clean-watch.mjs --once --dry-run --verbose
  node scripts/clean-watch.mjs --keep 2 --grace 60 --interval 30
`

function parseArgs(argv) {
  const args = {
    keep: 2,
    graceSec: 30,
    intervalSec: 20,
    debounceMs: 1200,
    once: false,
    dryRun: false,
    verbose: false,
    withSize: false,
    logFile: '',
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const takeValue = () => {
      const v = argv[++i]
      if (v === undefined || v.startsWith('--')) throw new Error(`参数 ${a} 缺少取值`)
      return v
    }
    if (a === '--once') args.once = true
    else if (a === '--dry-run') args.dryRun = true
    else if (a === '--verbose' || a === '-v') args.verbose = true
    else if (a === '--with-size') args.withSize = true
    else if (a === '--help' || a === '-h') args.help = true
    else if (a === '--keep') args.keep = Math.max(1, Number.parseInt(takeValue(), 10) || 2)
    else if (a.startsWith('--keep=')) args.keep = Math.max(1, Number.parseInt(a.slice(7), 10) || 2)
    else if (a === '--grace') args.graceSec = Math.max(0, Number.parseFloat(takeValue()) || 0)
    else if (a.startsWith('--grace=')) args.graceSec = Math.max(0, Number.parseFloat(a.slice(8)) || 0)
    else if (a === '--interval') args.intervalSec = Math.max(2, Number.parseFloat(takeValue()) || 20)
    else if (a.startsWith('--interval=')) args.intervalSec = Math.max(2, Number.parseFloat(a.slice(11)) || 20)
    else if (a === '--debounce') args.debounceMs = Math.max(100, Number.parseInt(takeValue(), 10) || 1200)
    else if (a.startsWith('--debounce=')) args.debounceMs = Math.max(100, Number.parseInt(a.slice(11), 10) || 1200)
    else if (a === '--log') args.logFile = takeValue()
    else if (a.startsWith('--log=')) args.logFile = a.slice(6)
    else throw new Error(`未知参数：${a}（使用 --help 查看用法）`)
  }
  return args
}

function fmt(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

let args
try {
  args = parseArgs(process.argv.slice(2))
} catch (e) {
  console.error(`[clean-watch] 参数错误：${e.message}`)
  process.exit(2)
}
if (args.help) {
  console.log(HELP)
  process.exit(0)
}
if (!fs.existsSync(path.join(ROOT, 'Cargo.toml')) && !fs.existsSync(path.join(ROOT, 'package.json'))) {
  console.error(`[clean-watch] 工作区根目录识别失败：${ROOT}`)
  process.exit(2)
}

const logFileAbs = args.logFile ? path.resolve(ROOT, args.logFile) : ''
if (logFileAbs) {
  try {
    fs.mkdirSync(path.dirname(logFileAbs), { recursive: true })
  } catch {
    /* ignore */
  }
}

function stamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function log(message) {
  const line = `[${stamp()}] [clean-watch] ${message}`
  console.log(line)
  if (!logFileAbs) return
  try {
    fs.appendFileSync(logFileAbs, line + '\n', 'utf8')
  } catch {
    /* ignore */
  }
}

function runClean(reason) {
  const startedAt = Date.now()
  try {
    const res = prune({
      keep: args.keep,
      minAgeMs: Math.round(args.graceSec * 1000),
      cargoOnly: true,
      measureSize: args.withSize,
      verbose: args.verbose,
      dryRun: args.dryRun,
    })
    const cost = Date.now() - startedAt
    if (res.skippedBusy) {
      if (args.verbose) log(`${reason}：检测到 cargo/rustc 正在编译，跳过清理（${cost}ms）`)
      return res
    }
    if (res.count === 0) {
      if (args.verbose) log(`${reason}：无旧指纹需要清理（${cost}ms）`)
      return res
    }
    if (args.dryRun) {
      if (args.verbose) {
        for (const item of res.plan) log(`  计划清理 ${item.path}  [${item.reason}]`)
      }
      log(`${reason}：计划清理 ${res.count} 项旧指纹${args.withSize ? `（约 ${fmt(res.totalBytes)}）` : ''}（${cost}ms）`)
      return res
    }
    const failNote = res.failed.length ? `，${res.failed.length} 项被占用跳过` : ''
    const sizeNote = args.withSize && res.freed > 0 ? `，释放约 ${fmt(res.freed)}` : ''
    log(`${reason}：已清理 ${res.removed}/${res.count} 项旧指纹${sizeNote}${failNote}（${cost}ms）`)
    return res
  } catch (e) {
    log(`${reason}：清理异常 ${e?.message || e}`)
    return null
  }
}

const TARGET_ROOTS = [path.join(ROOT, 'target'), path.join(ROOT, 'apps', 'src-tauri', 'target')]
const watchers = new Map()
let debounceTimer = null
let pendingReason = ''
let pollTimer = null

function acquireLock() {
  const id = crypto.createHash('sha1').update(ROOT.toLowerCase()).digest('hex').slice(0, 12)
  const lockPath = path.join(os.tmpdir(), `localseed-clean-watch-${id}.lock`)
  try {
    if (fs.existsSync(lockPath)) {
      const pid = Number.parseInt(fs.readFileSync(lockPath, 'utf8').trim(), 10)
      if (pid && pid !== process.pid && isPidAlive(pid)) {
        log(`已有守护进程在运行（PID ${pid}），本实例退出。`)
        return null
      }
    }
    fs.writeFileSync(lockPath, String(process.pid), 'utf8')
    return lockPath
  } catch (e) {
    log(`单实例锁不可用，继续运行：${e?.message || e}`)
    return ''
  }
}

function isPidAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return e?.code === 'EPERM'
  }
}

function releaseLock(lockPath) {
  if (!lockPath) return
  try {
    const pid = Number.parseInt(fs.readFileSync(lockPath, 'utf8').trim(), 10)
    if (pid === process.pid) fs.unlinkSync(lockPath)
  } catch {
    /* ignore */
  }
}

function schedule(reason) {
  pendingReason = reason
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    const r = pendingReason
    pendingReason = ''
    runClean(r)
  }, args.debounceMs)
}

function refreshWatchers() {
  for (const [root, watcher] of watchers) {
    if (!fs.existsSync(root)) {
      try {
        watcher.close()
      } catch {
        /* ignore */
      }
      watchers.delete(root)
    }
  }
  for (const root of TARGET_ROOTS) {
    if (watchers.has(root) || !fs.existsSync(root)) continue
    try {
      const watcher = fs.watch(root, { recursive: true }, (_event, filename) => {
        if (filename && String(filename).includes('.clean-watch')) return
        schedule('检测到 target 变化')
      })
      watcher.on('error', (err) => {
        log(`监听 ${path.relative(ROOT, root)} 失败，改由周期扫描兜底：${err?.message || err}`)
        try {
          watcher.close()
        } catch {
          /* ignore */
        }
        watchers.delete(root)
      })
      watchers.set(root, watcher)
      if (args.verbose) log(`开始监听 ${path.relative(ROOT, root)}`)
    } catch (e) {
      log(`无法监听 ${path.relative(ROOT, root)}，改由周期扫描兜底：${e?.message || e}`)
    }
  }
}

if (args.once) {
  runClean('单次即时清理')
  process.exit(0)
}

const lockPath = acquireLock()
if (lockPath === null) process.exit(0)
process.on('exit', () => releaseLock(lockPath))

log(`启动即时清理守护进程（每组保留 ${args.keep} 份 · 保护窗 ${args.graceSec}s · 兜底扫描 ${args.intervalSec}s${args.dryRun ? ' · 仅预览' : ''}）`)

refreshWatchers()
runClean('启动清理')

pollTimer = setInterval(() => {
  refreshWatchers()
  runClean('周期兜底扫描')
}, Math.round(args.intervalSec * 1000))

function shutdown(signal) {
  clearTimeout(debounceTimer)
  clearInterval(pollTimer)
  for (const watcher of watchers.values()) {
    try {
      watcher.close()
    } catch {
      /* ignore */
    }
  }
  watchers.clear()
  releaseLock(lockPath)
  log(`收到 ${signal}，守护进程退出。`)
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGBREAK', () => shutdown('SIGBREAK'))
