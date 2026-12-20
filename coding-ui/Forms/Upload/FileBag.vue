<script setup lang="ts">
import { ref } from 'vue'
import Tag from '../../Datas/Tag/index.vue'
import Button from '../../Basics/Button/index.vue'

const props = defineProps<{
  files: File[]
  disabled?: boolean
  resolvedAria: string
  acceptAttr: string
  buttonText?: string
  kindLabel: (name: string) => string
  formatSize: (bytes: number) => string
}>()

const emit = defineEmits<{
  'add-files': [FileList | File[] | null]
  remove: [number]
}>()

const dragOver = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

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
</script>

<template>
  <div
    class="senro-files-upload senro-files-upload--file"
    :class="{ 'senro-files-upload--disabled': disabled }"
  >
    <svg style="position: absolute; width: 0; height: 0; overflow: hidden" aria-hidden="true">
      <defs>
        <filter id="doodle-jitter" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>

    <div class="doodle-upload-frame">
      <label
        class="doodle-upload-container"
        :class="{ 'doodle-upload-container--drag': dragOver }"
        tabindex="0"
        role="button"
        :aria-label="resolvedAria"
        @keydown.enter.prevent="openPicker"
        @keydown.space.prevent="openPicker"
        @dragover="onDragOver"
        @dragleave="onDragLeave"
        @drop="onDrop"
      >
        <input
          ref="fileInput"
          class="hidden-file-input"
          type="file"
          multiple
          :accept="acceptAttr"
          :disabled="disabled"
          @change="onInputChange"
        />

        <div class="doodle-folder">
          <div class="folder-back">
            <div class="folder-tab" />
          </div>
          <div class="doodle-papers">
            <div class="paper file-1">
              <div class="scribble-line" />
              <div class="scribble-line short" />
              <div class="scribble-line" />
            </div>
            <div class="paper file-2">
              <svg viewBox="0 0 24 24" class="doodle-image-icon">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
                <path d="M21 15l-5-5L5 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
              </svg>
            </div>
          </div>
          <div class="folder-front">
            <svg class="folder-smile" viewBox="0 0 24 24">
              <path d="M 7 14 Q 12 19 17 14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
            </svg>
          </div>
        </div>

        <div class="doodle-btn">
          <span class="btn-text">{{ buttonText }}</span>
        </div>

        <svg class="doodle-decor sparkle-1" viewBox="0 0 24 24">
          <path
            d="M12 0C12 6.6 17.4 12 24 12C17.4 12 12 17.4 12 24C12 17.4 6.6 12 0 12C6.6 12 12 6.6 12 0Z"
            fill="var(--btn-hover)"
            stroke="currentColor"
            stroke-width="1.5"
          />
        </svg>
        <svg class="doodle-decor star-1" viewBox="0 0 24 24">
          <path
            d="M12 2L15 9L22 10L17 15L18.5 22L12 18.5L5.5 22L7 15L2 10L9 9L12 2Z"
            fill="var(--accent-blue)"
            stroke="currentColor"
            stroke-width="1.5"
          />
        </svg>

        <span v-if="dragOver" class="doodle-drop-hint">松开即可添加</span>
      </label>
    </div>

    <ul v-if="files.length" class="files-echo">
      <li
        v-for="(file, index) in files"
        :key="`${file.name}-${file.size}-${index}`"
        class="files-echo__item"
      >
        <SeedTag class="files-echo__kind" type="primary" effect="dark" round>{{ kindLabel(file.name) }}</SeedTag>
        <span class="files-echo__name" :title="file.name">{{ file.name }}</span>
        <span class="files-echo__size">{{ formatSize(file.size) }}</span>
        <SeedButton
          type="danger"
          category="circle"
          size="small"
          variant="plain"
          class="files-echo__remove"
          aria-label="移除文件"
          :disabled="disabled"
          @click.stop="emit('remove', index)"
        >
          <template #icon>
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" />
            </svg>
          </template>
        </SeedButton>
      </li>
    </ul>
  </div>
</template>

<style lang="scss" scoped src="./FileBag.scss"></style>
