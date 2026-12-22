import { describe, expect, it } from 'vitest'
import { trimContext } from './context-trimmer'

describe('trimContext', () => {
  it('keeps system and recent turns within budget', () => {
    const messages = [
      { role: 'system' as const, content: 'sys' },
      { role: 'user' as const, content: 'a'.repeat(800) },
      { role: 'assistant' as const, content: 'b'.repeat(800) },
      { role: 'user' as const, content: 'latest' },
    ]
    const out = trimContext(messages, { contextWindow: 512, maxOutput: 64, systemTokens: 4, safetyMargin: 16 })
    expect(out[0]?.role).toBe('system')
    expect(out.at(-1)?.content).toBe('latest')
    expect(out.some((m) => m.content.includes('折叠'))).toBe(true)
  })
})
