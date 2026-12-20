<!--
  业务说明：coding-ui · 全局【查看图片】组件
  - 用途：灯箱式大图查看（必应壁纸、作品集图片等）
  - 能力：上下张切换、比例裁剪、旋转、缩放（按钮 + Ctrl+滚轮）、按当前裁剪结果导出下载
  - 图源：resolveUrl 自定义解析；fallbackUrl 图源回退（加载失败自动切换）
  - 约定：v-model:visible 控制显隐，v-model:index 控制当前图；样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedImagePre v-model:visible="open" v-model:index="idx" :images="images" />
-->
<script lang="ts">
export type { ViewerImage, ViewerRatio } from './types'
</script>

<script setup lang="ts">
import type { ViewerImage, ViewerRatio } from './types'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedImagePre' })







const props = withDefaults(
  defineProps<{
    /** 图片列表 */
    images: ViewerImage[]
    /** 裁剪比例组（缺省为 原始 / 1:1 / 3:2 / 4:3 / 9:16） */
    ratios?: ViewerRatio[]
    /** 自定义图片地址解析 */
    resolveUrl?: (image: ViewerImage, index: number) => string
    /** 图源回退（首次加载失败时切换） */
    fallbackUrl?: (image: ViewerImage, index: number) => string | undefined
    /** 下载文件名 */
    downloadName?: (image: ViewerImage, ratioKey: string) => string
    /** 是否支持缩放 */
    zoomable?: boolean
    /** 是否支持旋转 */
    rotatable?: boolean
    /** 是否展示下载按钮 */
    downloadable?: boolean
    /** 层级 */
    zIndex?: number
  }>(),
  {
    ratios: () => [
      { key: 'original', label: '原始', value: 0 },
      { key: '1:1', label: '1:1', value: 1 },
      { key: '3:2', label: '3:2', value: 3 / 2 },
      { key: '4:3', label: '4:3', value: 4 / 3 },
      { key: '9:16', label: '9:16', value: 9 / 16 },
    ],
    resolveUrl: undefined,
    fallbackUrl: undefined,
    downloadName: undefined,
    zoomable: true,
    rotatable: true,
    downloadable: true,
    zIndex: 100,
  },
)

const emit = defineEmits<{
  /** 显隐变化 */
  'update:visible': [value: boolean]
  /** 当前图下标变化（-1 表示关闭） */
  'update:index': [value: number]
  /** 下载完成 */
  download: [image: ViewerImage]
}>()

/** 是否显示 */
const visible = defineModel<boolean>('visible', { default: false })
/** 当前图下标 */
const index = defineModel<number>('index', { default: 0 })

/* ---------- 开合与导航 ---------- */

/** 是否处于打开态 */
const isOpen = computed(() => visible.value && props.images.length > 0)

/** 当前图片 */
const current = computed(() => props.images[index.value])

/** 关闭 */
function close() {
  visible.value = false
  emit('update:index', -1)
}

/** 切换上下张（循环） */
function go(delta: number) {
  if (!props.images.length) return
  index.value = (index.value + delta + props.images.length) % props.images.length
}

/** 打开期间锁定页面滚动；仅客户端注册键盘 / 缩放监听 */
watch(isOpen, (open) => {
  if (typeof document === 'undefined') return
  document.body.style.overflow = open ? 'hidden' : ''
})

onMounted(() => {
  onResize()
  window.addEventListener('resize', onResize)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('resize', onResize)
  document.removeEventListener('keydown', onKeydown)
})

function onKeydown(event: KeyboardEvent) {
  if (!isOpen.value) return
  if (event.key === 'Escape') close()
  else if (event.key === 'ArrowLeft') go(-1)
  else if (event.key === 'ArrowRight') go(1)
}

/* ---------- 裁剪 / 旋转尺寸计算 ---------- */

const ratioKey = ref('original')
const rotation = ref(0)

/** 图片原始尺寸（每张重置） */
const natural = ref({ w: 1920, h: 1080 })

