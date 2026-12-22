export type RuntimeKind = 'tauri' | 'web' | 'mock'

export interface Capabilities {
  localInference: boolean
  localFs: boolean
  keyVault: 'os' | 'gateway' | 'none'
  tray: boolean
  globalShortcut: boolean
  autoUpdate: boolean
  offlineMode: boolean
}

export const WEB_CAPABILITIES: Capabilities = {
  localInference: false,
  localFs: false,
  keyVault: 'gateway',
  tray: false,
  globalShortcut: false,
  autoUpdate: false,
  offlineMode: false,
}

export const TAURI_CAPABILITIES: Capabilities = {
  localInference: true,
  localFs: true,
  keyVault: 'os',
  tray: true,
  globalShortcut: true,
  autoUpdate: true,
  offlineMode: true,
}

export const MOCK_CAPABILITIES: Capabilities = {
  ...TAURI_CAPABILITIES,
  keyVault: 'none',
}
