#!/usr/bin/env node
/**
 * LocalSeed 缓存清理脚本（安全、可逆、不触碰源码与 .git）
 *
 * 用法：
 *   node scripts/clean-cache.mjs                        # 安全模式（保留每组最新 keep 份，交互确认）
 *   node scripts/clean-cache.mjs --dry-run              # 仅预览可回收空间，不删除
 *   node scripts/clean-cache.mjs --yes                 # 非交互确认（定时任务使用）
 *   node scripts/clean-cache.mjs --keep 2 --days 2 --yes
 *   node scripts/clean-cache.mjs --full --yes          # 全量清理 Cargo target（彻底释放，重建较慢）
 *   node scripts/clean-cache.mjs --full --include-dist --yes
 *
 * 参数：
 *   --dry-run         仅统计与打印计划，不实际删除
 *   --yes             跳过交互确认（非 TTY 时必须提供）
 *   --full            删除整个 Cargo target 目录（target/、apps/src-tauri/target/），彻底释放空间
 *   --include-dist    同时清理 apps/dist/ 与 dist/（前端构建产物）
 *   --keep <N>        每种 crate 保留最新的构建指纹/增量目录数量（默认 2）
 *   --days <N>        仅删除最近 N 天未更新的旧指纹（0 = 不限时间，默认 0；保守模式可设 2）
 *   --min-age <秒>    仅删除最近 N 秒内无改动的旧指纹（保护正在编译的目录，默认 0）
 *   --cargo-only      仅清理 Cargo target 旧指纹/临时目录，不触碰 .vite 与 dist
 *   --no-size         不递归统计待删体积（更快，适合构建后即时钩子/守护进程）
 *   --verbose         打印每个被删除/保留的条目
 *   --json            以 JSON 输出汇总结果
 *   --force           即使检测到 cargo/rustc 正在编译也执行删除（不推荐）
 *   --help            显示帮助
 *
 * 模块导出（供 clean-watch.mjs / watch-lib.mjs 复用）：
 *   isCargoBuildBusy()  当前工作区是否有 cargo/rustc 正在编译
 *   buildPlan(options)  仅计算清理计划（不删除）
 *   prune(options)      计算并执行清理，返回 { count, totalBytes, removed, freed, failed, plan, skippedBusy }
 *
 * 默认安全模式清理对象：
 *   1. target/<profile>/incremental/<crate>-<hash>：每个 crate 仅保留最新 keep 份
 *   2. target/<profile>/build/<pkg>/<hash>：每个包仅保留最新 keep 份（旧特征/命令指纹）
 *   3. target/flycheck*、target/tmp 等临时目录
 *   4. node_modules/.vite 与 apps/node_modules/.vite（Vite 依赖预构建缓存，自动重建）
 *   5. --include-dist 时清理 apps/dist/ 与 dist/
 *
 * 不会清理：.git、apps/src、apps/src-tauri/src、crates 源码、packages、docs、examples、
 * node_modules 业务包（仅 .vite 缓存）。
 */
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MB = 1024 * 1024
const GB = 1024 * 1024 * 1024

