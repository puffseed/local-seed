import type {
  Capabilities,
  ChatRequest,
  CommandMap,
  EventMap,
  StreamHandle,
  StreamSink,
  Unsubscribe,
} from '@local-seed/types'
import { WEB_CAPABILITIES } from '@local-seed/types'
import type { Transport } from './interface'
import { readSseStream } from './sse'

export class HttpSseTransport implements Transport {
  readonly runtime = 'web' as const

  constructor(private readonly options: { baseUrl: string; fetchImpl?: typeof fetch }) {}

  private get fetchFn(): typeof fetch {
    return this.options.fetchImpl ?? fetch
  }

  async probe(): Promise<Capabilities> {
    return { ...WEB_CAPABILITIES }
  }

  async invoke<K extends keyof CommandMap>(cmd: K, args?: CommandMap[K]['args']): Promise<CommandMap[K]['result']> {
    const res = await this.fetchFn(`${this.options.baseUrl.replace(/\/$/, '')}/v1/rpc/${cmd}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(args ?? {}),
    })
    if (!res.ok) {
      throw new Error(`Gateway ${cmd} failed: ${res.status}`)
    }
    if (res.status === 204) return undefined as CommandMap[K]['result']
    return (await res.json()) as CommandMap[K]['result']
  }

  on<E extends keyof EventMap>(_event: E, _cb: (payload: EventMap[E]) => void): Unsubscribe {
    return () => undefined
  }

  async streamChat(req: ChatRequest, sink: StreamSink): Promise<StreamHandle> {
    const controller = new AbortController()
    const streamId = `web_${Date.now()}`
    void (async () => {
      try {
        const res = await this.fetchFn(`${this.options.baseUrl.replace(/\/$/, '')}/v1/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(req),
          signal: controller.signal,
        })
        if (!res.ok || !res.body) {
          sink.onError({ code: 'LS-NET-001', message: `Gateway chat failed: ${res.status}`, retryable: true })
          return
        }
        await readSseStream(res.body, (chunk) => {
          if (chunk.reasoning) sink.onReasoning?.(chunk.reasoning)
          if (chunk.content) sink.onDelta(chunk.content)
        }, controller.signal)
        if (!controller.signal.aborted) sink.onDone('stop')
      } catch (err) {
        if (controller.signal.aborted) {
          sink.onDone('aborted')
          return
        }
        sink.onError({
          code: 'LS-NET-001',
          message: err instanceof Error ? err.message : '网络不可达',
          retryable: true,
        })
      }
    })()
    return {
      streamId,
      abort: async () => controller.abort(),
    }
  }
}
