/**
 * 业务说明：桌面端本机离线模型（系统信息 / 目录选择 / 文件探测 / GGUF 下载）
 * - 下载源优先走 hf-mirror.com（国内可达），失败回退 huggingface.co 官方源
 * - 主进程校验 URL / 重定向域名与文件名后才落盘；连接超时快速失败并换源
 * - 下载进度经 webContents 推送 'desktop:model-download-progress'，请求 ID 由渲染端生成
 */
const fs = require('fs')
const https = require('https')
const os = require('os')
const path = require('path')
const { BrowserWindow, dialog } = require('electron')

const MAX_REDIRECTS = 5
const CONNECT_TIMEOUT_MS = 15_000
const PROGRESS_CHANNEL = 'desktop:model-download-progress'
const SOURCE_BASES = ['https://hf-mirror.com', 'https://huggingface.co']
const ALLOWED_HOST = /(^|\.)(huggingface\.co|hf\.co|hf-mirror\.com)$/i

function getSystemInfo() {
  return {
    platform: process.platform,
    arch: process.arch,
    release: os.release(),
    totalMemoryGB: Math.round((os.totalmem() / 1024 ** 3) * 10) / 10,
    cpuCount: os.cpus().length,
  }
}

async function pickModelDirectory() {
  const options = {
    title: '选择模型存放位置',
    properties: ['openDirectory', 'createDirectory'],
  }
  const win = BrowserWindow.getFocusedWindow()
  const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  return { canceled: result.canceled || result.filePaths.length === 0, path: result.filePaths[0] || '' }
}

function checkModelFile(filePath) {
  if (typeof filePath !== 'string' || !filePath) return { exists: false, size: 0 }
  try {
    const stat = fs.statSync(filePath)
    return stat.isFile() ? { exists: true, size: stat.size } : { exists: false, size: 0 }
  } catch {
    return { exists: false, size: 0 }
  }
}

function isAllowedModelUrl(raw) {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && ALLOWED_HOST.test(url.hostname) && url.pathname.startsWith('/unsloth/')
  } catch {
    return false
  }
}

function buildSources(raw) {
  const parsed = new URL(raw)
  const modelPath = `${parsed.pathname}${parsed.search}`
  return SOURCE_BASES.map((base) => `${base}${modelPath}`)
}

function requestStream(target, redirectsLeft, onResponse) {
  let parsed
  try {
    parsed = new URL(target)
  } catch {
    onResponse(new Error('模型地址无效'))
    return
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_HOST.test(parsed.hostname)) {
    onResponse(new Error('模型来源不在允许列表'))
    return
  }

  let responded = false
  const respond = (error, response) => {
    if (responded) return
    responded = true
    onResponse(error, response)
  }

  const request = https.get(target, { headers: { 'User-Agent': 'LocalSeed-OfflineModel/1.0' } }, (response) => {
    const code = response.statusCode || 0
    if ([301, 302, 303, 307, 308].includes(code) && response.headers.location) {
      response.resume()
      if (redirectsLeft <= 0) {
        respond(new Error('模型地址重定向次数过多'))
        return
      }
      let next
      try {
        next = new URL(response.headers.location, target)
      } catch {
        respond(new Error('模型重定向地址无效'))
        return
      }
      if (next.protocol !== 'https:' || !ALLOWED_HOST.test(next.hostname)) {
        respond(new Error('模型重定向来源不在允许列表'))
        return
      }
      requestStream(next.toString(), redirectsLeft - 1, respond)
      return
    }
    if (code !== 200) {
      response.resume()
      respond(new Error(`下载失败（HTTP ${code}）`))
      return
    }
    respond(null, response)
  })
  request.setTimeout(CONNECT_TIMEOUT_MS, () => request.destroy(new Error('连接模型源超时')))
  request.on('error', (error) => respond(error))
}

function attemptDownload({ source, target, temp, fileName, requestId, sender }) {
  return new Promise((resolve) => {
    let activeResponse = null
    let writer = null
    let settled = false
    const done = (result) => {
      if (settled) return
      settled = true
      activeResponse?.destroy()
      writer?.destroy()
      try {
        fs.rmSync(temp, { force: true })
      } catch {}
      resolve(result)
    }

    requestStream(source, MAX_REDIRECTS, (error, response) => {
      if (error) {
        done({ ok: false, error: error.message || '模型下载失败' })
        return
      }
      activeResponse = response
      const total = Number(response.headers['content-length']) || 0
      let received = 0
      let lastEmit = 0
      writer = fs.createWriteStream(temp)
      response.on('data', (chunk) => {
        received += chunk.length
        if (received - lastEmit >= 1024 * 1024 || (total > 0 && received === total)) {
          lastEmit = received
          sender.send(PROGRESS_CHANNEL, {
            requestId,
            percent: total > 0 ? Math.min(99, Math.round((received / total) * 100)) : 0,
            received,
            total,
          })
        }
      })
      response.on('error', (streamError) => done({ ok: false, error: streamError.message || '模型下载失败' }))
      writer.on('error', (writeError) => done({ ok: false, error: writeError.message || '写入模型失败' }))
      writer.on('finish', () => {
        try {
          fs.renameSync(temp, target)
          sender.send(PROGRESS_CHANNEL, { requestId, percent: 100, received, total })
          settled = true
          resolve({ ok: true, path: target, size: fs.statSync(target).size, fileName })
        } catch (renameError) {
          done({ ok: false, error: renameError.message || '保存模型失败' })
        }
      })
      response.pipe(writer)
    })
  })
}

function formatDownloadError(error) {
  const message = error?.message || '未知错误'
  if (/ETIMEDOUT|ECONNRESET|ENOTFOUND|EAI_AGAIN|超时/i.test(message)) {
    return '连接模型源超时，请检查网络或代理后重试（已尝试镜像源与官方源）'
  }
  return `下载失败（已尝试镜像源与官方源）：${message}`
}

async function downloadModel(payload, sender) {
  if (!payload || !isAllowedModelUrl(payload.url)) {
    return { ok: false, error: '模型来源不在允许列表' }
  }
  const fileName = path.basename(payload.fileName || '')
  if (!/^[\w.-]+\.gguf$/.test(fileName)) {
    return { ok: false, error: '模型文件名无效' }
  }
  const directory = path.resolve(payload.directory || '')
  try {
    if (!fs.statSync(directory).isDirectory()) throw new Error('目标目录无效')
  } catch {
    return { ok: false, error: '目标目录不存在' }
  }

  const target = path.join(directory, fileName)
  const temp = `${target}.part`
  let lastError = null
  for (const source of buildSources(payload.url)) {
    const result = await attemptDownload({ source, target, temp, fileName, requestId: payload.requestId, sender })
    if (result.ok) return result
    lastError = result.error
  }
  return { ok: false, error: formatDownloadError(lastError) }
}

module.exports = {
  getSystemInfo,
  pickModelDirectory,
  checkModelFile,
  downloadModel,
}