function fmt(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

function parseArgs(argv) {
  const args = {
    dryRun: false,
    yes: false,
    full: false,
    includeDist: false,
    keep: 2,
    days: 0,
    minAgeMs: 0,
    cargoOnly: false,
    measureSize: true,
    verbose: false,
    json: false,
    force: false,
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const takeValue = () => {
      const v = argv[++i]
      if (v === undefined || v.startsWith('--')) throw new Error(`参数 ${a} 缺少取值`)
      return v
    }
    if (a === '--dry-run') args.dryRun = true
    else if (a === '--yes' || a === '-y') args.yes = true
    else if (a === '--full') args.full = true
    else if (a === '--include-dist') args.includeDist = true
    else if (a === '--cargo-only') args.cargoOnly = true
    else if (a === '--no-size') args.measureSize = false
    else if (a === '--verbose' || a === '-v') args.verbose = true
    else if (a === '--json') args.json = true
    else if (a === '--force') args.force = true
    else if (a === '--help' || a === '-h') args.help = true
    else if (a === '--keep') args.keep = Math.max(1, Number.parseInt(takeValue(), 10) || 2)
    else if (a.startsWith('--keep=')) args.keep = Math.max(1, Number.parseInt(a.slice(7), 10) || 2)
    else if (a === '--days') args.days = Math.max(0, Number.parseFloat(takeValue()) || 0)
    else if (a.startsWith('--days=')) args.days = Math.max(0, Number.parseFloat(a.slice(7)) || 0)
    else if (a === '--min-age') args.minAgeMs = Math.max(0, Number.parseFloat(takeValue()) || 0) * 1000
    else if (a.startsWith('--min-age=')) args.minAgeMs = Math.max(0, Number.parseFloat(a.slice(10)) || 0) * 1000
    else throw new Error(`未知参数：${a}（使用 --help 查看用法）`)
  }
  return args
}

const HELP = `LocalSeed 缓存清理脚本

用法：
  node scripts/clean-cache.mjs [选项]

选项：
  --dry-run         仅预览，不删除任何文件
  --yes, -y         非交互确认（定时任务必须携带）
  --full            删除整个 Cargo target 目录（target/、apps/src-tauri/target/），彻底释放空间
  --include-dist    同时清理 apps/dist/ 与 dist/（前端构建产物）
  --keep <N>        每个 crate/pkg 保留最新 N 份构建指纹（默认 2）
  --days <N>        仅删除最近 N 天未更新的旧指纹（0 = 不限时间，默认 0）
  --min-age <秒>    仅删除最近 N 秒内无改动的旧指纹（保护正在编译的目录，默认 0）
  --cargo-only      仅清理 Cargo target 旧指纹，不触碰 .vite 与 dist
  --no-size         跳过体积统计（更快）
  --verbose, -v     输出详细条目
  --json            输出 JSON 汇总
  --force           即使 cargo/rustc 正在编译也删除（可能打断构建）
  --help, -h        显示本帮助

示例：
  pnpm clean:cache:dry          # 预览安全清理可回收空间
  pnpm clean:cache              # 安全清理（交互确认）
  pnpm clean:cache:full         # 全量清理 Cargo target
`

function assertInsideRoot(p) {
  const resolved = path.resolve(p)
  const rel = path.relative(ROOT, resolved)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`拒绝操作工作区之外的路径：${resolved}`)
  }
  return resolved
}

/** 目录/文件占用（字节）；不跟随符号链接 */
function sizeOf(targetPath, depth = 0) {
  if (depth > 64) return 0
  let total = 0
  let st
  try {
    st = fs.lstatSync(targetPath)
  } catch {
    return 0
  }
  if (st.isSymbolicLink()) return 0
  if (st.isFile()) return st.size
  if (!st.isDirectory()) return 0
  let entries
  try {
    entries = fs.readdirSync(targetPath)
  } catch {
    return 0
  }
  for (const name of entries) {
    total += sizeOf(path.join(targetPath, name), depth + 1)
  }
  return total
}

/** 取目录及其一层子项的最近修改时间（避免递归扫描大量文件） */
function recentMtime(dirPath) {
  let latest = 0
  try {
    const st = fs.lstatSync(dirPath)
    if (st.isSymbolicLink()) return 0
    latest = st.mtimeMs
    if (st.isDirectory()) {
      const entries = fs.readdirSync(dirPath).slice(0, 50)
      for (const name of entries) {
        try {
          const cs = fs.lstatSync(path.join(dirPath, name))
          if (cs.mtimeMs > latest) latest = cs.mtimeMs
        } catch {
          /* ignore */
        }
      }
    }
  } catch {
    /* ignore */
  }
  return latest
}

function listDirs(dirPath) {
  try {
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.isSymbolicLink())
      .map((d) => d.name)
  } catch {
    return []
  }
}

function removeEntry(p) {
  const target = assertInsideRoot(p)
  try {
    fs.rmSync(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e?.code || e?.message || String(e) }
  }
}

let busyCache = { at: 0, value: false }

function tasklistHasImage(image) {
  const out = execFileSync('tasklist', ['/FI', `IMAGENAME eq ${image}`, '/NH', '/FO', 'CSV'], {
    encoding: 'buffer',
    windowsHide: true,
    timeout: 4000,
  })
  const text = `${out.toString('utf8')}\n${out.toString('latin1')}`.toLowerCase()
  return text.includes(image.toLowerCase())
}

