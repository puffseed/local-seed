// 免依赖的 crates 热重载监视器：监听 crates/ 变化，防抖后重编译 localseed-gateway。
// 开发态桌面壳（--features reload）检测到 target/debug/localseed-gateway 更新即热换进程，窗口不退出。
import { spawn } from 'node:child_process'
import { watch } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prune, isCargoBuildBusy } from './clean-cache.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const cratesDir = resolve(root, 'crates')
const DEBOUNCE_MS = 600

let building = false
let pending = false
let lastBuildAt = 0

function pruneAfterBuild() {
  try {
    if (building || isCargoBuildBusy()) {
      console.log('[watch-lib] 另有编译进行中，跳过本次旧指纹清理')
      return
    }
    const res = prune({ keep: 2, cargoOnly: true, minAgeMs: 30_000, measureSize: false })
    if (res.skippedBusy) {
      console.log('[watch-lib] 另有编译进行中，跳过本次旧指纹清理')
      return
    }
    if (res.removed > 0) {
      const failNote = res.failed.length ? `（${res.failed.length} 项被占用跳过）` : ''
      console.log(`[watch-lib] 已即时清理 ${res.removed} 项旧构建指纹${failNote}`)
    }
  } catch (e) {
    console.log(`[watch-lib] 旧指纹清理跳过：${e?.message || e}`)
  }
}

function build() {
  building = true
  const t0 = Date.now()
  const child = spawn('cargo', ['build', '-p', 'ls-gateway', '--bin', 'localseed-gateway'], {
    cwd: root,
    stdio: 'inherit',
  })
  child.on('exit', (code) => {
    building = false
    lastBuildAt = Date.now()
    console.log(
      code === 0
        ? `[watch-lib] 构建完成（${((lastBuildAt - t0) / 1000).toFixed(1)}s），等待网关进程热换载…`
        : `[watch-lib] 构建失败（exit ${code}）`,
    )
    if (pending) {
      pending = false
      setTimeout(build, DEBOUNCE_MS)
    }
    // 等正在排队的壳/其它 cargo 先拿到构建锁，避免刚释放锁就删掉对方正在写的指纹目录
    setTimeout(pruneAfterBuild, 2000)
  })
}

function schedule() {
  // 刚构建完落盘触发的自身事件忽略
  if (Date.now() - lastBuildAt < DEBOUNCE_MS) return
  if (building) {
    pending = true
    return
  }
  clearTimeout(schedule.timer)
  schedule.timer = setTimeout(build, DEBOUNCE_MS)
}

console.log(`[watch-lib] 监听 ${cratesDir}`)
watch(cratesDir, { recursive: true }, schedule)
build()
