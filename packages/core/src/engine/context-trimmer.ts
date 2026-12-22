import type { ChatRequestMessage } from '@local-seed/types'

export interface TrimBudget {
  contextWindow: number
  maxOutput: number
  systemTokens: number
  safetyMargin?: number
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 2)
}

export function trimContext(messages: ChatRequestMessage[], budget: TrimBudget): ChatRequestMessage[] {
  const margin = budget.safetyMargin ?? 256
  const available = Math.max(256, budget.contextWindow - budget.maxOutput - budget.systemTokens - margin)
  const system = messages.filter((m) => m.role === 'system')
  const rest = messages.filter((m) => m.role !== 'system')
  const kept: ChatRequestMessage[] = []
  let used = 0
  for (let i = rest.length - 1; i >= 0; i -= 1) {
    const cost = estimateTokens(rest[i].content)
    if (used + cost > available) break
    kept.unshift(rest[i])
    used += cost
  }
  if (kept.length < rest.length) {
    kept.unshift({ role: 'system', content: '……（更早的对话已折叠）' })
  }
  return [...system, ...kept]
}
