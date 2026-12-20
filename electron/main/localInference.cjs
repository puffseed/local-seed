/**
 * 业务说明：桌面端本机离线模型推理（node-llama-cpp，仅主进程可用）
 * - 按模型路径缓存 LlamaModel，避免每次生成重复加载 GGUF
 * - 每次请求创建独立 context + chat session，token 增量经 webContents 推送
 * - 渲染端可凭 requestId 中止生成（AbortController + stopOnAbortSignal）
 */
const fs = require('fs')
const path = require('path')

const TOKEN_CHANNEL = 'desktop:local-model-token'
/** 模型加载状态推送（O-2：加载可能 5~30s，编辑器占位文案据此显示「模型加载中」） */
const STATUS_CHANNEL = 'desktop:local-model-status'
/**
 * 上下文尺寸分级回退：通用问答系统提示 + 用户输入，16K 起步；
 * 创建失败（显存 / 内存不足）时逐级降档。
 */
const CONTEXT_SIZE_CANDIDATES = [16384, 8192, 4096]
const DEFAULT_MAX_TOKENS = 2048

let runtimePromise = null
let llamaPromise = null
const modelCache = new Map()
const activeGenerations = new Map()

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = import('node-llama-cpp').then((module) => ({
      getLlama: module.getLlama,
      LlamaChatSession: module.LlamaChatSession,
    }))
  }
  return runtimePromise
}

async function getLlamaInstance() {
  if (!llamaPromise) {
    /* build:'never' 禁止运行期联网拉取二进制（离线可用）；预编译产物随 npm 包分发 */
    llamaPromise = getRuntime().then(({ getLlama }) => getLlama({ build: 'never' }))
  }
  return llamaPromise
}

async function loadModel(modelPath, sender, requestId) {
  const cached = modelCache.get(modelPath)
  if (cached) return cached
  /* O-2：加载开始 / 结束状态推送（编辑器占位文案切换「模型加载中」） */
  const sendStatus = (status) => {
    if (sender && !sender.isDestroyed()) {
      try {
        sender.send(STATUS_CHANNEL, { requestId, status })
      } catch {}
    }
  }
  sendStatus('loading')
  try {
    const llama = await getLlamaInstance()
    const model = await llama.loadModel({ modelPath })
    /* O-3：仅保留最近一个模型实例——切换模型后释放旧 GGUF（dispose 幂等容错），避免内存 / 显存只增不减 */
    for (const [oldPath, oldModel] of modelCache) {
      if (oldPath !== modelPath) {
        try {
          await oldModel.dispose?.()
        } catch {}
        modelCache.delete(oldPath)
      }
    }
    modelCache.set(modelPath, model)
    return model
  } finally {
    sendStatus('ready')
  }
}

function validatePayload(payload) {
  if (!payload || typeof payload.requestId !== 'string' || !payload.requestId) {
    return '请求标识无效'
  }
  if (typeof payload.modelPath !== 'string' || !payload.modelPath) {
    return '未指定本机模型文件'
  }
  if (path.extname(payload.modelPath).toLowerCase() !== '.gguf') {
    return '本机模型文件必须是 .gguf'
  }
  try {
    if (!fs.statSync(payload.modelPath).isFile()) return '本机模型文件不存在'
  } catch {
    return '本机模型文件不存在'
  }
  if (typeof payload.user !== 'string' || !payload.user.trim()) {
    return '生成内容为空'
  }
  return ''
}

async function streamLocalCompletion(payload, sender) {
  const invalid = validatePayload(payload)
  if (invalid) return { ok: false, error: invalid }

  const controller = new AbortController()
  activeGenerations.set(payload.requestId, controller)
  let context = null
  try {
    const { LlamaChatSession } = await getRuntime()
    const model = await loadModel(payload.modelPath, sender, payload.requestId)
    /* 上下文分级回退：固定 16K 起步，创建失败（显存 / 内存不足）时逐级降档 */
    const requested = CONTEXT_SIZE_CANDIDATES[0]
    const candidates = [requested, ...CONTEXT_SIZE_CANDIDATES.filter((size) => size < requested)]
    let lastContextError = null
    for (const contextSize of candidates) {
      try {
        context = await model.createContext({ contextSize })
        break
      } catch (error) {
        lastContextError = error
        context = null
      }
    }
    if (!context) {
      throw lastContextError instanceof Error ? lastContextError : new Error('无法创建模型上下文')
    }
    /* 输出上限不超过上下文一半：为系统提示 + 用户输入留足空间，避免 context shift 压缩失败 */
    const contextSize = context.getContextSize?.() ?? requested
    const maxTokens = Math.min(
      Number(payload.maxTokens) > 0 ? Number(payload.maxTokens) : DEFAULT_MAX_TOKENS,
      Math.floor(contextSize / 2),
    )
    const sequence = context.getSequence()
    const systemPrompt = [payload.system, payload.extraSystem].filter((part) => typeof part === 'string' && part.trim()).join('\n\n')
    const session = new LlamaChatSession({
      contextSequence: sequence,
      systemPrompt,
    })
    /* 采样温度：固定 0.6（低温缓解小模型内容塌缩 / 复读循环，已由下方采样参数兜底） */
    const temperature = 0.6
    const text = await session.prompt(payload.user, {
      onTextChunk: (chunk) => {
        if (!sender.isDestroyed()) {
          sender.send(TOKEN_CHANNEL, { requestId: payload.requestId, text: chunk })
        }
      },
      signal: controller.signal,
      stopOnAbortSignal: true,
      temperature,
      maxTokens,
      /* 采样裁剪：minP/topK/topP 削掉低温长尾，降低退化分布下「复读机」循环概率 */
      minP: 0.05,
      topK: 40,
      topP: 0.92,
      /* 经典重复惩罚：惩罚窗口从默认 64 扩到 512 token，覆盖整行循环跨度 */
      repeatPenalty: { penalty: 1.15, lastTokens: 512 },
      /* DRY 抗重复采样：打断小模型「复读机」式逐行循环，重复序列按指数惩罚压制 */
      dryRepeatPenalty: { strength: 0.8, base: 1.75, allowedLength: 2 },
    })
    return { ok: true, text }
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, aborted: true, error: '已停止生成' }
    console.error('[local-inference]', error)
    return { ok: false, error: error instanceof Error ? error.message : '本机模型生成失败' }
  } finally {
    activeGenerations.delete(payload.requestId)
    if (context && typeof context.dispose === 'function') {
      try {
        await context.dispose()
      } catch {}
    }
  }
}

function stopLocalCompletion(requestId) {
  const controller = activeGenerations.get(requestId)
  if (!controller) return false
  controller.abort()
  return true
}

module.exports = {
  streamLocalCompletion,
  stopLocalCompletion,
}