function detectCargoBuildBusy() {
  if (process.platform === 'win32') {
    return tasklistHasImage('rustc.exe') || tasklistHasImage('cargo.exe')
  }
  const out = execFileSync('ps', ['-A', '-o', 'comm='], { encoding: 'utf8', timeout: 4000 })
  return out.split(/\n/).some((line) => {
    const name = line.trim().split(/[\\/]/).pop()
    return name === 'cargo' || name === 'rustc'
  })
}

/** 本机是否有 cargo/rustc 正在编译。检测失败时按忙碌处理，避免误删构建目录。 */
export function isCargoBuildBusy() {
  const now = Date.now()
  if (now - busyCache.at < 250) return busyCache.value
  try {
    const value = detectCargoBuildBusy()
    busyCache = { at: now, value }
    return value
  } catch {
    busyCache = { at: now, value: true }
    return true
  }
}

function targetRoots() {
  return [path.join(ROOT, 'target'), path.join(ROOT, 'apps', 'src-tauri', 'target')].filter((p) =>
    fs.existsSync(p),
  )
}

function viteCacheDirs() {
  return [path.join(ROOT, 'node_modules', '.vite'), path.join(ROOT, 'apps', 'node_modules', '.vite')].filter(
    (p) => fs.existsSync(p),
  )
}

function distDirs() {
  return [path.join(ROOT, 'apps', 'dist'), path.join(ROOT, 'dist')].filter((p) => fs.existsSync(p))
}

/** 收集待删除计划（不执行） */
export function buildPlan(options = {}) {
  const args = {
    keep: 2,
    days: 0,
    full: false,
    includeDist: false,
    minAgeMs: 0,
    cargoOnly: false,
    measureSize: true,
    verbose: false,
    ...options,
  }
  const plan = []
  const candidates = []
  const roots = targetRoots()
  const cutoffMs = args.days > 0 ? Date.now() - args.days * 86400 * 1000 : 0
  const hotMs = args.minAgeMs > 0 ? Date.now() - args.minAgeMs : 0
  const measureSize = args.measureSize !== false

  const tooRecent = (mtime) => (cutoffMs > 0 && mtime > cutoffMs) || (hotMs > 0 && mtime > hotMs)

  const add = (p, reason, extra = {}) => {
    const size = extra.size ?? (measureSize ? sizeOf(p) : 0)
    plan.push({ path: path.relative(ROOT, p) || '.', abs: p, reason, size, ...extra })
  }

  if (args.full) {
    for (const t of roots) add(t, '全量清理 Cargo target 目录')
    if (!args.cargoOnly) {
      for (const vite of viteCacheDirs()) add(vite, 'Vite 依赖预构建缓存')
      if (args.includeDist) {
        for (const dist of distDirs()) add(dist, '前端构建产物 dist/')
      }
    }
    return plan
  }

  for (const targetRoot of roots) {
    // flycheck / tmp 临时目录（同样受保护窗约束，避免误删正在使用的临时目录）
    for (const name of listDirs(targetRoot)) {
      if (/^flycheck/.test(name) || name === 'tmp') {
        const p = path.join(targetRoot, name)
        const mtime = recentMtime(p)
        if (tooRecent(mtime)) continue
        add(p, 'Cargo 临时/flycheck 目录', { mtime })
      }
    }
    // 各构建配置目录（debug / release / 交叉目标）
    for (const profile of listDirs(targetRoot)) {
      if (profile.startsWith('.')) continue
      const profileDir = path.join(targetRoot, profile)

      // incremental：Cargo 1.100 布局为 incremental/<crate>-<hash>（扁平），按 crate 分组保留最新 keep 份
      const incDir = path.join(profileDir, 'incremental')
      const incGroups = new Map()
      for (const name of listDirs(incDir)) {
        const p = path.join(incDir, name)
        const m = name.match(/^(.*)-[0-9a-z]{8,}$/)
        const group = m ? m[1] : name
        if (!incGroups.has(group)) incGroups.set(group, [])
        incGroups.get(group).push({ name, p, mtime: recentMtime(p) })
      }
      for (const [group, dirs] of incGroups) {
        dirs.sort((a, b) => b.mtime - a.mtime)
        dirs.forEach((d, idx) => {
          if (idx < args.keep) {
            if (args.verbose) candidates.push(`保留 incremental ${path.relative(ROOT, d.p)}（${group} 最新 ${idx + 1}/${args.keep}）`)
            return
          }
          if (tooRecent(d.mtime)) return
          add(d.p, `旧增量缓存（${group} 保留最新 ${args.keep} 份）`, { mtime: d.mtime })
        })
      }

      // build/<pkg>/<hash>（Cargo 1.100 布局；兼容旧版 build/<pkg>-<hash>）
      const buildDir = path.join(profileDir, 'build')
      const buildGroups = new Map()
      for (const entry of listDirs(buildDir)) {
        const entryPath = path.join(buildDir, entry)
        if (/-[0-9a-f]{16}$/.test(entry)) {
          const group = entry.replace(/-[0-9a-f]{16}$/, '')
          if (!buildGroups.has(group)) buildGroups.set(group, [])
          buildGroups.get(group).push({ name: entry, p: entryPath, mtime: recentMtime(entryPath) })
          continue
        }
        for (const hash of listDirs(entryPath)) {
          const hp = path.join(entryPath, hash)
          if (!buildGroups.has(entry)) buildGroups.set(entry, [])
          buildGroups.get(entry).push({ name: hash, p: hp, mtime: recentMtime(hp) })
        }
      }
      for (const [pkg, dirs] of buildGroups) {
        dirs.sort((a, b) => b.mtime - a.mtime)
        dirs.forEach((d, idx) => {
          if (idx < args.keep) {
            if (args.verbose) candidates.push(`保留 build ${path.relative(ROOT, d.p)}（${pkg} 最新 ${idx + 1}/${args.keep}）`)
            return
          }
          if (tooRecent(d.mtime)) return
          add(d.p, `旧构建指纹（${pkg} 保留最新 ${args.keep} 份）`, { mtime: d.mtime })
        })
      }
    }
  }

  if (!args.cargoOnly) {
    for (const vite of viteCacheDirs()) add(vite, 'Vite 依赖预构建缓存')
    if (args.includeDist) {
      for (const dist of distDirs()) add(dist, '前端构建产物 dist/')
    }
  }
  return plan
}

