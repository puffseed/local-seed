import type { ChatRequestMessage, StreamHandle } from '@local-seed/types'
import type { Transport } from '../transport/interface'
import { runtimeStore } from '../store/runtime-store'
import { trimContext } from './context-trimmer'
import { StreamPipe } from './stream-pipe'

export class ChatEngine {
  private abortHandle: StreamHandle | null = null

  constructor(private readonly transport: Transport) {}

  async refreshSessions(): Promise<void> {
    const sessions = await this.transport.invoke('session_list')
    runtimeStore.getState().setSessions(sessions)
  }

  async openSession(sessionId: string): Promise<void> {
    runtimeStore.getState().setActiveSessionId(sessionId)
    const { items } = await this.transport.invoke('message_list', { sessionId, limit: 50 })
    runtimeStore.getState().setMessages(items)
    runtimeStore.getState().resetStream()
  }

  async createSession(title = '新会话'): Promise<string> {
    const session = await this.transport.invoke('session_upsert', { title })
    await this.refreshSessions()
    await this.openSession(session.id)
    return session.id
  }

  async streamChat(sessionId: string, userText: string): Promise<void> {
    const store = runtimeStore.getState()
    const session = store.sessions.find((s) => s.id === sessionId)
    if (!session) throw new Error('会话不存在')
    store.setError(null)
    store.resetStream()
    store.setStreaming(true)

    const history: ChatRequestMessage[] = store.messages
      .filter((m) => m.status === 'ok')
      .map((m) => ({ role: m.role, content: m.content }))
    const built: ChatRequestMessage[] = [
      ...(session.systemPrompt ? [{ role: 'system' as const, content: session.systemPrompt }] : []),
      ...history,
      { role: 'user', content: userText },
    ]
    const messages = trimContext(built, {
      contextWindow: 8192,
      maxOutput: 1024,
      systemTokens: session.systemPrompt ? Math.ceil(session.systemPrompt.length / 2) : 0,
    })

    const pipe = new StreamPipe((text) => runtimeStore.getState().appendStreaming(text))

    this.abortHandle = await this.transport.streamChat(
      {
        sessionId,
        providerId: session.providerId ?? 'dev-mock',
        model: session.modelId ?? 'mock-chat',
        messages,
        opts: session.params,
      },
      {
        onDelta: (t) => pipe.push(t),
        onDone: async () => {
          pipe.flush()
          runtimeStore.getState().setStreaming(false)
          const { items } = await this.transport.invoke('message_list', { sessionId, limit: 50 })
          runtimeStore.getState().setMessages(items)
          runtimeStore.getState().resetStream()
          await this.refreshSessions()
        },
        onError: (e) => {
          pipe.flush()
          runtimeStore.getState().setStreaming(false)
          runtimeStore.getState().setError(`${e.code} ${e.message}`)
        },
      },
    )
  }

  async abort(): Promise<void> {
    await this.abortHandle?.abort()
    this.abortHandle = null
    runtimeStore.getState().setStreaming(false)
  }
}
