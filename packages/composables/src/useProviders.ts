import { inject } from 'vue'
import { SEED_RUNTIME_KEY } from './runtime-context'
import { useRuntimeStore } from './useRuntimeStore'
import type { ProviderInput } from '@local-seed/types'

export function useProviders() {
  const runtime = inject(SEED_RUNTIME_KEY)
  if (!runtime) throw new Error('LocalSeed runtime 未注入')
  const transport = runtime.transport
  const store = useRuntimeStore()

  async function refresh() {
    const providers = await transport.invoke('provider_list')
    store.value.setProviders(providers)
  }

  async function handleSave(input: ProviderInput) {
    const saved = await transport.invoke('provider_upsert', input)
    if (input.apiKey) {
      await transport.invoke('vault_key_set', { providerId: saved.id, key: input.apiKey })
    }
    await refresh()
  }

  async function handleProbe(id: string) {
    return transport.invoke('provider_probe', { id })
  }

  return { store, refresh, handleSave, handleProbe }
}
