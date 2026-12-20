/**
 * 业务说明：Electron 主进程入口（编排层——只做生命周期与模块装配，业务实现见各模块）
 * - 模块划分（依赖单向，禁止互相回环引用）：
 *   · config.cjs       全局常量（DEV_URL / APP_ID / 路径基点 / 进程分组标签）
 *   · icons.cjs        应用图标（窗口图标 / 预览窗 LOGO data URL）
 *   · windows.cjs      窗口族（主窗 / 应用子窗 / 内置浏览器预览窗 + 链路拦截）
 *   · metrics.cjs      资源占用采样
 *   · ipc.cjs          桌面端 IPC（窗口控制 / 资源采样）
 *   · tray.cjs         系统托盘 + dev 态任务栏身份快捷方式
 *   · preview-shell.cjs 预览窗外壳 HTML 生成
 *   · updater.cjs      桌面端版本更新（CNB Release 探测；网页端走渲染层 fetch）
 * - 三端（win / mac / linux）统一无框窗口：原生标题栏移除，由渲染端 AppHeader 充当
 *   自定义标题栏（拖拽区 + 右上角窗口控制按钮，经 preload 桥 IPC 控制）
 * - 外部链接统一走「内置浏览器预览窗」（BrowserWindow 打开，不唤起系统浏览器）；
 *   应用自身路由（帮助文档窗口等）另开同款无框应用子窗
 */
const { app, BrowserWindow } = require('electron')
const { APP_ID } = require('./config.cjs')
const { windowIcon } = require('./icons.cjs')
const { createWindow, showMainWindow } = require('./windows.cjs')
const { registerDesktopIpc } = require('./ipc.cjs')
const { createTray, ensureTaskbarIdentityShortcut } = require('./tray.cjs')
const { startUpdateScheduler } = require('./updater.cjs')

/* 单实例锁：任务栏「打开应用」入口 / 重复启动不再多开进程，统一聚焦已有主窗口 */
const gotSingleInstanceLock = app.requestSingleInstanceLock()
app.on('second-instance', () => showMainWindow())

if (gotSingleInstanceLock) {
  app.whenReady().then(() => {
    app.setAppUserModelId(APP_ID)
    ensureTaskbarIdentityShortcut()
    registerDesktopIpc()
    /* dev 态 mac Dock 图标（打包态由 electron-builder 图标资源承载） */
    if (process.platform === 'darwin' && !app.isPackaged) {
      const icon = windowIcon()
      if (icon && app.dock) app.dock.setIcon(icon)
    }
    /* 托盘创建失败（部分 Linux 桌面缺 appindicator）不阻塞应用启动 */
    try {
      createTray()
    } catch (error) {
      console.error('[tray] create failed:', error)
    }
    createWindow()
    /* 打包态后台探测 CNB 最新 Release；发现新版本由页头徽标提示，用户点击后再下载 */
    startUpdateScheduler()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
} else {
  app.quit()
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