/** 视口尺寸（resize 时更新） */
const viewport = ref({ w: 1280, h: 800 })
function onResize() {
  viewport.value = { w: window.innerWidth, h: window.innerHeight }
}

/** 裁剪盒尺寸：按比例在视口内最大化 */
const cropBox = computed(() => {
  const option = props.ratios.find((r) => r.key === ratioKey.value)
  const r = option && option.value > 0 ? option.value : natural.value.w / natural.value.h
  const maxW = viewport.value.w * 0.88
  const maxH = viewport.value.h * 0.72
  let w = maxW
  let h = w / r
  if (h > maxH) {
    h = maxH
    w = h * r
  }
  return { w: Math.round(w), h: Math.round(h), r }
})

/** 旋转后包围盒缩放，保证不出可视区（扣除顶栏与底部工具栏占位） */
const fitScale = computed(() => {
  const swapped = ((rotation.value % 180) + 180) % 180 !== 0
  const bW = swapped ? cropBox.value.h : cropBox.value.w
  const bH = swapped ? cropBox.value.w : cropBox.value.h
  const availW = viewport.value.w - 120
  const availH = viewport.value.h - 180
  return Math.min(1, availW / bW, availH / bH)
})

const stageStyle = computed(() => ({
  width: `${cropBox.value.w}px`,
  height: `${cropBox.value.h}px`,
  transform: `rotate(${rotation.value}deg) scale(${fitScale.value * zoom.value})`,
}))

const activeRatioLabel = computed(
  () => props.ratios.find((r) => r.key === ratioKey.value)?.label ?? '原始',
)

function setRatio(key: string) {
  ratioKey.value = key
}

function rotate(delta: number) {
  rotation.value = (rotation.value + delta + 360) % 360
}

/* ---------- 缩放（Ctrl+滚轮 / 工具栏 ± 按钮） ---------- */

const ZOOM_MIN = 0.25
const ZOOM_MAX = 4
const ZOOM_STEP = 0.25

/** 相对适配尺寸的缩放倍率（1 = 适配视口） */
const zoom = ref(1)

function clampZoom(value: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value * 100) / 100))
}

function zoomIn() {
  zoom.value = clampZoom(zoom.value + ZOOM_STEP)
}

function zoomOut() {
  zoom.value = clampZoom(zoom.value - ZOOM_STEP)
}

/** Ctrl+滚轮：向上放大 / 向下缩小（preventDefault 阻止浏览器整页缩放） */
function onZoomWheel(event: WheelEvent) {
  if (!props.zoomable || !event.ctrlKey) return
  event.preventDefault()
  if (event.deltaY < 0) zoomIn()
  else if (event.deltaY > 0) zoomOut()
}

/** 切换图片时重置视图状态 */
watch(index, () => {
  rotation.value = 0
  zoom.value = 1
  imgError.value = false
  useFallbackSource.value = false
  // 不重置比例：用户翻页对比时通常希望保持同一裁剪
})

/* ---------- 图片加载 ---------- */

const imgLoaded = ref(false)
const imgError = ref(false)
const imgRef = ref<HTMLImageElement | null>(null)

/** 是否已切换到回退图源 */
const useFallbackSource = ref(false)

/** 展示图源 */
const displayUrl = computed(() => {
  const item = current.value
  if (!item) return ''
  if (props.resolveUrl) return props.resolveUrl(item, index.value)
  return item.url
})

watch(displayUrl, () => {
  imgLoaded.value = false
  imgError.value = false
})

function onImgError() {
  const item = current.value
  if (!useFallbackSource.value && props.fallbackUrl && item) {
    const fallback = props.fallbackUrl(item, index.value)
    if (fallback) {
      useFallbackSource.value = true
      return
    }
  }
  imgError.value = true
  imgLoaded.value = true
}

function onImgLoad() {
  const el = imgRef.value
  if (el && el.naturalWidth) natural.value = { w: el.naturalWidth, h: el.naturalHeight }
  imgLoaded.value = true
  preloadNeighbors()
}

