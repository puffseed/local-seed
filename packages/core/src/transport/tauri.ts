import type {
  Capabilities,
  ChatRequest,
  CommandMap,
  EventMap,
  StreamHandle,
  StreamSink,
  Unsubscribe,
} from '@local-seed/types'
import type { Transport } from './interface'

export type TauriInvoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>
export type TauriListen = <T>(event: string, handler: (event: { payload: T }) => void) => Promise<() => void>

export class TauriTransport implements Transport {
  readonly runtime = 'tauri' as const

  constructor(
    private readonly invokeFn: TauriInvoke,
    private readonly listenFn: TauriListen,
  ) {}

  probe(): Promise<Capabilities> {
    return this.invoke('probe_capabilities')
  }

  invoke<K extends keyof CommandMap>(cmd: K, args?: CommandMap[K]['args']): Promise<CommandMap[K]['result']> {
    if (args == null) return this.invokeFn(cmd)
    return this.invokeFn(cmd, { req: args as Record<string, unknown> })
  }

  on<E extends keyof EventMap>(event: E, cb: (payload: EventMap[E]) => void): Unsubscribe {
    let unlisten: (() => void) | undefined
    void this.listenFn<EventMap[E]>(event, (ev) => cb(ev.payload)).then((fn) => {
      unlisten = fn
    })
    return () => unlisten?.()
  }

  async streamChat(req: ChatRequest, sink: StreamSink): Promise<StreamHandle> {
    const { streamId } = await this.invoke('chat_start', req)
    const offs: Unsubscribe[] = []
    const cleanup = () => offs.forEach((fn) => fn())

    offs.push(
      this.on('chat:delta', (p) => {
        if (p.streamId === streamId) sink.onDelta(p.text)
      }),
    )
    offs.push(
      this.on('chat:reasoning', (p) => {
        if (p.streamId === streamId) sink.onReasoning?.(p.text)
      }),
    )
    offs.push(
      this.on('chat:done', (p) => {
        if (p.streamId !== streamId) return
        cleanup()
        sink.onDone(p.finishReason)
      }),
    )
    offs.push(
      this.on('chat:error', (p) => {
        if (p.streamId !== streamId) return
        cleanup()
        sink.onError({ code: p.code, message: p.message, retryable: p.retryable })
      }),
    )

    return {
      streamId,
      abort: async () => {
        await this.invoke('chat_abort', { streamId })
      },
    }
  }
}
