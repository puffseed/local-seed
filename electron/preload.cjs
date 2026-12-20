/**
 * 业务说明：桌面端预加载桥（主进程 ⇄ 渲染进程）
 * - contextIsolation 开启，仅暴露白名单 API（window.desktop）
 * - 渲染进程经此调用窗口控制（最小化 / 最大化切换 / 关闭 / 最大化状态查询）与本机离线模型下载
 * - 纯 Web 环境（vite dev 直开浏览器）无此桥，渲染端据其存在与否降级为普通页头
 */
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktop', {
  /** 桌面端标识（渲染端据此启用自定义标题栏 / 窗口控制） */
  isDesktop: true,
  /** 最小化窗口 */
  minimize: () => ipcRenderer.invoke('desktop:minimize'),
  /** 最大化 / 还原切换 */
  toggleMaximize: () => ipcRenderer.invoke('desktop:maximize-toggle'),
  /** 关闭窗口 */
  close: () => ipcRenderer.invoke('desktop:close'),
  /** 查询当前窗口是否处于最大化（配合 resize 事件刷新控制按钮图标态） */
  isMaximized: () => ipcRenderer.invoke('desktop:is-maximized'),
  /** 资源占用采样：系统内存 + 本应用进程分组指标（资源占用弹窗用） */
  getAppMetrics: () => ipcRenderer.invoke('desktop:app-metrics'),
  /** 品牌 LOGO data URL（electron/assets/icon.png 转 data URL，页头 LOGO 用） */
  getAppIcon: () => ipcRenderer.invoke('desktop:app-icon'),
  /** 版本更新快照（有无新版本 / 下载进度） */
  getUpdateStatus: () => ipcRenderer.invoke('desktop:update-status'),
  /** 主动检查 CNB 最新 Release */
  checkUpdate: () => ipcRenderer.invoke('desktop:update-check'),
  /** 用户确认后下载安装包并拉起安装 */
  applyUpdate: () => ipcRenderer.invoke('desktop:update-apply'),
  /** 本机系统信息（离线模型推荐用） */
  getSystemInfo: () => ipcRenderer.invoke('desktop:model-system-info'),
  /** 拉起系统目录选择（模型存放位置） */
  pickModelDirectory: () => ipcRenderer.invoke('desktop:model-pick-directory'),
  /** 探测本地模型文件是否存在 */
  checkModelFile: (filePath) => ipcRenderer.invoke('desktop:model-check-file', filePath),
  /** 下载离线模型到指定目录 */
  downloadModel: (payload) => ipcRenderer.invoke('desktop:model-download', payload),
  /** 订阅模型下载进度，返回取消订阅函数 */
  onModelDownloadProgress: (handler) => {
    const listener = (_event, payload) => handler(payload)
    ipcRenderer.on('desktop:model-download-progress', listener)
    return () => ipcRenderer.removeListener('desktop:model-download-progress', listener)
  },
  /** 本机 GGUF 流式生成（node-llama-cpp，主进程执行） */
  streamLocalCompletion: (payload) => ipcRenderer.invoke('desktop:local-completion', payload),
  /** 按 requestId 停止本机生成 */
  stopLocalCompletion: (requestId) => ipcRenderer.invoke('desktop:local-completion-stop', requestId),
  /** 订阅本机生成 token 增量，返回取消订阅函数 */
  onLocalModelToken: (handler) => {
    const listener = (_event, payload) => handler(payload)
    ipcRenderer.on('desktop:local-model-token', listener)
    return () => ipcRenderer.removeListener('desktop:local-model-token', listener)
  },
  /** 订阅本机模型加载状态（loading / ready，编辑器占位文案切换），返回取消订阅函数 */
  onLocalModelStatus: (handler) => {
    const listener = (_event, payload) => handler(payload)
    ipcRenderer.on('desktop:local-model-status', listener)
    return () => ipcRenderer.removeListener('desktop:local-model-status', listener)
  },
})
