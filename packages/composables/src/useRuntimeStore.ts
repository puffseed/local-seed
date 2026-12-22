import { onBeforeUnmount, shallowRef } from 'vue'
import { runtimeStore, type RuntimeState } from '@local-seed/core'

export function useRuntimeStore() {
  const state = shallowRef(runtimeStore.getState())
  const unsub = runtimeStore.subscribe((next) => {
    state.value = next
  })
  onBeforeUnmount(unsub)
  return state as typeof state & { value: RuntimeState }
}
