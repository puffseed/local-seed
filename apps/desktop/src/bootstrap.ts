import type { Plugin } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { MockTransport, TauriTransport } from '@local-seed/core'
import { createSeedApp } from '@local-seed/sdk'

function inTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

export async function bootstrap(codingUI: Plugin) {
  const transport = inTauri()
    ? new TauriTransport(
        (cmd, args) => invoke(cmd, args),
        (event, handler) => listen(event, handler),
      )
    : new MockTransport()

  await createSeedApp({
    transport,
    appName: 'LocalSeed',
    mount: '#app',
    plugins: [[codingUI, { appearanceStorageKey: 'senro:local-seed:appearance-mode' }]],
  })
}
