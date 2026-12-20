/**
 * 桌面端打包入口：优先复用本机 Electron，避免 electron-builder 每次从网络拉 zip。
 *
 * - 目标平台 == 当前系统：直接用 node_modules/electron/dist（npm 已装好的二进制）
 * - 跨平台（如在 Windows 打 mac / linux）：把对应 zip 落到 .cache/electron-dist，再交给 electronDist
 *
 * 用法：node scripts/build-desktop.cjs --win|--mac|--linux [--arm64] [targets...]
 * 例：
 *   --win setup        → nsis + msi（Windows 可安装全量包）
 *   --win nsis / msi   → 只打 Setup.exe 或 MSI
 *   --mac dmg          → macOS 磁盘镜像安装包
 *   --linux AppImage   → Linux AppImage 可执行包
 */
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const https = require('node:https')
const http = require('node:http')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const electronPkg = require(path.join(root, 'node_modules/electron/package.json'))
const version = electronPkg.version
const mirror = (
  process.env.ELECTRON_MIRROR ||
  'https://npmmirror.com/mirrors/electron/'
).replace(/\/?$/, '/')

/** 平台默认目标：未传 targets 时打该系统主推安装包 */
const DEFAULT_TARGETS = {
  '--win': ['nsis', 'msi'],
  '--mac': ['dmg'],
  '--linux': ['AppImage'],
}

/** setup / exe 为 Windows 快捷别名 */
const TARGET_ALIASES = {
  setup: ['nsis', 'msi'],
  exe: ['nsis'],
}

const flag = process.argv.find((a) => a === '--win' || a === '--mac' || a === '--linux')
if (!flag) {
  console.error('用法: node scripts/build-desktop.cjs --win|--mac|--linux [--arm64] [setup|nsis|msi|dmg|AppImage|...]')
  process.exit(1)
}

const targetPlatform = flag === '--win' ? 'win32' : flag === '--mac' ? 'darwin' : 'linux'
const arch = process.argv.includes('--arm64') ? 'arm64' : 'x64'
/** 紧跟平台旗标的目标列表（支持别名展开） */
const flagIndex = process.argv.indexOf(flag)
const rawTargets = []
for (let i = flagIndex + 1; i < process.argv.length; i += 1) {
  const arg = process.argv[i]
  if (arg.startsWith('-')) break
  rawTargets.push(arg)
}
const installerTargets = (rawTargets.length ? rawTargets : DEFAULT_TARGETS[flag] ?? [])
  .flatMap((t) => TARGET_ALIASES[t] ?? [t])
const zipCacheDir = path.join(root, '.cache', 'electron-dist')
const unpackedDist = path.join(root, 'node_modules', 'electron', 'dist')

function canReuseUnpacked() {
  if (process.platform !== targetPlatform) return false
  if (process.arch !== arch) return false
  const marker = path.join(unpackedDist, 'version')
  if (!fs.existsSync(marker)) return false
  try {
    return fs.readFileSync(marker, 'utf8').trim() === version
  } catch {
    return false
  }
}

function zipName() {
  return `electron-v${version}-${targetPlatform}-${arch}.zip`
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest)
    const getter = url.startsWith('https') ? https : http
    const req = getter.get(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close()
        fs.unlinkSync(dest)
        download(res.headers.location, dest).then(resolve, reject)
        return
      }
      if (res.statusCode !== 200) {
        file.close()
        fs.unlinkSync(dest)
        reject(new Error(`下载失败 HTTP ${res.statusCode}: ${url}`))
        return
      }
      res.pipe(file)
      file.on('finish', () => file.close(() => resolve()))
    })
    req.on('error', (err) => {
      try {
        file.close()
        fs.unlinkSync(dest)
      } catch {
        // ignore cleanup errors
      }
      reject(err)
    })
  })
}

async function ensureZipDist() {
  fs.mkdirSync(zipCacheDir, { recursive: true })
  const name = zipName()
  const dest = path.join(zipCacheDir, name)
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1_000_000) {
    console.log(`· 复用本地 Electron zip  ${dest}`)
    return zipCacheDir
  }
  const url = `${mirror}v${version}/${name}`
  const tmp = `${dest}.part`
  console.log(`· 下载 Electron 到本地缓存（仅首次）\n  ${url}`)
  await download(url, tmp)
  fs.renameSync(tmp, dest)
  console.log(`· 已缓存  ${dest}`)
  return zipCacheDir
}

