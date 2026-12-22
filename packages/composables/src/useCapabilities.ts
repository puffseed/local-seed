import { computed } from 'vue'
import { useRuntimeStore } from './useRuntimeStore'

export function useCapabilities() {
  const store = useRuntimeStore()
  const capabilities = computed(() => store.value.capabilities)
  const showLocalInference = computed(() => Boolean(capabilities.value?.localInference))
  const showLocalFs = computed(() => Boolean(capabilities.value?.localFs))
  const showTray = computed(() => Boolean(capabilities.value?.tray))
  return { capabilities, showLocalInference, showLocalFs, showTray }
}