/** 按计划删除（不交互）；返回执行结果 */
export function executePlan(plan, options = {}) {
  const verbose = options.verbose === true
  const skipBusy = options.skipBusy !== false
  let removed = 0
  let freed = 0
  const failed = []
  for (let i = 0; i < plan.length; i++) {
    const item = plan[i]
    if (skipBusy && isCargoBuildBusy()) {
      for (let j = i; j < plan.length; j++) {
        failed.push({ path: plan[j].path, error: 'cargo-busy' })
        if (verbose) console.log(`  ! 跳过 ${plan[j].path}（检测到 cargo/rustc 正在编译）`)
      }
      break
    }
    const res = removeEntry(item.abs)
    if (res.ok) {
      removed++
      freed += item.size
      if (verbose) console.log(`  ✓ 已删除 ${item.path}（${fmt(item.size)}）`)
    } else {
      failed.push({ path: item.path, error: res.error })
      if (verbose) console.log(`  ! 跳过 ${item.path}（${res.error}）`)
    }
  }
  return { removed, freed, failed }
}

/** 计算并执行清理（供守护进程 / 构建钩子复用）；options 同 buildPlan，另支持 dryRun / skipBusy */
export function prune(options = {}) {
  const skipBusy = options.skipBusy !== false && options.force !== true
  if (skipBusy && !options.dryRun && isCargoBuildBusy()) {
    return {
      plan: [],
      count: 0,
      totalBytes: 0,
      removed: 0,
      freed: 0,
      failed: [],
      skippedBusy: true,
    }
  }
  const plan = buildPlan(options)
  const totalBytes = plan.reduce((s, p) => s + p.size, 0)
  if (options.dryRun) {
    return { plan, count: plan.length, totalBytes, removed: 0, freed: 0, failed: [], skippedBusy: false }
  }
  const { removed, freed, failed } = executePlan(plan, {
    verbose: options.verbose === true,
    skipBusy,
  })
  return { plan, count: plan.length, totalBytes, removed, freed, failed, skippedBusy: false }
}

