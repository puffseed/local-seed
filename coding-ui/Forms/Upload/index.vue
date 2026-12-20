<!--
  业务说明：coding-ui · 全局【文件上传】组件（整合原 ImageUpload）
  - type：
    · image — 图片上传
    · file  — 通用上传（涂鸦文件袋，支持音视频 / 字体 / 图片 / 文档等）
  - 图片上传 variant：
    · dropzone — 拖拽区（如图）+ 下方图片回显列表
    · button   — 轻量按钮形态（预览框「未上传」+ 圆形上传按钮）
  - 轻量按钮 preview-shape：rounded 圆角（缺省）/ circle 圆形
  - 能力：点击 / 拖拽录入、类型与体积校验、回显与移除；上传动作由业务侧执行
  - 用法：v-model 绑定 File[]；校验失败经 @error 抛文案

  ========== 使用示例 ==========
  <SeedUpload type="image" v-model="images" multiple />
  <SeedUpload type="image" variant="button" v-model="icon" accept-label="上传图标" />
  <SeedUpload type="image" variant="button" preview-shape="circle" v-model="avatar" />
  <SeedUpload type="file" v-model="files" />
-->
<script lang="ts">
export type { UploadType, UploadVariant, UploadPreviewShape } from './types'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { UploadType, UploadVariant, UploadPreviewShape } from './types'
import ImageDrop from './ImageDrop.vue'
import ImageButton from './ImageButton.vue'
import FileBag from './FileBag.vue'

defineOptions({ name: 'SeedUpload' })


const model = defineModel<File[]>({ default: () => [] })

const props = withDefaults(
  defineProps<{
    /** 大类：image 图片上传 / file 通用上传（缺省） */
    type?: UploadType
    /** 图片形态：dropzone 拖拽（缺省）/ button 轻量按钮 */
    variant?: UploadVariant
    /** 允许的文件类型（image 缺省 image/*；file 忽略，走内置常用格式） */
    accept?: string
    /** 是否多选（button 形态强制单选） */
    multiple?: boolean
    /** 一次最多文件数（含已选累计；button 固定为 1） */
    maxCount?: number
    /** 单文件大小上限（MB；image 缺省 2，file 缺省 500；0 不限制） */
    maxSizeMB?: number
    /** 禁用 */
    disabled?: boolean
    /** 拖拽区主文案（仅 image · dropzone） */
    title?: string
    /** 拖拽区辅助文案（仅 image · dropzone） */
    hint?: string
    /** 轻量按钮悬停文案 / 通用袋按钮文案 */
    acceptLabel?: string
    /** 通用上传按钮文案（type=file；缺省同 acceptLabel 或「选择文件」） */
    buttonText?: string
    /** 无障碍标签 */
    ariaLabel?: string
    /** 轻量按钮：无图占位文案 */
    placeholder?: string
    /** 轻量按钮：预览框边长（CSS 值） */
    previewSize?: string
    /** 轻量按钮：预览框形状 rounded 圆角（缺省）/ circle 圆形 */
    previewShape?: UploadPreviewShape
  }>(),
  {
    type: 'file',
    variant: 'dropzone',
    accept: '',
    multiple: false,
    maxCount: 10,
    maxSizeMB: undefined,
    disabled: false,
    title: '把图片拖到这里，或点击选择文件',
    hint: '支持 JPG、PNG、GIF、BMP、WebP，可一次选择多张',
    acceptLabel: '上传图片',
    buttonText: '选择文件',
    ariaLabel: '',
    placeholder: '未上传',
    previewSize: '',
    previewShape: 'rounded',
  },
)

const emit = defineEmits<{
  /** 校验失败（文案） */
  error: [string]
}>()

/** 是否图片上传 */
const isImage = computed(() => props.type === 'image')
/** 是否轻量按钮形态 */
const isButton = computed(() => isImage.value && props.variant === 'button')
/** 是否拖拽形态 */
const isDropzone = computed(() => isImage.value && props.variant === 'dropzone')

/** 体积上限（MB） */
const sizeLimitMB = computed(() => {
  if (props.maxSizeMB !== undefined) return props.maxSizeMB
  return isImage.value ? 2 : 500
})

/** 实际多选 */
const allowMultiple = computed(() => {
  if (isButton.value) return false
  return props.multiple || (!isImage.value && props.maxCount > 1)
})

/** 数量上限 */
const countLimit = computed(() => {
  if (isButton.value) return 1
  return Math.max(1, props.maxCount)
})

