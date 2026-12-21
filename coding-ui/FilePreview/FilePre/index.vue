<!--
  业务说明：coding-ui · 【文件预览】统一入口
  - 用途：按类型分发到 ImagePre / PdfPre / WordPre / MediaPre / FontPre / TextPre，覆盖网页 / 平板 / 移动端
  - 能力：type=auto 时按扩展名推断；显式 image / pdf / word / ppt / excel / audio / video / font / text；缺省态提示不支持的类型
  - 类型覆盖：图片 / PDF / Word / PPT / Excel（Office Online）/ 音频 / 视频 / 字体（FontFace）/ 文本与网页（fetch）
  - 约定：Word / PPT / Excel 经 Office Online 嵌入（需公网 HTTPS）；不引入第三方文档库；SSR 建议 ClientOnly

  ========== 使用示例 ==========
  <SeedFilePre src="https://example.com/a.pdf" />
  <SeedFilePre src="https://example.com/b.docx" type="word" title="简历模板" />
  <SeedFilePre src="https://example.com/c.mp4" height="60dvh" @error="notify" />
  <ClientOnly>
    <SeedFilePre :src="fileUrl" :type="fileType" height="70dvh" @error="notify" />
  </ClientOnly>
-->
<script lang="ts">
export type { FilePreType } from './types'
</script>

<script setup lang="ts">
import type { FilePreType } from './types'
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'SeedFilePre' })




const props = withDefaults(
  defineProps<{
    /** 文件地址 */
    src: string
    /** 预览类型；auto 按扩展名推断 */
    type?: FilePreType
    /**
     * 文件后缀（不含点；云存储 URL 常无后缀时用于 auto 推断）
     * 例：ttf / pdf / docx
     */
    ext?: string
    /** 标题（透传工具栏 / 卡片） */
    title?: string
    /** 预览区高度（CSS 值） */
    height?: string
    /** 是否展示工具栏（仅 pdf / office / media 分支支持） */
    showToolbar?: boolean
    /** 下载文件名 */
    downloadName?: string
  }>(),
  {
    type: 'auto',
    ext: '',
    title: '',
    height: '',
    showToolbar: true,
    downloadName: '',
  },
)

const emit = defineEmits<{
  load: []
  error: [message: string]
}>()

/** 扩展名分组（auto 推断用；与 Forms/Upload 的支持类型保持同源口径） */
const EXT_GROUPS: Record<string, string[]> = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'],
  audio: ['mp3', 'wav', 'flac', 'aac', 'm4a', 'ogg', 'wma'],
  video: ['mp4', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'webm', 'm4v'],
  font: ['ttf', 'otf', 'woff', 'woff2', 'eot', 'ttc', 'zip'],
  text: ['txt', 'csv', 'rtf'],
  markdown: ['md', 'markdown'],
  html: ['html', 'htm'],
  excel: ['xls', 'xlsx'],
}

/** 图片行内预览加载失败 */
const imageFailed = ref(false)

/** 图片新窗口查看原图 */
function openImageInNewTab() {
  if (props.src) window.open(props.src, '_blank', 'noopener')
}

watch(
  () => props.src,
  () => {
    imageFailed.value = false
  },
)

/** 从后缀推断类型（条目 ext 优先，适配无后缀云直链） */
function typeFromExt(raw: string): FilePreType | '' {
  const e = String(raw || '')
    .toLowerCase()
    .replace(/^\./, '')
  if (!e) return ''
  if (e === 'pdf') return 'pdf'
  if (e === 'ppt' || e === 'pptx' || e === 'pptm') return 'ppt'
  if (e === 'doc' || e === 'docx' || e === 'docm') return 'word'
  for (const [type, exts] of Object.entries(EXT_GROUPS)) {
    if (exts.includes(e)) return type as FilePreType
  }
  return ''
}

