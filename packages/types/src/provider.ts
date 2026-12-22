export type ProviderKind =
  | 'openai'
  | 'azure-openai'
  | 'deepseek'
  | 'qwen'
  | 'zhipu'
  | 'moonshot'
  | 'volcengine'
  | 'ollama-remote'
  | 'openai-compatible'
  | 'local-ollama'
  | 'local-llama'
  | 'dev-mock'

export type ModelCap = 'chat' | 'vision' | 'embedding' | 'reasoning' | 'tool'

export interface ModelEntry {
  id: string
  displayName: string
  caps: ModelCap[]
  contextWindow?: number
  maxOutput?: number
  pricePerMTok?: { input: number; output: number }
}

export interface ProviderConfig {
  id: string
  kind: ProviderKind
  label: string
  baseUrl?: string
  authMode: 'bearer' | 'api-key-header' | 'azure' | 'none'
  extraHeaders?: Record<string, string>
  models: ModelEntry[]
  enabled: boolean
  createdAt: number
}

/** 前端可见的厂商视图：密钥只以掩码出现 */
export interface ProviderView {
  id: string
  kind: ProviderKind
  label: string
  baseUrl?: string
  authMode: ProviderConfig['authMode']
  extraHeaders?: Record<string, string>
  models: ModelEntry[]
  enabled: boolean
  createdAt: number
  maskedKey: string | null
  hasKey: boolean
}

export interface ProviderInput {
  id?: string
  kind: ProviderKind
  label: string
  baseUrl?: string
  authMode?: ProviderConfig['authMode']
  extraHeaders?: Record<string, string>
  models?: ModelEntry[]
  enabled?: boolean
  /** 一次性写入，后端不得回传明文 */
  apiKey?: string
}

export interface ProbeReport {
  ok: boolean
  latencyMs: number
  modelCount: number
  models: ModelEntry[]
  error?: { code: string; message: string }
}

export const BUILTIN_PROVIDER_KINDS: { kind: ProviderKind; label: string; defaultBaseUrl?: string }[] = [
  { kind: 'openai', label: 'OpenAI', defaultBaseUrl: 'https://api.openai.com/v1' },
  { kind: 'azure-openai', label: 'Azure OpenAI' },
  { kind: 'deepseek', label: 'DeepSeek', defaultBaseUrl: 'https://api.deepseek.com/v1' },
  { kind: 'qwen', label: '通义千问', defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { kind: 'zhipu', label: '智谱 GLM', defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4' },
  { kind: 'moonshot', label: 'Moonshot', defaultBaseUrl: 'https://api.moonshot.cn/v1' },
  { kind: 'volcengine', label: '火山方舟', defaultBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3' },
  { kind: 'ollama-remote', label: 'Ollama 远程', defaultBaseUrl: 'http://127.0.0.1:11434' },
  { kind: 'openai-compatible', label: 'OpenAI 兼容端点' },
]
