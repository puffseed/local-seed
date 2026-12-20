/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>
  export default component
}

declare module '*.svg'
declare module '*.ico'

interface ModelDirectoryResult { canceled: boolean; path: string }
interface ModelFileState { exists: boolean; size: number }
interface ModelDownloadProgress { requestId: string; percent: number; received: number; total: number }
interface LocalCompletionPayload {
  requestId: string
  modelPath: string
  system: string
  user: string
  extraSystem?: string
  maxTokens?: number
}
interface LocalCompletionResult { ok: boolean; text?: string; aborted?: boolean; error?: string }
interface LocalModelToken { requestId: string; text: string }
interface LocalModelStatus { requestId: string; status: 'loading' | 'ready' }
interface AppMetricsSnapshot {
  system: { totalBytes: number; freeBytes: number; usedBytes: number }
  app: {
    workingSetBytes: number
    cpuPercent: number
    processes: Array<{ label: string; count: number; memoryBytes: number; cpuPercent: number | null }>
  }
}

interface DesktopWindowBridge {
  isDesktop: true
  minimize(): Promise<void>
  toggleMaximize(): Promise<void>
  close(): Promise<void>
  isMaximized(): Promise<boolean>
  getAppMetrics(): Promise<AppMetricsSnapshot>
  getAppIcon(): Promise<string>
  getSystemInfo(): Promise<{ platform: string; arch: string; release: string; totalMemoryGB: number; cpuCount: number }>
  pickModelDirectory(): Promise<ModelDirectoryResult>
  checkModelFile(filePath: string): Promise<ModelFileState>
  downloadModel(payload: { requestId: string; url: string; directory: string; fileName: string }): Promise<{ ok: boolean; path?: string; size?: number; error?: string }>
  onModelDownloadProgress?(handler: (payload: ModelDownloadProgress) => void): () => void
  streamLocalCompletion?(payload: LocalCompletionPayload): Promise<LocalCompletionResult>
  stopLocalCompletion?(requestId: string): Promise<boolean>
  onLocalModelToken?(handler: (payload: LocalModelToken) => void): () => void
  onLocalModelStatus?(handler: (payload: LocalModelStatus) => void): () => void
}

interface Window { desktop?: DesktopWindowBridge }
