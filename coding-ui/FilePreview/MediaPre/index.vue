<!--
  业务说明：coding-ui · 【音视频文件预览】组件
  - 用途：音频 / 视频内嵌预览（原生 media 元素，网页 · 平板 · 移动端）
  - 能力：按扩展名自动区分音频 / 视频；原生控件（含移动端手势与全屏）；失败缺省 + 新窗口打开兜底
  - 约定：不引入第三方播放器库；样式走站点 Token；SSR 场景建议外层 ClientOnly

  ========== 使用示例 ==========
  <SeedMediaPre src="https://example.com/a.mp3" title="背景音乐" />
  <SeedMediaPre src="https://example.com/b.mp4" kind="video" height="60dvh" @error="notify" />
-->
<script lang="ts">
export type { MediaKind } from './types'
</script>

<script setup lang="ts">
import type { MediaKind } from './types'
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'SeedMediaPre' })




const props = withDefaults(
  defineProps<{
    /** 文件地址（建议公网可访问 HTTPS） */
    src: string
    /** 预览形态；auto 按扩展名推断 */
    kind?: MediaKind
    /** 标题（音频卡片展示） */
    title?: string
    /** 预览区高度（CSS 值，仅视频生效；默认自适应三端视口） */
    height?: string
  }>(),
  {
    kind: 'auto',
    title: '',
    height: '',
  },
)

const emit = defineEmits<{
  /** 元素加载完成（canplay） */
  load: []
  /** 预览失败 / 无地址 */
  error: [message: string]
}>()

/** 常见音频扩展名 */
const AUDIO_EXTS = 'mp3|wav|flac|aac|m4a|ogg|wma'
/** 常见视频扩展名 */
const VIDEO_EXTS = 'mp4|mov|avi|mkv|wmv|flv|webm|m4v'

/** 从 URL 路径推断形态 */
function detectKind(url: string): 'audio' | 'video' | '' {
  try {
    const path = new URL(url, 'https://local.invalid').pathname.toLowerCase()
    if (new RegExp(`\\.(${AUDIO_EXTS})$`).test(path)) return 'audio'
    if (new RegExp(`\\.(${VIDEO_EXTS})$`).test(path)) return 'video'
  } catch {
    const lower = url.toLowerCase().split('?')[0]
    if (new RegExp(`\\.(${AUDIO_EXTS})$`).test(lower)) return 'audio'
    if (new RegExp(`\\.(${VIDEO_EXTS})$`).test(lower)) return 'video'
  }
  return ''
}

const resolvedKind = computed<'audio' | 'video' | ''>(() => {
  if (props.kind === 'audio' || props.kind === 'video') return props.kind
  return detectKind(props.src)
})

const isAudio = computed(() => resolvedKind.value === 'audio')

const hasSrc = computed(() => Boolean(props.src?.trim()))

/** 视频高度（默认自适应视口；音频卡片高度自适应内容） */
const videoHeight = computed(() => props.height || 'clamp(260px, 56dvh, 720px)')

const resolvedTitle = computed(() => props.title || '媒体预览')

const failed = ref(false)
const loaded = ref(false)

watch(
  () => props.src,
  (url) => {
    failed.value = false
    loaded.value = false
    if (!url?.trim()) emit('error', '未提供文件地址')
  },
  { immediate: true },
)

function handleCanPlay() {
  loaded.value = true
  failed.value = false
  emit('load')
}

function handleError() {
  loaded.value = false
  failed.value = true
  emit('error', '文件加载失败，请稍后重试')
}

/** 新窗口打开兜底（部分移动端浏览器内嵌播放受限） */
function openInNewTab() {
  if (hasSrc.value) window.open(props.src, '_blank', 'noopener')
}
</script>

<template>
  <div class="senro-media-preview">
    <!-- 视频：原生播放器（移动端触控 / 全屏手势原生支持） -->
    <video
      v-if="resolvedKind === 'video' && hasSrc"
      class="senro-media-preview__video"
      :src="src"
      :style="{ height: videoHeight }"
      controls
      playsinline
      preload="metadata"
      @canplay="handleCanPlay"
      @error="handleError"
    />

    <!-- 音频：标题卡片 + 原生播放器 -->
    <div v-else-if="isAudio && hasSrc" class="senro-media-preview__audio-card">
      <div class="senro-media-preview__audio-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </div>
      <p class="senro-media-preview__audio-title" :title="resolvedTitle">{{ resolvedTitle }}</p>
      <audio class="senro-media-preview__audio" :src="src" controls preload="metadata" @canplay="handleCanPlay" @error="handleError" />
    </div>

    <!-- 失败 / 无地址缺省 -->
    <div v-else-if="failed || !hasSrc" class="senro-media-preview__fallback" role="status">
      <SeedEmpty compact description="文件加载失败或地址无效" />
      <button v-if="hasSrc" type="button" class="senro-media-preview__retry" @click="openInNewTab">在新窗口打开</button>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
