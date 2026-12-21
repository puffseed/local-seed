/**
 * 业务说明：应用图标模块
 * - 数据源：build/icon.png（favicon.svg 栅格化产物，由 npm run icons:generate 生成）
 * - windowIcon：BrowserWindow 任务栏图标 / mac Dock 图标 / 系统托盘图标共用
 * - readFaviconDataUrl：预览窗外壳标题条 LOGO（favicon.svg 转 data URL，<img> 原生支持 SVG）
 */
const { app, nativeImage } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { ASSETS_DIR, APP_ROOT } = require('./config.cjs')

/** 窗口图标：打包安装态的任务栏 / Dock 图标另由 electron-builder 嵌入 exe / icns 承载 */
function windowIcon() {
  const icon = nativeImage.createFromPath(path.join(ASSETS_DIR, 'icon.png'))
  return icon.isEmpty() ? undefined : icon
}

/** 读取应用 favicon（dev 读 public/，打包读 dist/ 内 Vite 复制产物）并转 data URL */
function readFaviconDataUrl() {
  const candidates = app.isPackaged
    ? [path.join(APP_ROOT, 'dist/favicon.svg')]
    : [path.join(APP_ROOT, 'public/favicon.svg')]
  for (const file of candidates) {
    try {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fs.readFileSync(file, 'utf8'))}`
    } catch {
      /* 单一来源读取失败继续尝试下一候选 */
    }
  }
  return ''
}

module.exports = {
  windowIcon,
  readFaviconDataUrl,
}