/** 从 URL 路径推断类型 */
function detectType(url: string): FilePreType {
  let path = ''
  try {
    path = new URL(url, 'https://local.invalid').pathname.toLowerCase()
  } catch {
    path = url.toLowerCase().split('?')[0]
  }
  if (path.endsWith('.pdf')) return 'pdf'
  if (/\.(pptx?|pptm)$/.test(path)) return 'ppt'
  if (/\.(docx?|docm)$/.test(path)) return 'word'
  for (const [type, exts] of Object.entries(EXT_GROUPS)) {
    if (exts.some((ext) => path.endsWith(`.${ext}`))) return type as FilePreType
  }
  return 'auto'
}

const resolvedType = computed<FilePreType | ''>(() => {
  if (props.type !== 'auto') return props.type
  // puffseed：业务传入的 ext 优先于 URL 后缀（云存储对象键常无扩展名）
  return typeFromExt(props.ext) || detectType(props.src)
})

/** Office 系（Word / PPT / Excel）统一走 WordPre 嵌入 */
const isOfficeDoc = computed(
  () => resolvedType.value === 'word' || resolvedType.value === 'ppt' || resolvedType.value === 'excel',
)

const resolvedTitle = computed(() => {
  if (props.title) return props.title
  const titles: Partial<Record<FilePreType, string>> = {
    image: '图片预览',
    pdf: 'PDF 预览',
    ppt: 'PPT 预览',
    word: 'Word 预览',
    excel: 'Excel 预览',
    audio: '音频预览',
    video: '视频预览',
    font: '字体预览',
    text: '文本预览',
    markdown: 'Markdown 预览',
    html: '网页预览',
  }
  return (resolvedType.value && titles[resolvedType.value]) || '文件预览'
})
</script>

<template>
  <!-- 图片：行内自适应预览（点击新窗口查看原图）；传入 height 时容器与图片充满该高度（object-fit contain） -->
  <div
    v-if="resolvedType === 'image'"
    class="senro-file-preview senro-file-preview--image"
    :class="{ 'senro-file-preview--image-fill': Boolean(height) }"
    :style="height ? { height } : undefined"
    role="status"
  >
    <img
      v-if="!imageFailed"
      class="senro-file-preview__img"
      :class="{ 'senro-file-preview__img--fill': Boolean(height) }"
      :src="src"
      :alt="resolvedTitle"
      :title="resolvedTitle"
      @load="emit('load')"
      @error="imageFailed = true; emit('error', '图片加载失败，请稍后重试')"
    >
    <div v-else class="senro-file-preview__fallback">
      <SeedEmpty compact description="图片加载失败，请稍后重试" />
      <button v-if="src" type="button" class="senro-file-preview__retry" @click="openImageInNewTab">在新窗口打开</button>
    </div>
  </div>

  <SeedPdfPre
    v-else-if="resolvedType === 'pdf'"
    :src="src"
    :title="resolvedTitle"
    :height="height || undefined"
    :show-toolbar="showToolbar"
    :download-name="downloadName || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <SeedWordPre
    v-else-if="isOfficeDoc"
    :src="src"
    :title="resolvedTitle"
    :height="height || undefined"
    :show-toolbar="showToolbar"
    :download-name="downloadName || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <SeedMediaPre
    v-else-if="resolvedType === 'audio' || resolvedType === 'video'"
    :src="src"
    :kind="resolvedType === 'audio' ? 'audio' : 'video'"
    :title="resolvedTitle"
    :height="height || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <SeedFontPre
    v-else-if="resolvedType === 'font'"
    :src="src"
    :ext="ext || undefined"
    :title="resolvedTitle"
    :height="height || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <SeedHtmlPre
    v-else-if="resolvedType === 'html'"
    :src="src"
    :title="resolvedTitle"
    :height="height || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <SeedMarkdownPre
    v-else-if="resolvedType === 'markdown'"
    :src="src"
    :title="resolvedTitle"
    :height="height || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <SeedTextPre
    v-else-if="resolvedType === 'text'"
    :src="src"
    :title="resolvedTitle"
    :height="height || undefined"
    @load="emit('load')"
    @error="emit('error', $event)"
  />
  <div v-else class="senro-file-preview senro-file-preview--unsupported" role="status">
    <SeedEmpty compact description="暂不支持该文件类型预览（支持图片 / PDF / Office / 音视频 / 字体 / 文本 / Markdown / 网页）" />
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
