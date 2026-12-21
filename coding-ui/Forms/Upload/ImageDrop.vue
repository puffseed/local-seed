<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{
  files: File[]
  disabled?: boolean
  title?: string
  hint?: string
  resolvedAria: string
  acceptAttr: string
  allowMultiple: boolean
}>()

const emit = defineEmits<{
  'add-files': [FileList | File[] | null]
  remove: [number]
}>()

const dragOver = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

/** 拖拽区图片回显 URL 表（按文件指纹） */
const echoUrls = ref<Record<string, string>>({})

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function openPicker() {
  if (props.disabled) return
  fileInput.value?.click()
}

function onInputChange(event: Event) {
  const input = event.target as HTMLInputElement
  emit('add-files', input.files)
  input.value = ''
}

function onDragOver(event: DragEvent) {
  if (props.disabled) return
  event.preventDefault()
  dragOver.value = true
}

function onDragLeave() {
  dragOver.value = false
}

function onDrop(event: DragEvent) {
  dragOver.value = false
  if (props.disabled) return
  event.preventDefault()
  emit('add-files', event.dataTransfer?.files ?? null)
}

watch(
  () => props.files,
  (files) => {
    const next: Record<string, string> = {}
    const keep = new Set<string>()
    for (const file of files) {
      const key = fileKey(file)
      keep.add(key)
      next[key] = echoUrls.value[key] ?? URL.createObjectURL(file)
    }
    for (const [key, url] of Object.entries(echoUrls.value)) {
      if (!keep.has(key) && url.startsWith('blob:')) URL.revokeObjectURL(url)
    }
    echoUrls.value = next
  },
  { deep: true, immediate: true },
)

onBeforeUnmount(() => {
  for (const url of Object.values(echoUrls.value)) {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url)
  }
})
</script>

<template>
  <div
    class="senro-files-upload senro-files-upload--image-drop"
    :class="{ 'senro-files-upload--disabled': disabled }"
  >
    <div
      class="senro-image-drop"
      :class="{
        'senro-image-drop--dragging': dragOver,
        'senro-image-drop--disabled': disabled,
      }"
      role="button"
      tabindex="0"
      :aria-label="resolvedAria"
      @click="openPicker"
      @keydown.enter.prevent="openPicker"
      @keydown.space.prevent="openPicker"
      @dragover.prevent="onDragOver"
      @dragleave="onDragLeave"
      @drop.prevent="onDrop"
    >
      <span class="senro-image-drop__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
          <path
            d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M5 17v1.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V17"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      <span class="senro-image-drop__title">{{ title }}</span>
      <span v-if="hint" class="senro-image-drop__hint">{{ hint }}</span>
    </div>

    <ul v-if="files.length" class="senro-image-echo" aria-label="已选图片">
      <li
        v-for="(file, index) in files"
        :key="fileKey(file)"
        class="senro-image-echo__item"
      >
        <img
          class="senro-image-echo__thumb"
          :src="echoUrls[fileKey(file)]"
          :alt="file.name"
        />
        <span class="senro-image-echo__name" :title="file.name">{{ file.name }}</span>
        <button
          type="button"
          class="senro-image-echo__remove"
          aria-label="移除图片"
          :disabled="disabled"
          @click.stop="emit('remove', index)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m7 7 10 10M17 7 7 17" />
          </svg>
        </button>
      </li>
    </ul>

    <Teleport to="body">
      <input
        ref="fileInput"
        type="file"
        class="senro-files-upload__input"
        :accept="acceptAttr"
        :multiple="allowMultiple"
        :disabled="disabled"
        tabindex="-1"
        @change="onInputChange"
      >
    </Teleport>
  </div>
</template>

<style lang="scss" scoped src="./ImageDrop.scss"></style>
