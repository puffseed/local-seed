import type {
  Capabilities,
  ChatMessage,
  ChatRequest,
  ChatSession,
  ChatStartReq,
  CommandMap,
  EventMap,
  ModelEntry,
  ProbeReport,
  ProviderInput,
  ProviderView,
  StreamHandle,
  StreamSink,
  Unsubscribe,
} from '@local-seed/types'
import { MOCK_CAPABILITIES } from '@local-seed/types'
import type { Transport } from './interface'

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export class MockTransport implements Transport {
  readonly runtime = 'mock' as const
  private providers: ProviderView[] = [
    {
      id: 'dev-mock',
      kind: 'dev-mock',
      label: '开发模拟厂商',
      authMode: 'none',
      models: [{ id: 'mock-chat', displayName: 'Mock Chat', caps: ['chat'], contextWindow: 8192 }],
      enabled: true,
      createdAt: Date.now(),
      maskedKey: null,
      hasKey: false,
    },
  ]
  private sessions: ChatSession[] = []
  private messages = new Map<string, ChatMessage[]>()
  private abortFlags = new Map<string, boolean>()
  private listeners = new Map<string, Set<(payload: unknown) => void>>()
  private settings = new Map<string, unknown>()
  private offline = false
  capabilities: Capabilities = { ...MOCK_CAPABILITIES }

  async probe(): Promise<Capabilities> {
    return { ...this.capabilities, offlineMode: this.offline }
  }

  on<E extends keyof EventMap>(event: E, cb: (payload: EventMap[E]) => void): Unsubscribe {
    const set = this.listeners.get(event) ?? new Set()
    set.add(cb as (payload: unknown) => void)
    this.listeners.set(event, set)
    return () => set.delete(cb as (payload: unknown) => void)
  }

  private emit<E extends keyof EventMap>(event: E, payload: EventMap[E]) {
    this.listeners.get(event)?.forEach((cb) => cb(payload))
  }

  async invoke<K extends keyof CommandMap>(cmd: K, args?: CommandMap[K]['args']): Promise<CommandMap[K]['result']> {
    switch (cmd) {
      case 'probe_capabilities':
        return (await this.probe()) as CommandMap[K]['result']
      case 'provider_list':
        return this.providers as CommandMap[K]['result']
      case 'provider_upsert': {
        const input = args as ProviderInput
        const id = input.id ?? uid('prov')
        const view: ProviderView = {
          id,
          kind: input.kind,
          label: input.label,
          baseUrl: input.baseUrl,
          authMode: input.authMode ?? 'bearer',
          extraHeaders: input.extraHeaders,
          models: input.models ?? [],
          enabled: input.enabled ?? true,
          createdAt: Date.now(),
          maskedKey: input.apiKey ? maskKey(input.apiKey) : this.providers.find((p) => p.id === id)?.maskedKey ?? null,
          hasKey: Boolean(input.apiKey) || Boolean(this.providers.find((p) => p.id === id)?.hasKey),
        }
        this.providers = [...this.providers.filter((p) => p.id !== id), view]
        return view as CommandMap[K]['result']
      }
      case 'provider_delete': {
        const { id } = args as { id: string }
        this.providers = this.providers.filter((p) => p.id !== id)
        return undefined as CommandMap[K]['result']
      }
      case 'provider_probe': {
        const { id } = args as { id: string }
        const p = this.providers.find((x) => x.id === id)
        const report: ProbeReport = p
          ? { ok: true, latencyMs: 12, modelCount: p.models.length, models: p.models }
          : { ok: false, latencyMs: 0, modelCount: 0, models: [], error: { code: 'LS-PROVIDER-001', message: '厂商不存在' } }
        return report as CommandMap[K]['result']
      }
      case 'model_list': {
        const { providerId } = (args ?? {}) as { providerId?: string }
        const models: ModelEntry[] = this.providers
          .filter((p) => !providerId || p.id === providerId)
          .flatMap((p) => p.models)
        return models as CommandMap[K]['result']
      }
      case 'session_list':
        return [...this.sessions].sort((a, b) => b.updatedAt - a.updatedAt) as CommandMap[K]['result']
      case 'session_upsert': {
        const input = args as Partial<ChatSession> & { title: string }
        const now = Date.now()
        const existing = input.id ? this.sessions.find((s) => s.id === input.id) : undefined
        const session: ChatSession = {
          id: existing?.id ?? uid('ses'),
          title: input.title,
          providerId: input.providerId ?? existing?.providerId ?? 'dev-mock',
          modelId: input.modelId ?? existing?.modelId ?? 'mock-chat',
          systemPrompt: input.systemPrompt ?? existing?.systemPrompt,
          params: input.params ?? existing?.params ?? { temperature: 0.7 },
          parentId: input.parentId ?? existing?.parentId,
          pinned: input.pinned ?? existing?.pinned ?? false,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        }
        this.sessions = [...this.sessions.filter((s) => s.id !== session.id), session]
        return session as CommandMap[K]['result']
      }
      case 'session_delete': {
        const { id } = args as { id: string }
        this.sessions = this.sessions.filter((s) => s.id !== id)
        this.messages.delete(id)
        return undefined as CommandMap[K]['result']
      }
      case 'message_list': {
        const { sessionId, limit = 50 } = args as { sessionId: string; cursor?: number; limit?: number }
        const items = (this.messages.get(sessionId) ?? []).slice(-limit)
        return { items } as CommandMap[K]['result']
      }
      case 'chat_start': {
        const handle = await this.streamChat(args as ChatStartReq, {
          onDelta: () => undefined,
          onDone: () => undefined,
          onError: () => undefined,
        })
        return { streamId: handle.streamId } as CommandMap[K]['result']
      }
      case 'chat_abort': {
        const { streamId } = args as { streamId: string }
        this.abortFlags.set(streamId, true)
        return undefined as CommandMap[K]['result']
      }
      case 'vault_key_set': {
        const { providerId, key } = args as { providerId: string; key: string }
        const p = this.providers.find((x) => x.id === providerId)
        if (p) {
          p.maskedKey = maskKey(key)
          p.hasKey = true
        }
        return { masked: maskKey(key) } as CommandMap[K]['result']
      }
      case 'vault_key_test':
        return { ok: true, latencyMs: 8 } as CommandMap[K]['result']
      case 'offline_mode_set':
        this.offline = (args as { enabled: boolean }).enabled
        return undefined as CommandMap[K]['result']
      case 'settings_get':
        return this.settings.get((args as { key: string }).key) as CommandMap[K]['result']
      case 'settings_set': {
        const { key, value } = args as { key: string; value: unknown }
        this.settings.set(key, value)
        return undefined as CommandMap[K]['result']
      }
      case 'local_models_scan':
        return (this.capabilities.localInference
          ? [{ name: 'qwen2.5:0.5b', sizeBytes: 400_000_000, quantization: 'Q4_K_M' }]
          : []) as CommandMap[K]['result']
      case 'local_runtime_status':
        return {
          engine: this.capabilities.localInference ? 'ollama' : 'none',
          state: this.capabilities.localInference ? 'online' : 'offline',
        } as CommandMap[K]['result']
      default:
        throw new Error(`MockTransport: unsupported command ${String(cmd)}`)
    }
  }

  async streamChat(req: ChatRequest, sink: StreamSink): Promise<StreamHandle> {
    const streamId = uid('stm')
    this.abortFlags.set(streamId, false)
    const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? ''
    const reply = `这是 LocalSeed 模拟回复。你刚才说：${lastUser}`
    const sessionId = req.sessionId
    const now = Date.now()
    const userMsg: ChatMessage = {
      id: uid('msg'),
      sessionId,
      role: 'user',
      content: lastUser,
      status: 'ok',
      createdAt: now,
    }
    const assistant: ChatMessage = {
      id: uid('msg'),
      sessionId,
      role: 'assistant',
      content: '',
      status: 'streaming',
      createdAt: now + 1,
    }
    const list = this.messages.get(sessionId) ?? []
    this.messages.set(sessionId, [...list, userMsg, assistant])

    void (async () => {
      let i = 0
      for (const ch of reply) {
        if (this.abortFlags.get(streamId)) {
          assistant.status = 'aborted'
          assistant.content = reply.slice(0, i)
          sink.onDone('aborted')
          this.emit('chat:done', { streamId, finishReason: 'aborted' })
          return
        }
        i += 1
        assistant.content += ch
        sink.onDelta(ch)
        this.emit('chat:delta', { streamId, text: ch, index: i })
        await wait(8)
      }
      assistant.status = 'ok'
      sink.onDone('stop')
      this.emit('chat:done', { streamId, finishReason: 'stop' })
    })()

    return {
      streamId,
      abort: async () => {
        this.abortFlags.set(streamId, true)
      },
    }
  }
}

export function maskKey(key: string): string {
  if (key.length <= 4) return '****'
  return `${key.slice(0, 3)}****${key.slice(-4)}`
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
