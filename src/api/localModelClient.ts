/** 桌面端本机 GGUF 流式生成（经 Electron 主进程 node-llama-cpp） */
import { getActiveOfflineModelId, readOfflineModelPath } from '@/config/offlineModels'

export interface LocalStreamOptions {
  system: string
  user: string
  extraSystem?: string
  maxTokens?: number
  onDelta: (delta: string) => void
  onStatus?: (status: string) => void
  signal?: AbortSignal
}

let requestSeq = 0

export async function streamLocalChatCompletion(options: LocalStreamOptions): Promise<string> {
  const bridge = window.desktop
  if (!bridge?.streamLocalCompletion) {
    throw new Error('离线模型仅桌面客户端可用；网页端请使用密钥模型')
  }
  const activeId = getActiveOfflineModelId()
  const modelPath = activeId ? readOfflineModelPath(activeId) : ''
  if (!activeId || !modelPath) throw new Error('尚未启用本机离线模型')
  if (options.signal?.aborted) throw new Error('已停止生成')

  const requestId = `local-completion-${Date.now()}-${++requestSeq}`
  const offToken = bridge.onLocalModelToken?.((payload) => {
    if (payload.requestId === requestId) options.onDelta(payload.text)
  })
  const offStatus = bridge.onLocalModelStatus?.((payload) => {
    if (payload.requestId !== requestId || !options.onStatus) return
    options.onStatus(payload.status === 'loading' ? '模型加载中，请稍候…' : '')
  })
  const onAbort = () => {
    void bridge.stopLocalCompletion?.(requestId)
  }
  options.signal?.addEventListener('abort', onAbort)

  try {
    const result = await bridge.streamLocalCompletion({
      requestId,
      modelPath,
      system: options.system,
      user: options.user,
      extraSystem: options.extraSystem,
      maxTokens: options.maxTokens,
    })
    if (!result.ok) throw new Error(result.error || '本机离线模型生成失败')
    return result.text || ''
  } finally {
    options.signal?.removeEventListener('abort', onAbort)
    offToken?.()
    offStatus?.()
  }
}
