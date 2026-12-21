import { ref } from 'vue'
import { AI_ACTIVE_CHANGED_EVENT } from '@/config/pendingSignals'
import { STORAGE_PREFIX } from '@/config/app'

export interface AiConfig {
  vendorId: string
  baseUrl: string
  model: string
  apiKey: string
}

export interface AiKeyItem extends AiConfig {
  id: string
}

function notifyAiActiveChanged(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(AI_ACTIVE_CHANGED_EVENT))
}

const LEGACY_KEY = `${STORAGE_PREFIX}ai-config:v1`
const LIST_KEY = `${STORAGE_PREFIX}ai-configs:v1`
const ACTIVE_KEY = `${STORAGE_PREFIX}ai-config-active:v1`

const config = ref<AiConfig | null>(null)
const items = ref<AiKeyItem[]>([])
const activeId = ref('')
let loaded = false
let idSeq = 0

function normalizeItem(raw: unknown): AiKeyItem | null {
  const value = raw as Partial<AiKeyItem> | null
  if (!value?.apiKey) return null
  return {
    id: typeof value.id === 'string' && value.id ? value.id : `key-${Date.now()}-${++idSeq}`,
    vendorId: value.vendorId || 'custom',
    baseUrl: value.baseUrl || '',
    model: value.model || '',
    apiKey: value.apiKey,
  }
}

function loadKeyList(): AiKeyItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(LIST_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeItem).filter((item): item is AiKeyItem => item !== null)
      }
    }
    const legacy = window.localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      const item = normalizeItem(JSON.parse(legacy) as unknown)
      return item ? [{ ...item, id: 'legacy' }] : []
    }
  } catch {}
  return []
}

function activeItem(): AiKeyItem | null {
  return items.value.find((item) => item.id === activeId.value) ?? null
}

function syncConfig(): void {
  const item = activeItem()
  config.value = item
    ? { vendorId: item.vendorId, baseUrl: item.baseUrl, model: item.model, apiKey: item.apiKey }
    : null
}

function persist(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LIST_KEY, JSON.stringify(items.value))
    if (activeId.value) window.localStorage.setItem(ACTIVE_KEY, activeId.value)
    else window.localStorage.removeItem(ACTIVE_KEY)
    if (config.value) window.localStorage.setItem(LEGACY_KEY, JSON.stringify(config.value))
    else window.localStorage.removeItem(LEGACY_KEY)
  } catch {
    throw new Error('本机存储不可用，无法保存密钥（隐私模式或存储配额已满）')
  }
}

function ensureLoaded(): void {
  if (loaded) return
  items.value = loadKeyList()
  const savedActive = typeof window === 'undefined' ? '' : window.localStorage.getItem(ACTIVE_KEY) || ''
  activeId.value = items.value.some((item) => item.id === savedActive) ? savedActive : (items.value[0]?.id || '')
  syncConfig()
  loaded = true
}

export function useLocalApiKey() {
  ensureLoaded()

  function save(next: AiConfig): void {
    const existing = activeItem()
    if (existing) Object.assign(existing, next)
    else {
      const item: AiKeyItem = { ...next, id: `key-${Date.now()}-${++idSeq}` }
      items.value.push(item)
      activeId.value = item.id
    }
    syncConfig()
    persist()
    notifyAiActiveChanged()
  }

  function add(next: AiConfig): AiKeyItem {
    const item: AiConfig & { id: string } = { ...next, id: `key-${Date.now()}-${++idSeq}` }
    items.value.push(item)
    activeId.value = item.id
    syncConfig()
    persist()
    notifyAiActiveChanged()
    return item
  }

  function update(id: string, next: AiConfig): void {
    const item = items.value.find((entry) => entry.id === id)
    if (!item) return
    Object.assign(item, next)
    syncConfig()
    persist()
    notifyAiActiveChanged()
  }

  function select(id: string): void {
    if (!items.value.some((item) => item.id === id)) return
    activeId.value = id
    syncConfig()
    persist()
    notifyAiActiveChanged()
  }

  function remove(id: string): void {
    items.value = items.value.filter((item) => item.id !== id)
    if (activeId.value === id) activeId.value = items.value[0]?.id || ''
    syncConfig()
    persist()
    notifyAiActiveChanged()
  }

  function clearAll(): void {
    items.value = []
    activeId.value = ''
    syncConfig()
    persist()
    notifyAiActiveChanged()
  }

  function maskedKey(key: string): string {
    if (!key) return ''
    if (key.length <= 8) return `${key.slice(0, 2)}****`
    return `${key.slice(0, 4)}****${key.slice(-4)}`
  }

  return { config, items, activeId, save, add, update, select, remove, clearAll, maskedKey }
}

export function getAiConfigSnapshot(): AiConfig | null {
  ensureLoaded()
  return config.value ? { ...config.value } : null
}