/** 预加载相邻两张，翻页即时显示 */
function preloadNeighbors() {
  if (!props.images.length) return
  for (const delta of [-1, 1]) {
    const idx = (index.value + delta + props.images.length) % props.images.length
    const item = props.images[idx]
    if (!item) continue
    const url = props.resolveUrl ? props.resolveUrl(item, idx) : item.url
    if (!url) continue
    const img = new Image()
    img.src = url
  }
}

/* ---------- 下载（当前裁剪 + 旋转结果导出） ---------- */

const downloading = ref(false)

async function downloadCurrent() {
  const item = current.value
  if (!item || downloading.value) return
  downloading.value = true
  try {
    const canvas = exportCanvas()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95))
    if (!blob) throw new Error('toBlob failed')
    const ratioTag = ratioKey.value === 'original' ? 'original' : ratioKey.value.replace(':', 'x')
    const fileName = props.downloadName
      ? props.downloadName(item, ratioTag)
      : `${item.title || 'image'}_${ratioTag}.jpg`.replace(/[\\/:*?"<>|\s]+/g, '_')
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
    emit('download', item)
  } catch {
    // canvas 导出失败（极少数 CORS 异常场景）回退原图直连下载
    const link = document.createElement('a')
    link.href = displayUrl.value
    link.download = (props.downloadName ? props.downloadName(item, 'original') : item.title || 'image')
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.click()
    emit('download', item)
  } finally {
    downloading.value = false
  }
}

/** 按展示效果（居中裁剪 + 旋转）导出 canvas，源分辨率下重采样 */
function exportCanvas(): HTMLCanvasElement {
  const el = imgRef.value
  if (!el) throw new Error('image not ready')
  const angle = rotation.value
  const swapped = angle % 180 !== 0
  const cropW = cropBox.value.w
  const cropH = cropBox.value.h
  const canvas = document.createElement('canvas')
  canvas.width = swapped ? cropH : cropW
  canvas.height = swapped ? cropW : cropH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d context')

  // 居中 cover 裁剪源矩形（面向 cropW×cropH 裁剪盒）
  const iw = el.naturalWidth
  const ih = el.naturalHeight
  const scale = Math.max(cropW / iw, cropH / ih)
  const sw = cropW / scale
  const sh = cropH / scale
  const sx = (iw - sw) / 2
  const sy = (ih - sh) / 2

  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((angle * Math.PI) / 180)
  ctx.translate(-cropW / 2, -cropH / 2)
  ctx.drawImage(el, sx, sy, sw, sh, 0, 0, cropW, cropH)
  return canvas
}
</script>

