/**
 * LocalSeed · 生产静态托管
 * - 入口：npm start → prepare-dist-if-missing（有 dist 则跳过）→ 本文件
 * - UUMit：上传须带本机编好的 dist/；start 必须尽快监听 PORT，禁止在云端现跑完整 Vite
 * - 端口：环境变量 PORT（云托管注入），缺省 4173
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { exec } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(__dirname, 'dist')
const PORT = Number(process.env.PORT) || 4173
const HOST = process.env.HOST || '0.0.0.0'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
  '.gz': 'application/gzip',
  '.br': 'application/octet-stream',
}

function safeJoin(root, urlPath) {
  const decoded = decodeURIComponent((urlPath || '/').split('?')[0].split('#')[0])
  const rel = decoded.replace(/^\/+/, '')
  const full = path.normalize(path.join(root, rel))
  if (!full.startsWith(root)) return null
  return full
}

function sendFile(res, filePath, status = 200) {
  const ext = path.extname(filePath).toLowerCase()
  const type = MIME[ext] || 'application/octet-stream'
  // HTML 禁止长期缓存，避免 UUMit / CDN 继续吐旧入口；带 hash 的静态资源可强缓存
  const cache =
    ext === '.html'
      ? 'no-cache'
      : ext === '.js' || ext === '.css' || ext === '.woff2' || ext === '.woff'
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=86400'
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  })
  fs.createReadStream(filePath).pipe(res)
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(text)
}

if (!fs.existsSync(DIST)) {
  console.error(`[server] 未找到 dist/，请先执行：npm run build`)
  process.exit(1)
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]
  // UUMit / 平台健康检查
  if (urlPath === '/health' || urlPath === '/healthz' || urlPath === '/ready') {
    sendText(res, 200, 'ok')
    return
  }

  let filePath = safeJoin(DIST, urlPath)

  if (!filePath) {
    sendText(res, 403, 'Forbidden')
    return
  }

  // 目录 → index.html
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html')
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    sendFile(res, filePath)
    return
  }

  // SPA history 回退
  const indexHtml = path.join(DIST, 'index.html')
  if (fs.existsSync(indexHtml)) {
    sendFile(res, indexHtml)
    return
  }

  sendText(res, 404, 'Not Found')
})

function openBrowser(url) {
  if (process.env.NO_OPEN === '1') return
  // 云托管 / 无图形环境勿拉起浏览器，避免干扰健康检查
  if (process.platform === 'linux' && !process.env.DISPLAY) return
  const cmd =
    process.platform === 'win32'
      ? `cmd /c start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`
  exec(cmd, (err) => {
    if (err) console.warn(`[server] 未能自动打开浏览器，请手动访问 ${url}`)
  })
}

server.listen(PORT, HOST, () => {
  let ver = ''
  try {
    ver = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version || ''
  } catch {
    /* ignore */
  }
  const url = `http://127.0.0.1:${PORT}`
  console.log(`[server] LocalSeed${ver ? ` v${ver}` : ''} 静态托管 → ${url} (${HOST}:${PORT})`)
  console.log(`[server] 请勿双击 dist/index.html（file:// 会被浏览器拦截 ES 模块导致白屏）`)
  openBrowser(url)
})
