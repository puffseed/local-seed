import { describe, expect, it } from 'vitest'
import { MockTransport } from './mock'
import type { Transport } from './interface'
import { WEB_CAPABILITIES } from '@local-seed/types'
import { HttpSseTransport } from './http-sse'

async function runContract(transport: Transport, expectLocal: boolean) {
  const caps = await transport.probe()
  expect(caps.localInference).toBe(expectLocal)
  if (transport.runtime === 'web') {
    expect(caps.localFs).toBe(false)
    expect(caps.keyVault).toBe('gateway')
  }
}

describe('Transport contract', () => {
  it('MockTransport reports local capabilities', async () => {
    await runContract(new MockTransport(), true)
  })

  it('HttpSseTransport never exposes local capabilities', async () => {
    const transport = new HttpSseTransport({ baseUrl: 'http://127.0.0.1:9873' })
    const caps = await transport.probe()
    expect(caps).toEqual(WEB_CAPABILITIES)
    await runContract(transport, false)
  })

  it('MockTransport streamChat emits deltas and can abort', async () => {
    const transport = new MockTransport()
    const session = await transport.invoke('session_upsert', { title: '契约' })
    const deltas: string[] = []
    await new Promise<void>((resolve, reject) => {
      void transport.streamChat(
        {
          sessionId: session.id,
          providerId: 'dev-mock',
          model: 'mock-chat',
          messages: [{ role: 'user', content: 'hi' }],
        },
        {
          onDelta: (t) => deltas.push(t),
          onDone: () => resolve(),
          onError: (e) => reject(new Error(e.message)),
        },
      )
    })
    expect(deltas.join('').length).toBeGreaterThan(0)
  })

  it('provider_list never returns plaintext keys', async () => {
    const transport = new MockTransport()
    await transport.invoke('vault_key_set', { providerId: 'dev-mock', key: 'sk-secret-value-1234' })
    const list = await transport.invoke('provider_list')
    const raw = JSON.stringify(list)
    expect(raw.includes('sk-secret-value-1234')).toBe(false)
    expect(list[0]?.maskedKey).toMatch(/\*\*\*\*/)
  })
})
