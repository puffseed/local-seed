/** 统一 AI 接入层：本机 GGUF 优先，回落 OpenAI 兼容 API Key；双路流式输出 */
import type { AiConfig } from '@/composables/useLocalApiKey'
import { getAiConfigSnapshot } from '@/composables/useLocalApiKey'
import { getActiveOfflineModelId, isLocalModelActive } from '@/config/offlineModels'
import { streamLocalChatCompletion } from './localModelClient'
import { estimateTokens, recordTokenUsage } from './tokenUsage'

export interface StreamChatOptions {
  config?: AiConfig
  system: string
  user: string
  onDelta: (delta: string) => void
  signal?: AbortSignal
  maxTokens?: number
  onStatus?: (status: string) => void
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

function buildUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, '')
  return /\/chat\/completions$/.test(trimmed) ? trimmed : `${trimmed}/chat/completions`
}

/** 连接测试：最小非流式请求，验证 Key / 地址 / 模型名 */
export async function testChatCompletion(options: {
  config: AiConfig
  signal?: AbortSignal
}): Promise<string> {
  const { config, signal } = options
  const response = await fetch(buildUrl(config.baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      stream: false,
      max_tokens: 4,
      messages: [{ role: 'user', content: 'hi' }],
    }),
    signal,
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    let hint = '请检查密钥 / 接口地址 / 模型名'
    if (response.status === 401 || response.status === 403) hint = 'API Key 无效或无权限'
    else if (response.status === 404) hint = '接口地址或模型名不存在'
    else if (response.status === 429) hint = '请求过于频繁或额度不足'
    throw new Error(`连接失败（${response.status}）：${hint}${text ? ` · ${text.slice(0, 120)}` : ''}`)
  }
  const json = (await response.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string } }>
  } | null
  return json?.choices?.[0]?.message?.content ?? ''
}

/** OpenAI 兼容流式对话（SSE 解析 + usage 统计） */
async function streamOpenAi(options: StreamChatOptions & { config: AiConfig }): Promise<string> {
  const { config, system, user, onDelta, signal, maxTokens } = options
  const response = await fetch(buildUrl(config.baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      stream: true,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      ...(typeof maxTokens === 'number' && maxTokens > 0 ? { max_tokens: maxTokens } : {}),
    }),
    signal,
  })
  if (!response.ok || !response.body) {
    const text = await response.text().catch(() => '')
    throw new Error(`AI 请求失败（${response.status}）：${text.slice(0, 200) || '请检查密钥 / 接口地址 / 模型名'}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  let usageInput: number | undefined
  let usageOutput: number | undefined
  let deltasSincePaint = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const payload = trimmed.slice(5).trim()
      if (payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string }; finish_reason?: string | null }>
          usage?: { prompt_tokens?: number; completion_tokens?: number }
        }
        if (json.usage) {
          usageInput = json.usage.prompt_tokens ?? usageInput
          usageOutput = json.usage.completion_tokens ?? usageOutput
        }
        const delta = json.choices?.[0]?.delta?.content
        if (delta) {
          full += delta
          onDelta(delta)
          deltasSincePaint += 1
          if (deltasSincePaint >= 8) {
            deltasSincePaint = 0
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
          }
        }
      } catch {
        // 忽略心跳 / 无法解析的分片
      }
    }
    if (deltasSincePaint > 0) {
      deltasSincePaint = 0
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    }
  }
  if (!full) throw new Error('AI 未返回内容，请检查密钥与额度')
  recordTokenUsage(
    usageInput ?? estimateTokens(`${system}\n${user}`),
    usageOutput ?? estimateTokens(full),
  )
  return full
}

/** 统一流式对话入口 */
export async function streamChatCompletion(options: StreamChatOptions): Promise<string> {
  const { system, user, onDelta, signal, maxTokens, onStatus } = options
  if (typeof window !== 'undefined' && window.desktop && isLocalModelActive()) {
    const text = await streamLocalChatCompletion({
      system,
      user,
      maxTokens,
      onDelta,
      onStatus,
      signal,
    })
    recordTokenUsage(estimateTokens(`${system}\n${user}`), estimateTokens(text))
    return text
  }
  const config = options.config ?? getAiConfigSnapshot()
  if (!config?.apiKey || !config.baseUrl || !config.model) {
    throw new Error('尚未接入 AI：请在「模型管理」启用本机离线模型或配置 API Key')
  }
  return streamOpenAi({ ...options, config })
}

/** 当前生效模型信息（供界面徽章展示） */
export function resolveActiveModel(): { provider: string; model: string; offline: boolean } {
  if (typeof window !== 'undefined' && window.desktop && isLocalModelActive()) {
    const id = getActiveOfflineModelId()
    return { provider: '本机离线', model: id, offline: true }
  }
  const config = getAiConfigSnapshot()
  if (!config?.apiKey || !config.baseUrl || !config.model) {
    return { provider: '', model: '', offline: false }
  }
  return { provider: config.vendorId || '自定义', model: config.model, offline: false }
}