/* ===== 通用上传：支持类型 ===== */
const FILE_TYPES: Record<string, readonly string[]> = {
  音频: ['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'wma'],
  字体: ['ttf', 'otf', 'woff', 'woff2', 'eot'],
  图片: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'],
  文档: ['doc', 'docx', 'pdf', 'ppt', 'pptx', 'xls', 'xlsx', 'md', 'markdown', 'html', 'htm', 'txt', 'csv', 'rtf'],
  视频: ['mp4', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'webm', 'm4v'],
  压缩包: ['zip'],
}
const ALLOWED_EXTS = new Set(Object.values(FILE_TYPES).flat())
const FILE_ACCEPT = [...ALLOWED_EXTS].map((ext) => `.${ext}`).join(',')
const IMAGE_EXTS = new Set(FILE_TYPES.图片)

/** accept 属性 */
const acceptAttr = computed(() => {
  if (!isImage.value) return FILE_ACCEPT
  return props.accept || 'image/*'
})

/** 无障碍标签 */
const resolvedAria = computed(
  () => props.ariaLabel || (isImage.value ? '上传图片' : '选择或拖入文件'),
)

/** 轻量按钮预览框尺寸 */
const previewBoxStyle = computed(() =>
  props.previewSize ? { width: props.previewSize, height: props.previewSize } : undefined,
)

function extOf(name: string): string {
  return (name.split('.').pop() || '').toLowerCase()
}

function isImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return IMAGE_EXTS.has(extOf(file.name))
}

/** 合并校验后的文件进 v-model */
function addFiles(list: FileList | File[] | null) {
  if (!list || props.disabled) return
  const incoming = Array.from(list)
  const errors: string[] = []
  const accepted: File[] = []
  const limitBytes = sizeLimitMB.value > 0 ? sizeLimitMB.value * 1024 * 1024 : 0

  for (const file of incoming) {
    if (isImage.value) {
      if (!isImageFile(file)) {
        errors.push(`「${file.name}」不是图片`)
        continue
      }
    } else {
      const ext = extOf(file.name)
      if (!ALLOWED_EXTS.has(ext)) {
        errors.push(`「${file.name}」类型不支持`)
        continue
      }
    }
    if (limitBytes > 0 && file.size > limitBytes) {
      errors.push(`「${file.name}」超过 ${sizeLimitMB.value}MB`)
      continue
    }
    accepted.push(file)
  }

  /* 轻量按钮：单文件替换 */
  if (isButton.value) {
    const next = accepted[0]
    if (next) model.value = [next]
    if (errors.length) emit('error', errors.join('；'))
    return
  }

  const merged = [...model.value]
  const duplicated: string[] = []
  for (const file of accepted) {
    if (merged.length >= countLimit.value) {
      errors.push(`一次最多上传 ${countLimit.value} 个文件`)
      break
    }
    if (merged.some((m) => m.name === file.name && m.size === file.size)) {
      duplicated.push(file.name)
      continue
    }
    merged.push(file)
  }
  model.value = merged
  if (duplicated.length) errors.push(`${duplicated.length} 个文件已在列表中，已跳过`)
  if (errors.length) emit('error', errors.join('；'))
}

function removeAt(index: number) {
  if (props.disabled) return
  model.value = model.value.filter((_, i) => i !== index)
}

function clearButtonPreview() {
  if (props.disabled) return
  model.value = []
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function kindLabel(name: string): string {
  const ext = extOf(name)
  for (const [kind, exts] of Object.entries(FILE_TYPES)) {
    if ((exts as readonly string[]).includes(ext)) return kind
  }
  return '文件'
}
</script>

<template>
  <ImageDrop
    v-if="isDropzone"
    :files="model"
    :disabled="disabled"
    :title="title"
    :hint="hint"
    :resolved-aria="resolvedAria"
    :accept-attr="acceptAttr"
    :allow-multiple="allowMultiple"
    @add-files="addFiles"
    @remove="removeAt"
  />
  <ImageButton
    v-else-if="isButton"
    :files="model"
    :disabled="disabled"
    :placeholder="placeholder"
    :accept-label="acceptLabel"
    :preview-box-style="previewBoxStyle"
    :preview-shape="previewShape"
    :resolved-aria="resolvedAria"
    :accept-attr="acceptAttr"
    @add-files="addFiles"
    @clear="clearButtonPreview"
  />
  <FileBag
    v-else
    :files="model"
    :disabled="disabled"
    :resolved-aria="resolvedAria"
    :accept-attr="acceptAttr"
    :button-text="buttonText"
    :kind-label="kindLabel"
    :format-size="formatSize"
    @add-files="addFiles"
    @remove="removeAt"
  />
</template>