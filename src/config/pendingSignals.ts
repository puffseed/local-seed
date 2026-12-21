/** 全局事件与一次性信号键（跨模块通信唯一事实源） */
export const AI_ACTIVE_CHANGED_EVENT = 'puffseed.localseed:ai-active-changed'
export const SCENARIO_CHANGED_EVENT = 'puffseed.localseed:scenario-changed'

/** 读取并移除 sessionStorage 一次性信号 */
export function takeSession<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    sessionStorage.removeItem(key)
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
