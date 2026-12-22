import type { ChatStartReq, ChatStartResp, ChatSession, ChatMessage } from './chat'
import type { ProbeReport, ProviderInput, ProviderView, ModelEntry } from './provider'
import type { Capabilities } from './runtime'

export interface RuntimeStatus {
  engine: 'ollama' | 'llama-cpp' | 'none'
  state: 'online' | 'offline' | 'loading'
  model?: string
  tokensPerSec?: number
}

export interface LocalModel {
  name: string
  sizeBytes?: number
  quantization?: string
  parameterSize?: string
}

export interface CommandMap {
  probe_capabilities: { args: Record<string, never> | void; result: Capabilities }
  provider_list: { args: Record<string, never> | void; result: ProviderView[] }
  provider_upsert: { args: ProviderInput; result: ProviderView }
  provider_delete: { args: { id: string }; result: void }
  provider_probe: { args: { id: string }; result: ProbeReport }
  model_list: { args: { providerId?: string }; result: ModelEntry[] }
  chat_start: { args: ChatStartReq; result: ChatStartResp }
  chat_abort: { args: { streamId: string }; result: void }
  session_list: { args: Record<string, never> | void; result: ChatSession[] }
  session_upsert: { args: Partial<ChatSession> & { title: string }; result: ChatSession }
  session_delete: { args: { id: string }; result: void }
  message_list: { args: { sessionId: string; cursor?: number; limit?: number }; result: { items: ChatMessage[]; nextCursor?: number } }
  local_models_scan: { args: Record<string, never> | void; result: LocalModel[] }
  local_runtime_status: { args: Record<string, never> | void; result: RuntimeStatus }
  settings_get: { args: { key: string }; result: unknown }
  settings_set: { args: { key: string; value: unknown }; result: void }
  vault_key_set: { args: { providerId: string; key: string }; result: { masked: string } }
  vault_key_test: { args: { providerId: string }; result: { ok: boolean; latencyMs: number } }
  offline_mode_set: { args: { enabled: boolean }; result: void }
}

export interface EventMap {
  'chat:delta': { streamId: string; text: string; index: number }
  'chat:reasoning': { streamId: string; text: string }
  'chat:done': { streamId: string; finishReason?: string }
  'chat:error': { streamId: string; code: string; message: string; retryable: boolean }
  'chat:usage': { streamId: string; promptTokens: number; completionTokens: number }
  'task:progress': { taskId: string; kind: string; current: number; total: number; phase: string }
  'local:status': RuntimeStatus
}

export type Unsubscribe = () => void
