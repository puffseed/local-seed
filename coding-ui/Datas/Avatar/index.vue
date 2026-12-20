<!--
  业务说明：coding-ui · 【Avatar 头像】
  - 能力：shape（circle/square）· size（default=--size-30 / large=--size-100）· 图标/图片/字符 · 图片失败 fallback · object-fit
  - 增删改（上传图片）：
    · 新增 / 更换：editable 时点击头像选图；本地预览写入 v-model，并派发 @change(File)
    · 删除：closable 且已有图时，悬停显示清除钮；清空 v-model 并派发 @close
  - 约定：src / v-model 有值优先图片；失败后回退到字符 / 默认图标插槽；体积默认 2MB

  ========== 使用示例 ==========
  <SeedAvatar src="/a.png" />
  <SeedAvatar size="large" shape="square">张</SeedAvatar>
  <SeedAvatar v-model="url" size="large" editable closable @change="onUpload" @close="onClear" />
-->
<script lang="ts">
export type { AvatarShape, AvatarSize } from './types'
</script>

<script setup lang="ts">
import type { AvatarShape, AvatarSize } from './types'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedAvatar' })


const model = defineModel<string>({ default: '' })

const props = withDefaults(
  defineProps<{
    /** 图片地址（无 v-model 时可用；与 v-model 同时存在时以 v-model 为准） */
    src?: string
    /** 形状 */
    shape?: AvatarShape
    /** 尺寸：default（--size-30）/ large（--size-100） */
    size?: AvatarSize
    /** 图片适应方式 */
    fit?: 'fill' | 'contain' | 'cover' | 'none' | 'scale-down'
    /** 图片 alt */
    alt?: string
    /** 可上传 / 更换 */
    editable?: boolean
    /** 可清除（删除图片） */
    closable?: boolean
    /** 禁用上传 / 清除 */
    disabled?: boolean
    /** 允许的文件类型 */
    accept?: string
    /** 单文件体积上限（MB，默认 2，0 不限制） */
    maxSize?: number
  }>(),
  {
    src: '',
    shape: 'circle',
    size: 'default',
    fit: 'cover',
    alt: '',
    editable: false,
    closable: false,
    disabled: false,
    accept: 'image/*',
    maxSize: 2,
  },
)

const emit = defineEmits<{
  /** 图片加载失败 */
  error: [event: Event]
  /** 选中并通过校验的图片文件 */
  change: [file: File]
  /** 文件体积超限 */
  exceed: [file: File]
  /** 清除图片 */
  close: []
}>()

const imgError = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
/** 本组件 createObjectURL 产生的预览，卸载 / 替换时 revoke */
const ownedObjectUrl = ref('')

const displaySrc = computed(() => model.value || props.src)

const showImage = computed(() => !!displaySrc.value && !imgError.value)

const canClear = computed(() => props.closable && !!displaySrc.value && !props.disabled)

watch(displaySrc, () => {
  imgError.value = false
})

onBeforeUnmount(() => {
  revokeOwnedUrl()
})

function revokeOwnedUrl() {
  if (!ownedObjectUrl.value) return
  URL.revokeObjectURL(ownedObjectUrl.value)
  ownedObjectUrl.value = ''
}

function onImgError(event: Event) {
  imgError.value = true
  emit('error', event)
}

/** 打开文件选择 */
function openPicker() {
  if (!props.editable || props.disabled) return
  fileInput.value?.click()
}

/** 文件选择变化 */
function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  if (props.maxSize > 0 && file.size > props.maxSize * 1024 * 1024) {
    emit('exceed', file)
    return
  }

  revokeOwnedUrl()
  const url = URL.createObjectURL(file)
  ownedObjectUrl.value = url
  model.value = url
  imgError.value = false
  emit('change', file)
}

/** 清除图片 */
function handleClose(event: MouseEvent) {
  event.stopPropagation()
  if (!canClear.value) return
  revokeOwnedUrl()
  model.value = ''
  imgError.value = false
  emit('close')
}
</script>

<template>
  <span
    class="senro-avatar"
    :class="[
      `senro-avatar--${shape}`,
      `senro-avatar--${size}`,
      {
        'senro-avatar--editable': editable && !disabled,
        'senro-avatar--closable': canClear,
        'senro-avatar--disabled': disabled,
      },
    ]"
    role="img"
    :aria-label="alt || (editable ? '头像' : undefined)"
  >
    <!-- 裁剪面：图片 / 字 / 图标 / 上传蒙层；外层 overflow 可见，避免清除钮被切 -->
    <span class="senro-avatar__face">
      <img
        v-if="showImage"
        class="senro-avatar__img"
        :src="displaySrc"
        :alt="alt"
        referrerpolicy="no-referrer"
        :style="{ objectFit: fit }"
        @error="onImgError"
      />
      <span v-else-if="$slots.default" class="senro-avatar__text">
        <slot />
      </span>
      <span v-else class="senro-avatar__icon" aria-hidden="true">
        <slot name="icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M20 21a8 8 0 0 0-16 0" />
            <circle cx="12" cy="8" r="4" />
          </svg>
        </slot>
      </span>

      <button
        v-if="editable && !disabled"
        type="button"
        class="senro-avatar__edit"
        :aria-label="showImage ? '更换头像' : '上传头像'"
        @click="openPicker"
      >
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" aria-hidden="true">
          <path
            d="M4 7h3l1.5-2h7L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <circle cx="12" cy="13" r="3.2" stroke="currentColor" stroke-width="1.8" />
        </svg>
      </button>
    </span>

    <button
      v-if="canClear"
      type="button"
      class="senro-avatar__close"
      aria-label="删除头像"
      @click="handleClose"
    >
      <svg viewBox="0 0 24 24" width="10" height="10" fill="none" aria-hidden="true">
        <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </button>

    <input
      v-if="editable"
      ref="fileInput"
      class="senro-avatar__input"
      type="file"
      :accept="accept"
      :disabled="disabled"
      tabindex="-1"
      aria-hidden="true"
      @change="onFileChange"
    />
  </span>
</template>

<style lang="scss" scoped src="./index.scss"></style>
