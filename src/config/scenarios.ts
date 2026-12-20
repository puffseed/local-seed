/** 自然语言问答场景：提供「日常 / 专业」两档，供二次开发产品扩展 */
export type ScenarioId = 'daily' | 'professional'

export interface ScenarioConfig {
  id: ScenarioId
  label: string
  desc: string
  systemPrompt: string
  suggestions: string[]
}

export const SCENARIOS: readonly ScenarioConfig[] = [
  {
    id: 'daily',
    label: '日常',
    desc: '生活、学习、工作里的随手问答，轻松自然。',
    systemPrompt:
      '你是 LocalSeed 的日常问答助手。用自然、亲切、易懂的中文回答用户问题；'
      + '先给结论再补充说明，必要时用短列表；不确定时直说，不编造事实。',
    suggestions: ['帮我写一段周末聚会邀请', '解释一下什么是复利', '怎么安排一天的学习计划'],
  },
  {
    id: 'professional',
    label: '专业',
    desc: '面向技术、商业与研究的严谨问答，结构清晰。',
    systemPrompt:
      '你是 LocalSeed 的专业问答助手。回答准确、严谨、可复核；'
      + '给出清晰结构（背景 / 要点 / 结论 / 风险或建议），区分事实与推断；'
      + '引用数据须注明来源或假设，信息不足时明确列出待确认项，不臆测。',
    suggestions: ['对比 RAG 与微调的适用场景', '写一个 TypeScript 类型守卫', '梳理产品上线前的检查清单'],
  },
]

export function getScenario(id: string): ScenarioConfig {
  return SCENARIOS.find((item) => item.id === id) ?? SCENARIOS[0]
}

export function isScenarioId(value: string): value is ScenarioId {
  return SCENARIOS.some((item) => item.id === value)
}
