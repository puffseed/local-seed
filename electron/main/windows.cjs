/**
 * 业务说明：窗口族模块（主窗 / 应用子窗 / 内置浏览器预览窗）
 * - 三端（win / mac / linux）统一无框窗口：原生标题栏移除，由渲染端 AppHeader 充当
 *   自定义标题栏（拖拽区 + 右上角窗口控制按钮，经 preload 桥 IPC 控制）
 * - 窗口链路拦截（attachWindowChrome）：应用自身地址 → 无框应用子窗（帮助文档等）；
 *   外部 http(s) → 内置浏览器预览窗（不唤起系统浏览器）；其余一律拒绝
 */
const { app, BrowserWindow, WebContentsView } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { DEV_URL, PRELOAD_PATH, PREVIEW_TITLEBAR_HEIGHT } = require('./config.cjs')
const { windowIcon, readFaviconDataUrl } = require('./icons.cjs')
const { buildPreviewShellHtml } = require('./preview-shell.cjs')

/** 主窗口引用（托盘恢复入口定位使用；关闭后由 isDestroyed 兜底重建） */
let mainWindow = null

/** 应用自身地址（打包态 file:// 或 dev 服务器同源）：另开无框应用子窗承载 */
function isAppOwnUrl(url) {
  try {
    if (url.startsWith('file:')) return true
    return new URL(url).origin === new URL(DEV_URL).origin
  } catch {
    return false
  }
}

/** 应用窗口共用 webPreferences（preload 桥 + 安全默认） */
function appWebPreferences() {
  return {
    preload: PRELOAD_PATH,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  }
}

/**
 * 窗口链路拦截（setWindowOpenHandler + will-navigate 双保险）：
 * - 应用自身地址 → 另开无框应用子窗（帮助文档窗口等）
 * - 外部 http(s) → 内置浏览器预览窗（不唤起系统浏览器）
 * - 其余（about:blank 占位等非导航跳转）→ 一律拒绝
 */
function attachWindowChrome(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAppOwnUrl(url)) {
      createAppWindow(url)
    } else if (/^https?:/i.test(url)) {
      createPreviewWindow(url)
    }
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    /* 应用自身地址（dev HMR 整页刷新 / file:// 路由跳转）放行 */
    if (!url || isAppOwnUrl(url)) return
    if (/^https?:/i.test(url)) {
      event.preventDefault()
      createPreviewWindow(url)
    } else {
      event.preventDefault()
    }
  })
}

/**
 * 内置浏览器预览窗：外部 http(s) 链接在应用内打开。
 * 标题条 = 本地外壳（左上角 LOGO = favicon.svg + 页面标题），窗口控制走系统原生控件：
 * win / linux 用 titleBarStyle 'hidden' + titleBarOverlay（系统绘制三键，功能不依赖渲染层桥），
 * macOS 用 hiddenInset（原生红绿灯）；页面内容经 WebContentsView 顶级访客承载（不受 X-Frame-Options 限制）。
 */
function createPreviewWindow(url) {
  const isMac = process.platform === 'darwin'
  const win = new BrowserWindow({
    width: 1080,
    height: 760,
    minWidth: 640,
    minHeight: 400,
    icon: windowIcon(),
    skipTaskbar: false,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    ...(isMac ? {} : { titleBarOverlay: { color: '#f5f5f7', symbolColor: '#5f6368', height: PREVIEW_TITLEBAR_HEIGHT } }),
    title: url,
    backgroundColor: '#ffffff',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  /* 外壳页：本地生成 HTML（favicon data URL 内联），落盘临时文件经 file:// 加载，随窗口关闭清理 */
  const shellFile = path.join(app.getPath('temp'), `localseed-preview-shell-${process.pid}-${Date.now()}.html`)
  fs.writeFileSync(shellFile, buildPreviewShellHtml(readFaviconDataUrl(), url, isMac), 'utf8')
  win.on('closed', () => {
    fs.promises.unlink(shellFile).catch(() => {})
  })
  win.loadFile(shellFile)

  /* 页面内容访客视图：占满标题条以下区域，随窗口尺寸联动 */
  const guest = new WebContentsView()
  guest.setBackgroundColor('#ffffff')
  win.contentView.addChildView(guest)
  const layoutGuest = () => {
    const { width, height } = win.getContentBounds()
    guest.setBounds({ x: 0, y: PREVIEW_TITLEBAR_HEIGHT, width, height: Math.max(0, height - PREVIEW_TITLEBAR_HEIGHT) })
  }
  win.on('resize', layoutGuest)
  win.once('ready-to-show', () => {
    layoutGuest()
    win.show()
  })

  /* 标题同步：初始为 URL，页面标题就绪后回写外壳标题条与窗口标题 */
  const syncTitle = (text) => {
    win.setTitle(text)
    win.webContents.executeJavaScript(`window.__setPreviewTitle(${JSON.stringify(text)})`).catch(() => {})
  }
  guest.webContents.on('did-navigate', (_event, navigatedUrl) => syncTitle(navigatedUrl))
  guest.webContents.on('page-title-updated', (event, title) => {
    event.preventDefault()
    syncTitle(title)
  })

  /* 预览窗内再点开新窗口（target=_blank）仍走内置浏览器预览，不走系统浏览器 */
  guest.webContents.setWindowOpenHandler(({ url: nextUrl }) => {
    if (/^https?:/i.test(nextUrl)) createPreviewWindow(nextUrl)
    return { action: 'deny' }
  })

  guest.webContents.loadURL(url).then(() => guest.webContents.focus()).catch(() => {})
  return win
}

/** 应用子窗（帮助文档窗口等）：与主窗同款无框形态 + preload 桥 */
function createAppWindow(url) {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 1024,
    minHeight: 640,
    autoHideMenuBar: true,
    icon: windowIcon(),
    skipTaskbar: false,
    frame: false,
    backgroundColor: '#f5f5f7',
    show: false,
    webPreferences: appWebPreferences(),
  })
  attachWindowChrome(win)
  win.once('ready-to-show', () => win.show())
  if (url.startsWith('file:')) {
    win.loadFile(path.join(__dirname, '../../dist/index.html'), { hash: new URL(url).hash.slice(1) || undefined })
  } else {
    win.loadURL(url)
  }
  return win
}

/** 主窗口：应用入口窗（渲染端 AppHeader 兼任自定义标题栏） */
function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 640,
    autoHideMenuBar: true,
    icon: windowIcon(),
    frame: false,
    title: '本机 AI 问答',
    backgroundColor: '#f5f5f7',
    /* 任务栏常驻按钮：应用运行期间即出现（favicon 图标），最小化后经任务栏 / 托盘均可恢复 */
    skipTaskbar: false,
    webPreferences: appWebPreferences(),
  })
  mainWindow = win

  attachWindowChrome(win)

  if (!app.isPackaged) {
    win.loadURL(DEV_URL)
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '../../dist/index.html'))
  }
}

/** 显示并聚焦主窗口（托盘单击 / 菜单「打开应用」/ 二次启动入口；窗口已关闭则重建） */
function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

module.exports = {
  createWindow,
  createAppWindow,
  createPreviewWindow,
  attachWindowChrome,
  showMainWindow,
}
