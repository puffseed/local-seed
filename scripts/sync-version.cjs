/**
 * 业务说明：把 package.json 的 version 同步为版本日志当前版
 * - 数据源：src/data/version/index.json + years/YYYY-MM.json
 * - 当前版判定：按 date 倒序，同日再按语义化版本倒序（与 src/config/version.ts 一致）
 * - 触发：npm run version:sync / build / test 前置
 * - 同步写出 public/update-latest.json：网页端同站探测新版
 */
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const versionDir = path.join(root, 'src', 'data', 'version')
const versionIndexPath = path.join(versionDir, 'index.json')
const yearsDir = path.join(versionDir, 'years')
const packageJsonPath = path.join(root, 'package.json')
const updateLatestPath = path.join(root, 'public', 'update-latest.json')

function compareSemverDesc(a, b) {
  const pa = a.split('.').map((part) => Number.parseInt(part, 10) || 0)
  const pb = b.split('.').map((part) => Number.parseInt(part, 10) || 0)
  const n = Math.max(pa.length, pb.length)
  for (let i = 0; i < n; i += 1) {
    const da = pa[i] ?? 0
    const db = pb[i] ?? 0
    if (db !== da) return db - da
  }
  return 0
}

function loadAllVersions() {
  if (!fs.existsSync(yearsDir)) return []
  const files = fs.readdirSync(yearsDir).filter((name) => /^\d{4}-\d{2}\.json$/i.test(name))
  const versions = []
  for (const name of files) {
    const data = JSON.parse(fs.readFileSync(path.join(yearsDir, name), 'utf8'))
    if (Array.isArray(data.versions)) versions.push(...data.versions)
  }
  return versions
}

function resolveAppVersion(versions) {
  if (!Array.isArray(versions) || versions.length === 0) return { version: '', date: '' }
  const sorted = versions.slice().sort((a, b) => {
    const byDate = String(b.date ?? '').localeCompare(String(a.date ?? ''))
    if (byDate !== 0) return byDate
    return compareSemverDesc(String(a.version ?? ''), String(b.version ?? ''))
  })
  return {
    version: String(sorted[0]?.version ?? '').trim(),
    date: String(sorted[0]?.date ?? ''),
  }
}

function writeUpdateLatest(version, date) {
  const payload = {
    version,
    date: date || '',
    source: 'cnb',
    releases: 'https://cnb.cool/puffseed/LocalSeed/-/releases',
  }
  fs.mkdirSync(path.dirname(updateLatestPath), { recursive: true })
  fs.writeFileSync(updateLatestPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  console.log(`· sync-version: public/update-latest.json → ${version}`)
}

function main() {
  if (!fs.existsSync(versionIndexPath)) {
    console.error('· sync-version: 缺少 src/data/version/index.json')
    process.exit(1)
  }
  const { version: nextVersion, date: nextDate } = resolveAppVersion(loadAllVersions())
  if (!nextVersion) {
    console.error('· sync-version: src/data/version/years 无可用版本号')
    process.exit(1)
  }

  writeUpdateLatest(nextVersion, nextDate)

  // 同步 CNB 附件清单（同源探测；失败不阻断）
  try {
    require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, 'sync-release-assets.cjs')], {
      cwd: root,
      stdio: 'inherit',
    })
  } catch {
    // 忽略
  }

  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))
  if (pkg.version === nextVersion) {
    console.log(`· sync-version: package.json 已是 ${nextVersion}`)
    return
  }

  const prev = pkg.version
  pkg.version = nextVersion
  fs.writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')
  console.log(`· sync-version: package.json ${prev} → ${nextVersion}`)
}

main()
