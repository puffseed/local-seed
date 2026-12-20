<script setup lang="ts">
import { ref, watch } from 'vue'
import SeedModelManager from '@/coding-ui/LargeModel/ModelManager/index.vue'
import LocalOfflineModelPanel from './LocalOfflineModelPanel.vue'

defineOptions({ name: 'ModelManagerDialog' })

const visible = defineModel<boolean>({ default: false })
const offlinePanelRef = ref<InstanceType<typeof LocalOfflineModelPanel> | null>(null)
const offlineDownloading = ref(false)

watch(visible, (open) => {
  if (open) offlinePanelRef.value?.refresh()
})
</script>

<template>
  <SeedModelManager
    v-model="visible"
    :offline-downloading="offlineDownloading"
  >
    <template #offline>
      <LocalOfflineModelPanel
        ref="offlinePanelRef"
        @downloading-change="offlineDownloading = $event"
      />
    </template>
  </SeedModelManager>
</template>
