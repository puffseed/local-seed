/** 打包前置：dist 不存在时执行 npm run build */
const fs = require('node:fs')
const path = require('node:path')
const { execSync } = require('node:child_process')

const dist = path.join(__dirname, '..', 'dist')
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.log('[ensure-web-dist] dist 不存在，先执行 npm run build')
  execSync('npm run build', { stdio: 'inherit', cwd: path.join(__dirname, '..') })
}