function confirm(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    rl.question(prompt, (answer) => {
      rl.close()
      resolve(/^(y|yes|是|确认)$/i.test(answer.trim()) || answer.trim() === '')
    })
  })
}

async function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2))
  } catch (e) {
    console.error(`参数错误：${e.message}`)
    process.exit(2)
  }
  if (args.help) {
    console.log(HELP)
    return
  }
  if (!fs.existsSync(path.join(ROOT, 'Cargo.toml')) && !fs.existsSync(path.join(ROOT, 'package.json'))) {
    console.error(`工作区根目录识别失败：${ROOT}`)
    process.exit(2)
  }

  console.log(`[clean-cache] 工作区：${ROOT}`)
  console.log(
    `[clean-cache] 模式：${args.full ? '全量清理 target' : '安全清理旧构建指纹'}${args.dryRun ? '（预览）' : ''} · 每组保留 ${args.keep} 份${args.days ? ` · 仅清理 ${args.days} 天前` : ''}`,
  )
  if (!args.dryRun && !args.force && isCargoBuildBusy()) {
    console.log('[clean-cache] 检测到 cargo/rustc 正在编译，已跳过清理，避免打断构建。')
    console.log('[clean-cache] 请等编译结束后再执行；确需强制清理时加 --force。')
    return
  }
  const plan = buildPlan(args)
  const total = plan.reduce((s, p) => s + p.size, 0)
  if (args.verbose) {
    for (const line of plan) console.log(`  - ${line.path}  ${fmt(line.size)}  [${line.reason}]`)
  }
  if (args.full && !args.dryRun) {
    console.log('[clean-cache] 注意：全量清理会删除整个 Cargo target，下次构建需要重新编译全部依赖（耗时较长）。')
  }
  console.log(`[clean-cache] 计划清理 ${plan.length} 项，可回收约 ${fmt(total)}。`)

  if (args.json) {
    console.log(JSON.stringify({ root: ROOT, dryRun: args.dryRun, full: args.full, count: plan.length, totalBytes: total, items: plan.map((p) => ({ path: p.path, size: p.size, reason: p.reason })) }, null, 2))
  }

  if (args.dryRun) {
    console.log('[clean-cache] 预览完成，未删除任何文件。')
    return
  }
  if (!plan.length) {
    console.log('[clean-cache] 没有需要清理的缓存。')
    return
  }
  if (!args.yes) {
    if (!process.stdin.isTTY) {
      console.error('[clean-cache] 非交互环境需要提供 --yes 才能执行删除。')
      process.exit(1)
    }
    const ok = await confirm(`即将删除上述 ${plan.length} 项（约 ${fmt(total)}），输入 y 确认，其它取消：`)
    if (!ok) {
      console.log('[clean-cache] 已取消。')
      return
    }
  }

  const { removed, freed, failed } = executePlan(plan, { verbose: args.verbose, skipBusy: !args.force })
  for (const f of failed) console.log(`  ! 跳过 ${f.path}（${f.error}）`)
  console.log(`[clean-cache] 完成：已清理 ${removed}/${plan.length} 项，释放约 ${fmt(freed)}${failed.length ? `，${failed.length} 项被占用/跳过` : ''}。`)
  if (failed.length) {
    console.log('[clean-cache] 若存在正在运行的 cargo/tauri/vite 进程，请关闭后重试。')
  }
  if (!args.json) {
    console.log('[clean-cache] 提示：如需进一步释放 target/debug 根目录体积（静态库/PDB），可执行 `pnpm clean:cache:full`。')
  }
}

function isDirectRun() {
  try {
    const selfPath = path.resolve(fileURLToPath(import.meta.url))
    const entryPath = path.resolve(process.argv[1] || '')
    return process.platform === 'win32'
      ? selfPath.toLowerCase() === entryPath.toLowerCase()
      : selfPath === entryPath
  } catch {
    return false
  }
}

if (isDirectRun()) {
  main().catch((e) => {
    console.error(`[clean-cache] 执行失败：${e?.stack || e}`)
    process.exit(1)
  })
}
