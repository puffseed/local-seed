import { computed, ref } from 'vue'
import {
  DEFAULT_OFFLINE_MODEL_ID,
  OFFLINE_MODELS,
  getOfflineModel,
  readOfflineModelPath,
  recommendOfflineModel,
  setActiveOfflineModel,
  writeOfflineModelPath,
  type OfflineModel,
} from '@/config/offlineModels'
import { AI_ACTIVE_CHANGED_EVENT } from '@/config/pendingSignals'

export interface OfflineSystemInfo {
  platform: string
  arch: string
  release: string
  totalMemoryGB: number
  cpuCount: number
}

export interface ModelFileState {
  exists: boolean
  size: number
}

export interface LocalModelEntry {
  id: string
  name: string
  size: string
  path: string
  exists: boolean
  bytes: number
}

let requestSeq = 0

export function useLocalOfflineModel() {
  const bridge = window.desktop
  const modelId = ref(DEFAULT_OFFLINE_MODEL_ID)
  const systemInfo = ref<OfflineSystemInfo | null>(null)
  const savedPath = ref('')
  const fileState = ref<ModelFileState>({ exists: false, size: 0 })
  const localModels = ref<LocalModelEntry[]>([])
  const progress = ref(0)
  const downloading = ref(false)
  const error = ref('')

  const model = computed(() => getOfflineModel(modelId.value))
  const recommended = computed(() =>
    systemInfo.value
      ? recommendOfflineModel(systemInfo.value.totalMemoryGB)
      : getOfflineModel(DEFAULT_OFFLINE_MODEL_ID),
  )

  async function checkCurrent() {
    savedPath.value = readOfflineModelPath(modelId.value)
    if (!bridge || !savedPath.value) {
      fileState.value = { exists: false, size: 0 }
      return
    }
    try {
      fileState.value = await bridge.checkModelFile(savedPath.value)
    } catch {
      fileState.value = { exists: false, size: 0 }
    }
  }

  async function refreshLocalModels() {
    localModels.value = await Promise.all(
      OFFLINE_MODELS.map(async (item) => {
        const filePath = readOfflineModelPath(item.id)
        let exists = false
        let bytes = 0
        if (bridge && filePath) {
          try {
            const state = await bridge.checkModelFile(filePath)
            exists = state.exists
            bytes = state.size || 0
          } catch {}
        }
        return { id: item.id, name: item.name, size: item.size, path: filePath, exists, bytes }
      }),
    )
  }

  async function refresh() {
    if (!bridge) return
    try {
      systemInfo.value = await bridge.getSystemInfo()
    } catch {
      systemInfo.value = null
    }
    await checkCurrent()
    await refreshLocalModels()
  }

  function selectModel(next: string) {
    modelId.value = next
    void checkCurrent()
  }

  /** 将当前选中模型设为生效模型；文件不存在时返回 false */
  async function activate(): Promise<boolean> {
    if (!bridge) return false
    const id = modelId.value
    const filePath = readOfflineModelPath(id)
    if (!filePath) return false
    try {
      const state = await bridge.checkModelFile(filePath)
      savedPath.value = filePath
      fileState.value = state
      if (!state.exists) return false
      setActiveOfflineModel(id)
      window.dispatchEvent(new CustomEvent(AI_ACTIVE_CHANGED_EVENT))
      return true
    } catch {
      return false
    }
  }

  async function download(current: OfflineModel = model.value) {
    if (!bridge || downloading.value) return
    error.value = ''
    const picked = await bridge.pickModelDirectory()
    if (picked.canceled || !picked.path) return

    downloading.value = true
    progress.value = 0
    const requestId = `offline-model-${Date.now()}-${++requestSeq}`
    const offProgress = bridge.onModelDownloadProgress?.((payload) => {
      if (payload.requestId === requestId) progress.value = payload.percent
    })
    try {
      const result = await bridge.downloadModel({
        requestId,
        url: current.url,
        directory: picked.path,
        fileName: current.file,
      })
      if (!result.ok || !result.path) {
        error.value = result.error || '模型下载完成但未返回存放路径'
        return
      }
      if (!writeOfflineModelPath(current.id, result.path)) {
        error.value = '无法保存模型路径，请检查浏览器存储权限'
        return
      }
      modelId.value = current.id
      savedPath.value = result.path
      fileState.value = await bridge.checkModelFile(result.path)
      await refreshLocalModels()
    } finally {
      offProgress?.()
      downloading.value = false
      progress.value = 0
    }
  }

  return {
    modelId,
    model,
    systemInfo,
    recommended,
    savedPath,
    fileState,
    localModels,
    progress,
    downloading,
    error,
    refresh,
    selectModel,
    activate,
    download,
  }
}
