import type {
  Capabilities,
  ChatRequest,
  CommandMap,
  EventMap,
  RuntimeKind,
  StreamHandle,
  StreamSink,
  Unsubscribe,
} from '@local-seed/types'

export interface Transport {
  readonly runtime: RuntimeKind
  probe(): Promise<Capabilities>
  streamChat(req: ChatRequest, sink: StreamSink): Promise<StreamHandle>
  invoke<K extends keyof CommandMap>(cmd: K, args?: CommandMap[K]['args']): Promise<CommandMap[K]['result']>
  on<E extends keyof EventMap>(event: E, cb: (payload: EventMap[E]) => void): Unsubscribe
}
