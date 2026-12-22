import { inject } from 'vue'
import { SEED_RUNTIME_KEY } from './runtime-context'
import { useRuntimeStore } from './useRuntimeStore'

export function useChat() {
  const runtime = inject(SEED_RUNTIME_KEY)
  if (!runtime) throw new Error('LocalSeed runtime 未注入')
  const engine = runtime.engine
  const store = useRuntimeStore()

  async function handleSend(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    let sessionId = store.value.activeSessionId
    if (!sessionId) sessionId = await engine.createSession(trimmed.slice(0, 24))
    await engine.streamChat(sessionId, trimmed)
  }

  async function handleAbort() {
    await engine.abort()
  }

  async function handleNewSession() {
    await engine.createSession()
  }

  async function handleOpenSession(id: string) {
    await engine.openSession(id)
  }

  return { store, handleSend, handleAbort, handleNewSession, handleOpenSession }
}
