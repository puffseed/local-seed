/** 自然语言问答会话历史（本机 localStorage 持久化，按场景隔离） */
import { computed, ref } from 'vue'
import { STORAGE_PREFIX } from '@/config/app'
import type { ScenarioId } from '@/config/scenarios'
import type { ChatMessage } from '@/api/aiClient'

const STORAGE_KEY = `${STORAGE_PREFIX}qa-sessions:v1`
const MAX_SESSIONS = 100

export interface QaSession {
  id: string
  scenario: ScenarioId
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

let seq = 0
function nextId(): string {
  return `qa-${Date.now()}-${++seq}`
}

function loadAll(): QaSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is QaSession => {
        const s = item as Partial<QaSession>
        return Boolean(s && typeof s.id === 'string' && Array.isArray(s.messages))
      })
      .map((s) => ({
        id: s.id,
        scenario: s.scenario === 'professional' ? 'professional' : 'daily',
        title: s.title || '新会话',
        messages: s.messages.filter(
          (m): m is ChatMessage =>
            Boolean(m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'),
        ),
        createdAt: Number(s.createdAt) || Date.now(),
        updatedAt: Number(s.updatedAt) || Date.now(),
      }))
  } catch {
    return []
  }
}

const sessions = ref<QaSession[]>(loadAll())

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.value.slice(0, MAX_SESSIONS)))
  } catch {}
}

function titleFrom(content: string): string {
  const text = content.trim().replace(/\s+/g, ' ')
  return text.length > 24 ? `${text.slice(0, 24)}…` : text || '新会话'
}

export function useQaSessions() {
  const list = computed(() => sessions.value.slice().sort((a, b) => b.updatedAt - a.updatedAt))

  function listByScenario(scenario: ScenarioId): QaSession[] {
    return list.value.filter((s) => s.scenario === scenario)
  }

  function get(id: string): QaSession | undefined {
    return sessions.value.find((s) => s.id === id)
  }

  function create(scenario: ScenarioId): QaSession {
    const now = Date.now()
    const session: QaSession = {
      id: nextId(),
      scenario,
      title: '新会话',
      messages: [],
      createdAt: now,
      updatedAt: now,
    }
    sessions.value.unshift(session)
    persist()
    return session
  }

  function ensure(scenario: ScenarioId, id: string): QaSession {
    return get(id) || create(scenario)
  }

  function appendMessage(id: string, message: ChatMessage): void {
    const session = get(id)
    if (!session) return
    session.messages.push(message)
    session.updatedAt = Date.now()
    if (session.title === '新会话' && message.role === 'user') {
      session.title = titleFrom(message.content)
    }
    persist()
  }

  /** 流式更新末条助手消息（不逐帧落盘，结束时由调用方 finalize） */
  function updateLastAssistant(id: string, content: string): void {
    const session = get(id)
    if (!session) return
    const last = session.messages[session.messages.length - 1]
    if (last?.role === 'assistant') last.content = content
  }

  function finalize(id: string): void {
    const session = get(id)
    if (!session) return
    session.updatedAt = Date.now()
    persist()
  }

  function rename(id: string, title: string): void {
    const session = get(id)
    if (!session) return
    session.title = title.trim() || session.title
    persist()
  }

  function remove(id: string): void {
    sessions.value = sessions.value.filter((s) => s.id !== id)
    persist()
  }

  function clearByScenario(scenario: ScenarioId): void {
    sessions.value = sessions.value.filter((s) => s.scenario !== scenario)
    persist()
  }

  return {
    sessions: list,
    list,
    listByScenario,
    get,
    create,
    ensure,
    appendMessage,
    updateLastAssistant,
    finalize,
    rename,
    remove,
    clearByScenario,
  }
}
