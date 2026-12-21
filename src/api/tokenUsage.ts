/** 词元用量统计（localStorage 按日聚合；底座通用层） */
import { STORAGE_PREFIX } from '@/config/app'

const STORAGE_KEY = `${STORAGE_PREFIX}token-usage:v1`
const MAX_DAYS = 30

export interface TokenUsageEntry {
  date: string
  input: number
  output: number
  calls: number
}

/** 近似估算 token 数：CJK 按 1 token / 字，其余按 4 字符 / token */
export function estimateTokens(text: string): number {
  if (!text) return 0
  let cjk = 0
  let other = 0
  for (const ch of text) {
    if (/[\u3400-\u4dbf\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) cjk += 1
    else other += 1
  }
  return cjk + Math.ceil(other / 4)
}

export function loadTokenUsage(): TokenUsageEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as TokenUsageEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function todayKey(): string {
  const d = new Date()
  const pad = (n: number) => `${n}`.padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function recordTokenUsage(inputTokens: number, outputTokens: number): void {
  try {
    const list = loadTokenUsage()
    const date = todayKey()
    const index = list.findIndex((e) => e.date === date)
    if (index >= 0) {
      list[index].input += inputTokens
      list[index].output += outputTokens
      list[index].calls += 1
    } else {
      list.push({ date, input: inputTokens, output: outputTokens, calls: 1 })
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-MAX_DAYS)))
  } catch {}
}

export function clearTokenUsage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {}
}