/** 结束仍占用 release 安装包的进程（未关完的 Setup 向导等），避免「文件正在使用」拖死重试 */
function releaseLockedArtifacts() {
  if (process.platform !== 'win32') return
  const releaseDir = path.join(root, 'release')
  if (!fs.existsSync(releaseDir)) return
  const locked = fs
    .readdirSync(releaseDir)
    .filter((name) => /\.(exe|msi)$/i.test(name) && !name.includes('Portable'))
  if (!locked.length) return

  const ps = `
$names = @(${locked.map((n) => `'${n.replace(/'/g, "''")}'`).join(',')})
Get-Process -ErrorAction SilentlyContinue | Where-Object {
  $_.Path -and ($names | Where-Object { $_.Path -like ('*' + $_) })
} | ForEach-Object {
  Write-Host ("· 释放占用进程  " + $_.ProcessName + " PID=" + $_.Id)
  Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
}
`
  spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { stdio: 'inherit' })
}

async function main() {
  releaseLockedArtifacts()

  const electronDist = canReuseUnpacked() ? unpackedDist : await ensureZipDist()
  if (electronDist === unpackedDist) {
    console.log(`· 复用本机 Electron  ${unpackedDist}`)
  }

  // 压缩策略（GitHub electron-builder#7593）：
  // - store：极快但包≈未压缩（调试）
  // - normal + LEVEL=3：接近 normal 体积、明显更快（默认发版）
  // - maximum / LEVEL=9：体积收益有限、更慢
  const compression = process.env.DESKTOP_COMPRESSION || 'normal'
  const args = [
    flag,
    ...installerTargets,
    `--config.electronDist=${electronDist}`,
    `--config.compression=${compression}`,
  ]
  if (arch === 'arm64') args.push('--arm64')

  // WiX/MSI 实际按 1252 校验：Manufacturer 含中文会 LGHT0311。
  // package.json author 可保留中文；打包时注入 ASCII（appInfo 读 author.name；可用 MSI_MANUFACTURER 覆盖）
  if (installerTargets.some((t) => t === 'msi' || t === 'nsis')) {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
    const rawAuthor = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name
    const asciiAuthor =
      process.env.MSI_MANUFACTURER ||
      (rawAuthor && /^[\x20-\x7E]+$/.test(String(rawAuthor).trim()) ? String(rawAuthor).trim() : 'puffseed')
    args.push(`--config.extraMetadata.author.name=${asciiAuthor}`)
    if (rawAuthor && rawAuthor !== asciiAuthor) {
      console.log(`· 安装包 Manufacturer 使用「${asciiAuthor}」（WiX 不支持中文；package.json author「${rawAuthor}」保留）`)
    }
  }

  if (installerTargets.length) {
    console.log(`· 构建目标  ${installerTargets.join(' + ')}  compression=${compression}`)
  }

  // WiX / NSIS 等工具链：默认走国内镜像，避免 GitHub 超时；可用环境变量覆盖
  const env = {
    ...process.env,
    ELECTRON_BUILDER_BINARIES_MIRROR:
      process.env.ELECTRON_BUILDER_BINARIES_MIRROR ||
      'https://npmmirror.com/mirrors/electron-builder-binaries/',
    CSC_IDENTITY_AUTO_DISCOVERY: process.env.CSC_IDENTITY_AUTO_DISCOVERY || 'false',
  }
  // NSIS 7z：低档位压缩 + BCJ2 滤镜（体积接近 high、速度接近 store）
  if (compression !== 'store') {
    if (!env.ELECTRON_BUILDER_COMPRESSION_LEVEL) env.ELECTRON_BUILDER_COMPRESSION_LEVEL = '3'
    if (!env.ELECTRON_BUILDER_7Z_FILTER) env.ELECTRON_BUILDER_7Z_FILTER = 'BCJ2'
    console.log(
      `· NSIS 压缩  level=${env.ELECTRON_BUILDER_COMPRESSION_LEVEL} filter=${env.ELECTRON_BUILDER_7Z_FILTER}`,
    )
  }

  // --publish never：跳过发布通道探测；与 yml publish:null 双保险
  args.push('--publish', 'never')

  const result = spawnSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['electron-builder', ...args],
    { cwd: root, stdio: 'inherit', shell: process.platform === 'win32', env },
  )
  process.exit(result.status ?? 1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
