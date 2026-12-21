import { beforeEach, describe, expect, it } from 'vitest'
import { useQaSessions } from '@/composables/useQaSessions'

const STORAGE_KEY = 'puffseed.localseed:qa-sessions:v1'

describe('问答会话历史', () => {
  beforeEach(() => localStorage.clear())

  it('创建会话并持久化，按场景隔离', () => {
    const store = useQaSessions()
    const daily = store.create('daily')
    const professional = store.create('professional')
    expect(store.listByScenario('daily').map((s) => s.id)).toEqual([daily.id])
    expect(store.listByScenario('professional').map((s) => s.id)).toEqual([professional.id])
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).toHaveLength(2)
  })

  it('追加消息后以首条问题为标题，流式更新末条助手消息', () => {
    const store = useQaSessions()
    const session = store.create('daily')
    store.appendMessage(session.id, { role: 'user', content: '什么是本机离线 AI？' })
    store.appendMessage(session.id, { role: 'assistant', content: '' })
    expect(store.get(session.id)?.title).toBe('什么是本机离线 AI？')
    store.updateLastAssistant(session.id, '本机离线 AI')
    expect(store.get(session.id)?.messages[1].content).toBe('本机离线 AI')
  })

  it('删除会话后不再出现在列表', () => {
    const store = useQaSessions()
    const session = store.create('daily')
    store.remove(session.id)
    expect(store.get(session.id)).toBeUndefined()
    expect(store.list.value.some((s) => s.id === session.id)).toBe(false)
  })
})
