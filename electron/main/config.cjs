/**
 * 业务说明：主进程全局常量（唯一维护点，各业务模块统一引用，禁止各自字面量）
 */
const path = require('node:path')

const DEV_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173'

/** 应用身份标识（与 electron-builder.yml appId 一致）：Windows 任务栏正确关联应用分组与图标 */
const APP_ID = 'cool.puffseed.localseed'

/** 预览窗标题条高度（与渲染端 DesktopTitleBar 瘦身形态一致） */
const PREVIEW_TITLEBAR_HEIGHT = 40

/** 应用根目录（electron/ 的上一级，项目根）——各模块经此拼接 dist / public 相对路径 */
const APP_ROOT = path.join(__dirname, '..', '..')

/** 图标资产目录（electron/assets）：窗口 / 托盘 / Dock 图标与 dev 任务栏身份快捷方式共用 */
const ASSETS_DIR = path.join(__dirname, '..', 'assets')

/** preload 桥脚本路径（electron/preload.cjs） */
const PRELOAD_PATH = path.join(__dirname, '..', 'preload.cjs')

/** 进程类型 → 展示模块名（对齐资源占用弹窗「模块」列口径） */
const PROCESS_GROUP_LABELS = {
  Browser: '主程序',
  Renderer: '界面',
  GPU: '图形加速',
  Utility: '后台服务',
  Zygote: '辅助进程',
  'Plug-in': '插件',
}

/** CNB 发版 / 桌面更新探测（与云原生构建 Release 同源） */
const CNB_API_ENDPOINT = (process.env.CNB_API_ENDPOINT || 'https://api.cnb.cool').replace(/\/$/, '')
const CNB_WEB_ENDPOINT = (process.env.CNB_WEB_ENDPOINT || 'https://cnb.cool').replace(/\/$/, '')
const CNB_REPO_SLUG = process.env.CNB_REPO_SLUG || 'puffseed/LocalSeed'
const CNB_WEB_RELEASES = `${CNB_WEB_ENDPOINT}/${CNB_REPO_SLUG}/-/releases`
/** 公开 Release 列表 JSON（无需 OpenAPI Token） */
const CNB_WEB_RELEASES_JSON = `${CNB_WEB_RELEASES}?format=json`

/**
 * 浏览器/客户端可直下的附件 URL（走 cnb.cool；勿用 api.cnb.cool 匿名下载）
 * @param {string} fileName
 * @param {string} [tag] 如 v0.4.9；缺省 latest
 */
function cnbReleaseDownloadUrl(fileName, tag) {
  const file = encodeURIComponent(fileName)
  if (tag) {
    const t = /^v/i.test(String(tag)) ? String(tag) : `v${tag}`
    return `${CNB_WEB_ENDPOINT}/${CNB_REPO_SLUG}/-/releases/download/${encodeURIComponent(t)}/${file}`
  }
  return `${CNB_WEB_ENDPOINT}/${CNB_REPO_SLUG}/-/releases/latest/download/${file}`
}

module.exports = {
  DEV_URL,
  APP_ID,
  PREVIEW_TITLEBAR_HEIGHT,
  APP_ROOT,
  ASSETS_DIR,
  PRELOAD_PATH,
  PROCESS_GROUP_LABELS,
  CNB_API_ENDPOINT,
  CNB_WEB_ENDPOINT,
  CNB_REPO_SLUG,
  CNB_WEB_RELEASES,
  CNB_WEB_RELEASES_JSON,
  cnbReleaseDownloadUrl,
}
