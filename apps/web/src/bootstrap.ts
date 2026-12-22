import type { Plugin } from 'vue'
import { HttpSseTransport, MockTransport } from '@local-seed/core'
import { createSeedApp } from '@local-seed/sdk'

export async function bootstrap(codingUI: Plugin) {
  const gateway = import.meta.env.VITE_GATEWAY_URL as string | undefined
  const useGateway = Boolean(gateway) && import.meta.env.VITE_USE_MOCK !== '1'
  const transport = useGateway ? new HttpSseTransport({ baseUrl: gateway! }) : createWebMockTransport()
  await createSeedApp({
    transport,
    appName: 'LocalSeed Web',
    mount: '#app',
    plugins: [[codingUI, { appearanceStorageKey: 'senro:local-seed:appearance-mode' }]],
  })
}

function createWebMockTransport(): MockTransport {
  const transport = new MockTransport()
  transport.capabilities = {
    localInference: false,
    localFs: false,
    keyVault: 'gateway',
    tray: false,
    globalShortcut: false,
    autoUpdate: false,
    offlineMode: false,
  }
  return transport
}