<template>
  <Teleport to="body">
    <Transition name="senro-viewer-fade">
      <div
        v-if="isOpen && current"
        class="senro-viewer"
        :style="{ zIndex: String(zIndex) }"
        role="dialog"
        aria-modal="true"
        :aria-label="`查看图片 ${current.title || ''}`"
        @wheel="onZoomWheel"
      >
        <!-- 顶栏：信息 + 关闭 -->
        <header class="senro-viewer__header">
          <div class="senro-viewer__meta">
            <span class="senro-viewer__title">{{ current.title }}</span>
            <span v-if="current.description || current.source" class="senro-viewer__sub">
              {{ current.description || current.source }}
            </span>
          </div>
          <SeedCloseIcon
            class="senro-viewer__close"
            size="small"
            label="关闭"
            :tooltip-z-index="zIndex + 100"
            @click="close"
          />
        </header>

        <!-- 舞台 -->
        <div class="senro-viewer__stage">
          <button
            type="button"
            class="senro-viewer__nav senro-viewer__nav--prev"
            aria-label="上一张"
            @click="go(-1)"
          >
            <!-- Tooltip 置于按钮内包裹图标：导航按钮为舞台边缘绝对定位，外包会破坏定位 -->
            <SeedTooltip content="上一张 (←)" placement="top">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M14.5 5.5 8 12l6.5 6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </SeedTooltip>
          </button>

          <div class="senro-viewer__crop" :style="stageStyle">
            <div v-if="!imgLoaded" class="senro-viewer__loading" aria-hidden="true">
              <span class="senro-viewer__spinner" />
            </div>
            <img
              ref="imgRef"
              class="senro-viewer__img"
              :class="{ 'senro-viewer__img--loaded': imgLoaded && !imgError }"
              :src="displayUrl"
              :alt="current.title || '图片'"
              crossorigin="anonymous"
              @load="onImgLoad"
              @error="onImgError"
            >
            <div v-if="imgError" class="senro-viewer__error">图片加载失败，请检查网络后重试</div>
          </div>

          <button
            type="button"
            class="senro-viewer__nav senro-viewer__nav--next"
            aria-label="下一张"
            @click="go(1)"
          >
            <SeedTooltip content="下一张 (→)" placement="top">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M9.5 5.5 16 12l-6.5 6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </SeedTooltip>
          </button>
        </div>

        <!-- 底部工具舱：缩放 + 比例裁剪 + 旋转 + 下载 -->
        <footer class="senro-viewer__toolbar">
          <div v-if="zoomable" class="senro-viewer__zoom" role="group" aria-label="缩放">
            <SeedTooltip content="缩小 (Ctrl+滚轮向下)" placement="top">
              <button
                type="button"
                class="senro-viewer__icon-btn"
                aria-label="缩小"
                :disabled="zoom <= ZOOM_MIN"
                @click="zoomOut"
              >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.7" />
                <path d="m20.5 20.5-4.2-4.2M8 11h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
              </svg>
              </button>
            </SeedTooltip>
            <span class="senro-viewer__zoom-value" aria-hidden="true">{{ Math.round(zoom * 100) }}%</span>
            <SeedTooltip content="放大 (Ctrl+滚轮向上)" placement="top">
              <button
                type="button"
                class="senro-viewer__icon-btn"
                aria-label="放大"
                :disabled="zoom >= ZOOM_MAX"
                @click="zoomIn"
              >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.7" />
                <path d="m20.5 20.5-4.2-4.2M8 11h6M11 8v6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
              </svg>
              </button>
            </SeedTooltip>
          </div>

          <span v-if="zoomable" class="senro-viewer__divider" aria-hidden="true" />

          <div class="senro-viewer__ratios" role="radiogroup" aria-label="裁剪比例">
            <button
              v-for="r in ratios"
              :key="r.key"
              type="button"
              class="senro-viewer__ratio"
              :class="{ 'senro-viewer__ratio--active': ratioKey === r.key }"
              role="radio"
              :aria-checked="ratioKey === r.key"
              @click="setRatio(r.key)"
            >
              {{ r.label }}
            </button>
          </div>

          <span v-if="rotatable || downloadable" class="senro-viewer__divider" aria-hidden="true" />

          <div class="senro-viewer__ops">
            <SeedTooltip v-if="rotatable" content="向左旋转" placement="top">
              <button
                type="button"
                class="senro-viewer__icon-btn"
                aria-label="向左旋转"
                @click="rotate(-90)"
              >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="M4.5 9.5A8 8 0 1 1 4 13.7M4.5 4.5v5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              </button>
            </SeedTooltip>
            <SeedTooltip v-if="rotatable" content="向右旋转" placement="top">
              <button
                type="button"
                class="senro-viewer__icon-btn"
                aria-label="向右旋转"
                @click="rotate(90)"
              >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="M19.5 9.5A8 8 0 1 0 20 13.7M19.5 4.5v5h-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              </button>
            </SeedTooltip>
            <button
              v-if="downloadable"
              type="button"
              class="senro-viewer__download"
              :disabled="downloading || imgError"
              @click="downloadCurrent"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
                <path d="M12 4v10m0 0 4-4m-4 4-4-4M5 19h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              {{ downloading ? '导出中…' : `下载 ${activeRatioLabel}` }}
            </button>
          </div>
        </footer>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
