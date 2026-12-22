import { describe, expect, it } from 'vitest'
import { parseSseBlock } from './sse'

describe('parseSseBlock', () => {
  it('parses content delta', () => {
    const chunk = parseSseBlock('data: {"choices":[{"delta":{"content":"你好"}}]}')
    expect(chunk?.content).toBe('你好')
  })

  it('detects done', () => {
    expect(parseSseBlock('data: [DONE]')?.done).toBe(true)
  })

  it('skips comments', () => {
    expect(parseSseBlock(': ping')).toBeNull()
  })
})
