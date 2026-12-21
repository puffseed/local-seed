import { describe, expect, it } from 'vitest'
import { SCENARIOS, getScenario, isScenarioId } from '@/config/scenarios'

describe('自然语言问答场景', () => {
  it('仅提供日常 / 专业两个场景', () => {
    expect(SCENARIOS.map((s) => s.id)).toEqual(['daily', 'professional'])
    expect(SCENARIOS.map((s) => s.label)).toEqual(['日常', '专业'])
  })

  it('每档场景都有独立系统提示与建议问题', () => {
    for (const scenario of SCENARIOS) {
      expect(scenario.systemPrompt.length).toBeGreaterThan(20)
      expect(scenario.suggestions.length).toBeGreaterThan(0)
    }
    expect(getScenario('daily').systemPrompt).not.toBe(getScenario('professional').systemPrompt)
  })

  it('未知 id 回落到日常场景，且不通过场景校验', () => {
    expect(getScenario('classic').id).toBe('daily')
    expect(isScenarioId('orator')).toBe(false)
    expect(isScenarioId('professional')).toBe(true)
  })
})
