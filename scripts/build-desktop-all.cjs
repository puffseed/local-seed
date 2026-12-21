/**
 * 业务说明：本机「能打尽打」三端编排（不能替代 CI）
 *
 * electron-builder 官方（Multi Platform Build）：
 *   「Don't expect that you can build an app for all platforms on one platform.」
 *   - macOS 签名 / 正规 dmg 只能在 macOS
 *   - Linux 安装器（AppImage）依赖 Linux 工具链；Windows 本机常缺 mksquashfs
 *   - 推荐：GitHub Actions 矩阵（.github/workflows/desktop-release.yml）
 *   - 本机 Linux：可装 Docker 后用 electronuserland/builder 镜像
 *
 * 本脚本行为：
 *   1. 始终在当前系统打本机对应包（win→setup，mac→dmg，linux→AppImage）
 *   2. 若在 Windows/macOS 且检测到 Docker → 再尝试打 Linux AppImage
 *   3. 无法完成的平台打印明确指引（不假装成功）
 */
const { spawnSync } = require('node:child_process')
const path = require('node:path')

const root = path.resolve(__dirname, '..')

function run(cmd, args, opts = {}) {
  console.log(`\n▶ ${cmd} ${args.join(' ')}`)
  const r = spawnSync(cmd, args, {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    ...opts,
  })
  return r.status ?? 1
}

function hasDocker() {
  const r = spawnSync('docker', ['version', '--format', '{{.Server.Version}}'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
  })
  return r.status === 0 && Boolean((r.stdout || '').trim())
}

function buildNative() {
  if (process.platform === 'win32') {
    return run('npm', ['run', 'build:win:setup'])
  }
  if (process.platform === 'darwin') {
    return run('npm', ['run', 'build:mac'])
  }
  return run('npm', ['run', 'build:linux'])
}

function buildLinuxViaDocker() {
  // 官方镜像：Linux 目标用 builder（无需 wine）
  // https://hub.docker.com/r/electronuserland/builder
  const projectMount = `${root}:/project`
  const args = [
    'run',
    '--rm',
    '-e',
    'ELECTRON_CACHE=/root/.cache/electron',
    '-e',
    'ELECTRON_BUILDER_CACHE=/root/.cache/electron-builder',
    '-e',
    'ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/',
    '-e',
    'ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/',
    '-e',
    'CSC_IDENTITY_AUTO_DISCOVERY=false',
    '-v',
    projectMount,
    '-v',
    'localseed-electron-cache:/root/.cache/electron',
    '-v',
    'localseed-electron-builder-cache:/root/.cache/electron-builder',
    '-w',
    '/project',
    'electronuserland/builder:22',
    'bash',
    '-lc',
    'npm ci && npm run build:linux',
  ]
  return run('docker', args, { shell: false })
}

function main() {
  console.log('· 三端桌面包编排（本机能力探测）')
  console.log(`  host=${process.platform} arch=${process.arch}`)
  console.log('  完整三端请用：GitHub Actions → Desktop Release（workflow_dispatch / tag v*）')

  const results = []

  const native = buildNative()
  results.push({ platform: process.platform, via: 'native', ok: native === 0 })

  if (process.platform !== 'linux') {
    if (hasDocker()) {
      console.log('\n· 检测到 Docker，尝试构建 Linux AppImage…')
      const linux = buildLinuxViaDocker()
      results.push({ platform: 'linux', via: 'docker', ok: linux === 0 })
    } else {
      console.log('\n· 未安装 Docker：跳过本机 Linux 包')
      console.log('  可选：安装 Docker Desktop 后重跑本命令；或推送到 GitHub Actions')
      results.push({ platform: 'linux', via: 'skipped', ok: false })
    }
  }

  if (process.platform !== 'darwin') {
    console.log('\n· macOS / dmg：无法在非 Mac 上正规构建（签名与 hdiutil 限制）')
    console.log('  请使用 macOS 本机 `npm run build:mac`，或 GitHub Actions macOS runner')
    results.push({ platform: 'darwin', via: 'unsupported-here', ok: false })
  }

  console.log('\n—— 结果 ——')
  for (const r of results) {
    console.log(`  ${r.platform.padEnd(8)} via=${r.via.padEnd(18)} ${r.ok ? 'OK' : 'SKIP/FAIL'}`)
  }

  const nativeFailed = results.some((r) => r.via === 'native' && !r.ok)
  process.exit(nativeFailed ? 1 : 0)
}

main()
