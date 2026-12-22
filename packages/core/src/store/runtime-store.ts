import { createStore } from 'zustand/vanilla'
import type { Capabilities, ChatMessage, ChatSession, ProviderView, RuntimeKind } from '@local-seed/types'

export interface RuntimeState {
  runtime: RuntimeKind
  capabilities: Capabilities | null
  providers: ProviderView[]
  sessions: ChatSession[]
  activeSessionId: string | null
  messages: ChatMessage[]
  streamingText: string
  streaming: boolean
  error: string | null
  setRuntime: (runtime: RuntimeKind) => void
  setCapabilities: (capabilities: Capabilities) => void
  setProviders: (providers: ProviderView[]) => void
  setSessions: (sessions: ChatSession[]) => void
  setActiveSessionId: (id: string | null) => void
  setMessages: (messages: ChatMessage[]) => void
  appendStreaming: (text: string) => void
  setStreaming: (streaming: boolean) => void
  setError: (error: string | null) => void
  resetStream: () => void
}

export const runtimeStore = createStore<RuntimeState>((set) => ({
  runtime: 'mock',
  capabilities: null,
  providers: [],
  sessions: [],
  activeSessionId: null,
  messages: [],
  streamingText: '',
  streaming: false,
  error: null,
  setRuntime: (runtime) => set({ runtime }),
  setCapabilities: (capabilities) => set({ capabilities }),
  setProviders: (providers) => set({ providers }),
  setSessions: (sessions) => set({ sessions }),
  setActiveSessionId: (activeSessionId) => set({ activeSessionId }),
  setMessages: (messages) => set({ messages }),
  appendStreaming: (text) => set((s) => ({ streamingText: s.streamingText + text })),
  setStreaming: (streaming) => set({ streaming }),
  setError: (error) => set({ error }),
  resetStream: () => set({ streamingText: '', streaming: false }),
}))
