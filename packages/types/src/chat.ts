export type ChatRole = 'system' | 'user' | 'assistant' | 'tool'

export interface ChatMessage {
  id: string
  sessionId: string
  parentId?: string
  role: ChatRole
  content: string
  reasoning?: string
  status: 'ok' | 'streaming' | 'aborted' | 'error'
  createdAt: number
}

export interface ChatSession {
  id: string
  title: string
  providerId?: string
  modelId?: string
  systemPrompt?: string
  params: ChatParams
  parentId?: string
  pinned: boolean
  createdAt: number
  updatedAt: number
}

export interface ChatParams {
  temperature?: number
  maxTokens?: number
  topP?: number
}

export interface ChatRequestMessage {
  role: ChatRole
  content: string
}

export interface ChatRequest {
  sessionId: string
  providerId: string
  model: string
  messages: ChatRequestMessage[]
  opts?: ChatParams
}

export interface StreamHandle {
  streamId: string
  abort: () => Promise<void>
}

export interface StreamSink {
  onDelta: (text: string) => void
  onReasoning?: (text: string) => void
  onDone: (finishReason?: string) => void
  onError: (error: { code: string; message: string; retryable: boolean }) => void
}

export interface ChatStartReq {
  sessionId: string
  providerId: string
  model: string
  messages: ChatRequestMessage[]
  opts?: ChatParams
}

export interface ChatStartResp {
  streamId: string
}
