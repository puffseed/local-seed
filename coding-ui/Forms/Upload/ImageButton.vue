<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { StyleValue } from 'vue'
import type { UploadPreviewShape } from './types'

const props = withDefaults(
  defineProps<{
    files: File[]
    disabled?: boolean
    placeholder?: string
    acceptLabel?: string
    previewBoxStyle?: StyleValue
    /** 预览框形状：rounded 圆角 / circle 圆形 */
    previewShape?: UploadPreviewShape
    resolvedAria: string
    acceptAttr: string
  }>(),
  {
    previewShape: 'rounded',
  },
)

const emit = defineEmits<{
  'add-files': [FileList | File[] | null]
  clear: []
}>()

const fileInput = ref<HTMLInputElement | null>(null)
const previewBroken = ref(false)

/** 轻量按钮当前预览 URL（blob） */
const buttonPreviewUrl = ref('')

const IMAGE_EXTS = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'svg',
  'bmp',
  'ico',
  'avif',
])

function extOf(name: string): string {
  return (name.split('.').pop() || '').toLowerCase()
}

function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return IMAGE_EXTS.has(extOf(file.name))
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

function onPreviewError() {
  previewBroken.value = true
}

watch(
  () => props.files,
  (files) => {
    previewBroken.value = false
    const prev = buttonPreviewUrl.value
    if (prev.startsWith('blob:')) URL.revokeObjectURL(prev)
    const first = files[0]
    buttonPreviewUrl.value = first && isImageFile(first) ? URL.createObjectURL(first) : ''
  },
  { deep: true, immediate: true },
)

const showButtonPreview = computed(
  () => Boolean(buttonPreviewUrl.value) && !previewBroken.value,
)

onBeforeUnmount(() => {
  if (buttonPreviewUrl.value.startsWith('blob:')) URL.revokeObjectURL(buttonPreviewUrl.value)
})
</script>

<template>
  <div
    class="senro-files-upload senro-files-upload--image-btn"
    :class="{ 'senro-files-upload--disabled': disabled }"
  >
    <span
      class="senro-image-btn__preview"
      :class="`senro-image-btn__preview--${previewShape}`"
      :style="previewBoxStyle"
    >
      <img
        v-if="showButtonPreview"
        :src="buttonPreviewUrl"
        alt=""
        @error="onPreviewError"
      />
      <span v-else class="senro-image-btn__placeholder">{{ placeholder }}</span>
      <button
        v-if="showButtonPreview"
        type="button"
        class="senro-image-btn__remove"
        aria-label="移除图片"
        :disabled="disabled"
        @click.stop="emit('clear')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="m7 7 10 10M17 7 7 17" />
        </svg>
      </button>
    </span>
    <button
      type="button"
      class="senro-image-btn__trigger"
      :disabled="disabled"
      :aria-label="resolvedAria"
      @click="openPicker"
    >
      <svg class="senro-image-btn__glyph" viewBox="0 0 384 512" width="14" height="14" aria-hidden="true">
        <path
          fill="currentColor"
          d="M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2V448c0 17.7 14.3 32 32 32s32-14.3 32-32V141.2L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z"
        />
      </svg>
      <span class="senro-image-btn__label"><slot>{{ acceptLabel }}</slot></span>
    </button>
    <Teleport to="body">
      <input
        ref="fileInput"
        type="file"
        class="senro-files-upload__input"
        :accept="acceptAttr"
        :disabled="disabled"
        tabindex="-1"
        @change="onInputChange"
      >
    </Teleport>
  </div>
</template>

<style lang="scss" scoped src="./ImageButton.scss"></style>
