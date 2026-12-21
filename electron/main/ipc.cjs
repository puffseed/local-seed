/**
 * 业务说明：桌面端 IPC 模块（渲染端经 preload 桥调用，sender 定位所属窗口）
 * - 窗口控制：最小化 / 最大化切换 / 关闭 / 最大化状态查询
 * - 资源占用采样：desktop:app-metrics（资源占用弹窗）
 * - 版本更新：desktop:update-*（仅打包态；探测 CNB 最新 Release）
 * - 本机离线模型：desktop:model-*（系统信息 / 目录选择 / 文件探测 / GGUF 下载）
 * - 本机推理：desktop:local-completion*（node-llama-cpp 主进程流式生成 / 停止）
 */
const { BrowserWindow, ipcMain } = require('electron')
const { collectAppMetrics } = require('./metrics.cjs')
const { windowIcon } = require('./icons.cjs')
const { checkForUpdate, getUpdateSnapshot, applyUpdate } = require('./updater.cjs')
const { getSystemInfo, pickModelDirectory, checkModelFile, downloadModel } = require('./offlineModel.cjs')
const { streamLocalCompletion, stopLocalCompletion } = require('./localInference.cjs')

function registerDesktopIpc() {
  /* 品牌图标 data URL（页头 LOGO 用，electron/assets/icon.png）：ico 为 Windows 资源容器格式
     <img> 不支持，渲染端统一使用 PNG data URL */
  ipcMain.handle('desktop:app-icon', () => {
    return windowIcon()?.toDataURL() ?? ''
  })
  ipcMain.handle('desktop:minimize', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })
  ipcMain.handle('desktop:maximize-toggle', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
  ipcMain.handle('desktop:close', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })
  ipcMain.handle('desktop:is-maximized', (event) => {
    return BrowserWindow.fromWebContents(event.sender)?.isMaximized() ?? false
  })
  /* 资源占用采样（资源占用弹窗用）：系统内存 + 本应用进程分组指标 */
  ipcMain.handle('desktop:app-metrics', () => {
    return collectAppMetrics()
  })
  /* 版本更新：查询快照 / 主动检查 / 用户确认后下载安装 */
  ipcMain.handle('desktop:update-status', () => getUpdateSnapshot())
  ipcMain.handle('desktop:update-check', () => checkForUpdate())
  ipcMain.handle('desktop:update-apply', () => applyUpdate())
  /* 本机离线模型：系统信息 / 目录选择 / 文件探测 / 下载（进度经 sender 推送） */
  ipcMain.handle('desktop:model-system-info', () => getSystemInfo())
  ipcMain.handle('desktop:model-pick-directory', () => pickModelDirectory())
  ipcMain.handle('desktop:model-check-file', (_event, filePath) => checkModelFile(filePath))
  ipcMain.handle('desktop:model-download', (event, payload) => downloadModel(payload, event.sender))
  /* 本机推理：主进程加载 GGUF 流式生成，渲染端按 requestId 订阅 / 停止 */
  ipcMain.handle('desktop:local-completion', (event, payload) => streamLocalCompletion(payload, event.sender))
  ipcMain.handle('desktop:local-completion-stop', (_event, requestId) => stopLocalCompletion(requestId))
}

module.exports = {
  registerDesktopIpc,
}
