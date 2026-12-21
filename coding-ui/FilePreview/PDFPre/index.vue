<!--
  业务说明：coding-ui · 【PDF 文件预览】组件
  - 用途：网页 / 平板 / 移动端内嵌预览公网可访问的 PDF
  - 能力：iframe 原生预览、加载 / 失败缺省、工具栏（新窗口打开 / 下载）、响应式高度与触控工具栏
  - 约定：不引入第三方 PDF 库；部分移动端（如 iOS Safari）内嵌预览受限，工具栏可新窗口打开兜底
  - 约定：样式走站点 Token；SSR 场景建议外层 ClientOnly

  ========== 使用示例 ==========
  <SeedPdfPre src="https://example.com/a.pdf" title="产品说明书" />
  <SeedPdfPre :src="pdfUrl" height="70dvh" :show-toolbar="true" @error="notify" />
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'SeedPdfPre' })


const props = withDefaults(
  defineProps<{
    /** PDF 文件地址（建议公网可访问 HTTPS） */
    src: string
    /** 标题（工具栏展示） */
    title?: string
    /** 预览区高度（CSS 值；默认自适应三端视口） */
    height?: string
    /** 是否展示工具栏 */
    showToolbar?: boolean
    /** 下载文件名（缺省从 URL 推断） */
    downloadName?: string
  }>(),
  {
    title: 'PDF 预览',
    height: '',
    showToolbar: true,
    downloadName: '',
  },
)

const emit = defineEmits<{
  /** iframe 加载完成 */
  load: []
  /** 预览失败 / 无地址 */
  error: [message: string]
}>()

const loading = ref(false)
const failed = ref(false)

const hasSrc = computed(() => Boolean(props.src?.trim()))

const frameHeight = computed(
  () => props.height || 'clamp(360px, 70dvh, 800px)',
)

const fileName = computed(() => {
  if (props.downloadName) return props.downloadName
  try {
    const path = new URL(props.src, 'https://local.invalid').pathname
    const name = decodeURIComponent(path.split('/').pop() || '')
    return name || 'document.pdf'
  } catch {
    return 'document.pdf'
  }
})

watch(
  () => props.src,
  (url) => {
    failed.value = false
    loading.value = Boolean(url?.trim())
    if (!url?.trim()) emit('error', '未提供 PDF 地址')
  },
  { immediate: true },
)

function handleLoad() {
  loading.value = false
  failed.value = false
  emit('load')
}

function handleFrameError() {
  loading.value = false
  failed.value = true
  emit('error', 'PDF 预览加载失败')
}

function openInNewTab() {
  if (!hasSrc.value) return
  window.open(props.src, '_blank', 'noopener')
}

function handleDownload() {
  if (!hasSrc.value) return
  const anchor = document.createElement('a')
  anchor.href = props.src
  anchor.download = fileName.value
  anchor.target = '_blank'
  anchor.rel = 'noopener'
  anchor.click()
}
</script>

<template>
  <div class="senro-pdf-preview" role="region" :aria-label="title">
    <!-- 工具栏：标题 + 新窗口 / 下载（移动端纵向更紧凑） -->
    <div v-if="showToolbar" class="senro-pdf-preview__toolbar">
      <p class="senro-pdf-preview__title">{{ title }}</p>
      <div class="senro-pdf-preview__actions">
 <SeedButton type="secondary" size="small" variant="pearl" :disabled="!hasSrc" @click="openInNewTab">
          新窗口打开
        </SeedButton>
 <SeedButton type="primary" size="small" variant="pearl" :disabled="!hasSrc" @click="handleDownload">
          下载
        </SeedButton>
      </div>
    </div>

    <div class="senro-pdf-preview__body" :style="{ height: frameHeight }">
      <SeedEmpty v-if="!hasSrc" compact description="暂无 PDF 可预览" />
      <SeedEmpty v-else-if="failed" compact description="PDF 预览失败，请尝试新窗口打开或下载">
 <SeedButton type="primary" size="small" variant="pearl" @click="openInNewTab">新窗口打开</SeedButton>
      </SeedEmpty>
      <template v-else>
        <div v-if="loading" class="senro-pdf-preview__loading" aria-live="polite">加载中…</div>
        <iframe
          class="senro-pdf-preview__frame"
          :src="src"
          title="PDF 预览"
          loading="lazy"
          referrerpolicy="no-referrer"
          @load="handleLoad"
          @error="handleFrameError"
        />
      </template>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
