<!--
  业务说明：coding-ui · 全局【拼图滑块验证】组件（SlideCaptcha）
  - 用途：轻量人机校验场景（防刷 / 敏感入口验证），纯前端实现，不作为安全加密手段
  - 结构：画布舞台（底图 + 镂空缺口 + 可拖动拼图块）+ 滑块 + 换图操作
  - 底图：默认尝试远程壁纸（可用 wallpaperUrl / remoteWallpaper 配置），失败回退程序化草丛底图
  - 交互：按住滑块拖动 → 拼图块同步水平位移；松开后与缺口水平误差 ≤ 6px 即通过
  - 通过：拼图块吸附缺口、滑块转绿显示对勾，短暂停留后 emit('success')
  - 失败：舞台抖动提示，随后拼图块回弹并自动换图重试
  - 键盘：滑块聚焦后 ← → 微调、Enter 提交（无障碍兜底）
  - 触屏：滑块下方提供「− / + / 验证」微调条（无 hover / 无键盘设备等效入口），
    拖拽结束自动吸附整数像素，降低触屏亚像素偏差

  ========== 使用示例 ==========
  <SeedSlideCaptcha @success="onVerified" />
  <SeedSlideCaptcha :remote-wallpaper="false" @success="onVerified" />
  <SeedSlideCaptcha wallpaper-url="https://cdn.example.com/captcha-bg.jpg" @success="onVerified" />
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

defineOptions({ name: 'SeedSlideCaptcha' })


/* ===== 底图绘制：程序化草丛底图（内联，纯 Canvas，无图片资源依赖、离线可用） ===== */

/** 指定区间随机数 */
function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

/** 数组中随机取一项 */
function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]
}

/** 远景色板（偏灰绿，模拟景深虚化） */
const FAR_COLORS = ['#4f8a55', '#62996a', '#7cb27f', '#8dbf8d'] as const

/** 近景色板（饱和度高，构成主体纹理） */
const NEAR_COLORS = ['#2f6b3b', '#3c7c44', '#4d8f4e', '#61a35a', '#77b56a'] as const

/** 高光色板（草叶边缘反光） */
const HIGHLIGHT_COLORS = ['#c7e8a8', '#dff0b8', '#a9d894'] as const

/** 单根草叶绘制参数 */
interface BladeOptions {
  /** 根部横坐标 */
  x: number
  /** 根部纵坐标 */
  baseY: number
  /** 草叶长度 */
  height: number
  /** 弯曲偏移（正数向右倾斜） */
  bend: number
  /** 线宽 */
  width: number
  /** 主色 */
  color: string
  /** 透明度 */
  alpha: number
}

/** 由根部向上略带弯曲的单根草叶 */
function paintBlade(ctx: CanvasRenderingContext2D, options: BladeOptions): void {
  const { x, baseY, height, bend, width, color, alpha } = options
  const tipX = x + bend
  const tipY = baseY - height

  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'

  ctx.beginPath()
  ctx.moveTo(x, baseY)
  ctx.bezierCurveTo(
    x + bend * 0.18,
    baseY - height * 0.42,
    x + bend * 0.72,
    baseY - height * 0.78,
    tipX,
    tipY,
  )
  ctx.stroke()

  /* 叶片受光边缘：细一档的同向描边，制造立体感 */
  ctx.globalAlpha = alpha * 0.45
  ctx.strokeStyle = pick(HIGHLIGHT_COLORS)
  ctx.lineWidth = Math.max(width * 0.28, 1)
  ctx.beginPath()
  ctx.moveTo(x + width * 0.5, baseY)
  ctx.bezierCurveTo(
    x + bend * 0.18 + width * 0.5,
    baseY - height * 0.42,
    x + bend * 0.72 + width * 0.5,
    baseY - height * 0.78,
    tipX + width * 0.4,
    tipY,
  )
  ctx.stroke()

  ctx.restore()
}

/**
 * 绘制拼图验证底图
 * @param ctx 目标画布上下文（已按 DPR 缩放到 CSS 尺寸坐标系）
 * @param width 画布宽（CSS px）
 * @param height 画布高（CSS px）
 */
function paintCaptchaBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  if (width <= 0 || height <= 0) return

  ctx.save()
  ctx.clearRect(0, 0, width, height)

  /* 1) 基底渐层：左上浅绿受光 → 右下深绿，形成光线方向感 */
  const base = ctx.createLinearGradient(0, 0, width * 0.55, height)
  base.addColorStop(0, '#eef7e2')
  base.addColorStop(0.42, '#c6e3b0')
  base.addColorStop(0.72, '#8bc08a')
  base.addColorStop(1, '#4f8a55')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, width, height)

  /* 2) 远景散景光斑 */
  for (let i = 0; i < 22; i += 1) {
    const cx = rand(0, width)
    const cy = rand(0, height)
    const r = rand(height * 0.1, height * 0.44)
    const glow = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r)
    glow.addColorStop(0, `rgba(255, 255, 226, ${rand(0.06, 0.2).toFixed(3)})`)
    glow.addColorStop(0.6, `rgba(226, 245, 196, ${rand(0.03, 0.1).toFixed(3)})`)
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  /* 3) 远景草叶：大模糊，制造景深 */
  ctx.filter = 'blur(3.5px)'
  for (let i = 0; i < 22; i += 1) {
    paintBlade(ctx, {
      x: rand(-width * 0.05, width * 1.05),
      baseY: height + rand(0, height * 0.1),
      height: rand(height * 0.35, height * 0.85),
      bend: rand(-width * 0.14, width * 0.14),
      width: rand(height * 0.03, height * 0.09),
      color: pick(FAR_COLORS),
      alpha: rand(0.16, 0.36),
    })
  }

  /* 4) 中景草叶：轻微模糊，衔接前后景 */
  ctx.filter = 'blur(1.2px)'
  for (let i = 0; i < 26; i += 1) {
    paintBlade(ctx, {
      x: rand(-width * 0.05, width * 1.05),
      baseY: height + rand(0, height * 0.06),
      height: rand(height * 0.55, height * 1.1),
      bend: rand(-width * 0.1, width * 0.1),
      width: rand(height * 0.015, height * 0.05),
      color: pick(NEAR_COLORS),
      alpha: rand(0.3, 0.55),
    })
  }

  /* 5) 近景草叶：清晰主体，缺口与拼图块落在此层上更易辨识 */
  ctx.filter = 'none'
  for (let i = 0; i < 18; i += 1) {
    paintBlade(ctx, {
      x: rand(-width * 0.03, width * 1.03),
      baseY: height + rand(0, height * 0.04),
      height: rand(height * 0.45, height * 1.05),
      bend: rand(-width * 0.08, width * 0.08),
      width: rand(height * 0.012, height * 0.035),
      color: pick(NEAR_COLORS),
      alpha: rand(0.45, 0.8),
    })
  }

  /* 6) 顶部柔光 + 底部压暗：整体层次，避免缺口被高光冲淡 */
  const light = ctx.createLinearGradient(0, 0, 0, height)
  light.addColorStop(0, 'rgba(255, 255, 240, 0.3)')
  light.addColorStop(0.45, 'rgba(255, 255, 255, 0)')
  light.addColorStop(1, 'rgba(30, 60, 35, 0.18)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, width, height)

  ctx.restore()
}

/* ===== 底图加载：必应随机壁纸（内联；失败回退程序化底图） =====
 * - 数据源 bing.ee123.net/img/rand：每次请求 302 到一张随机必应壁纸
 * - 以 <img> 加载：302 跳转与图片展示均不受跨域限制；本组件从不回读像素，
 *   画布污染不影响使用，故不设置 crossOrigin
 */

/** 必应随机壁纸入口 */
const BING_RANDOM_API = 'https://bing.ee123.net/img/rand'

function bingRandomUrl(size = '1920x1080'): string {
  const params = new URLSearchParams({ size, imgtype: 'jpg' })
  return `${BING_RANDOM_API}?${params.toString()}`
}

/** 单次加载超时（ms） */
const LOAD_TIMEOUT = 8000

/** 失败重试次数（rand 接口偶发抖动，多试一次） */
const MAX_ATTEMPTS = 2

/** 带超时的单次加载：成功 resolve 图片，失败 / 超时 resolve null */
function loadOne(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    let settled = false

    const finish = (result: HTMLImageElement | null): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      img.onload = null
      img.onerror = null
      resolve(result)
    }

    /* 随机参数绕过浏览器缓存，保证每次换图都是新壁纸 */
    const timer = setTimeout(() => {
      img.src = ''
      finish(null)
    }, LOAD_TIMEOUT)

    img.onload = () => {
      /* 防御极端情况：图片宽高为 0 无法绘制 */
      finish(img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null)
    }
    img.onerror = () => finish(null)
    img.src = url
  })
}

/** 加载默认远程随机壁纸；全部尝试失败时返回 null（调用方回退程序化底图） */
async function loadDefaultRemoteWallpaper(): Promise<HTMLImageElement | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    /* rand 接口每次请求随机 302，重试即换新图；随机参数防命中浏览器缓存 */
    const cacheBust = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`
    const img = await loadOne(`${bingRandomUrl()}&_=${cacheBust}`)
    if (img) return img
  }
  return null
}

/** 将图片按 cover 策略（等比缩放居中裁切）绘制到画布 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
): void {
  if (width <= 0 || height <= 0) return
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
  const drawWidth = img.naturalWidth * scale
  const drawHeight = img.naturalHeight * scale
  ctx.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
}

const props = withDefaults(
  defineProps<{
    /**
     * 是否加载远程壁纸叠底（默认 true）
     * - false：仅用程序化底图（离线 / 内网 / 禁外链场景）
     */
    remoteWallpaper?: boolean
    /**
     * 自定义远程壁纸 URL（覆盖默认随机源）
     * - 需可被 <img> 加载；失败则回退程序化底图
     */
    wallpaperUrl?: string
  }>(),
  {
    remoteWallpaper: true,
    wallpaperUrl: '',
  },
)

/** 按 props 解析远程壁纸；关闭远程或地址无效时返回 null */
async function loadConfiguredWallpaper(): Promise<HTMLImageElement | null> {
  if (!props.remoteWallpaper) return null
  const custom = props.wallpaperUrl?.trim()
  if (custom) {
    const joiner = custom.includes('?') ? '&' : '?'
    return loadOne(`${custom}${joiner}_=${Date.now()}`)
  }
  return loadDefaultRemoteWallpaper()
}

const emit = defineEmits<{
  /** 拼图对齐、验证通过 */
  success: []
}>()

/** 舞台高宽比（宽 : 高 = 2 : 1） */
const STAGE_RATIO = 2
/** 拼图块边长 / 舞台宽度 */
const PIECE_RATIO = 0.16
/** 拼图块凸起半径 / 拼图块边长 */
const BUMP_RATIO = 0.2
/** 允许的水平误差（CSS px） */
const TOLERANCE = 6
/** 通过后停留展示时长（ms） */
const SUCCESS_HOLD = 600
/** 失败后回弹延时（ms） */
const FAIL_HOLD = 600
/** 回弹完成后换图延时（ms） */
const FAIL_REBUILD_DELAY = 320

type CaptchaStatus = 'idle' | 'dragging' | 'success' | 'fail'

const stageRef = ref<HTMLDivElement | null>(null)
const bgCanvasRef = ref<HTMLCanvasElement | null>(null)
const pieceCanvasRef = ref<HTMLCanvasElement | null>(null)
const trackRef = ref<HTMLDivElement | null>(null)
const knobRef = ref<HTMLButtonElement | null>(null)

const status = ref<CaptchaStatus>('idle')

/** 拼图块水平位移（CSS px） */
const pieceLeft = ref(0)
/** 拼图块纵向位置（CSS px，跟随缺口纵向位置固定） */
const pieceTop = ref(0)
/** 拼图块画布边长（含凸起留白） */
const pieceBox = ref(0)

const pieceStyle = computed(() => ({
  width: `${pieceBox.value}px`,
  height: `${pieceBox.value}px`,
  left: `${pieceLeft.value}px`,
  top: `${pieceTop.value}px`,
}))

const knobStyle = computed(() => ({ left: `${pieceLeft.value}px` }))

/* 运行时度量：非响应式，避免拖动过程产生多余渲染 */
let pieceSize = 0
let piecePad = 0
/** 缺口目标位移（拼图块 left 需达到的值） */
let targetDrag = 0
/** 滑块最大可拖动距离 */
let maxDrag = 0

let dragging = false
let dragStartX = 0
let dragStartLeft = 0
/** 本次拖动是否真正移动过（纯点击不解锁也不判失败） */
let dragMoved = false
let failTimer: ReturnType<typeof setTimeout> | null = null
let rebuildTimer: ReturnType<typeof setTimeout> | null = null
let successTimer: ReturnType<typeof setTimeout> | null = null
let initFrame = 0
let resizeObserver: ResizeObserver | null = null
/** 同源底图画布：程序化兜底绘制 + 必应壁纸叠加共用 */
let sourceCanvas: HTMLCanvasElement | null = null
/** 底图元信息：壁纸异步加载成功后重绘舞台与拼图块复用 */
let sourceMeta: { width: number; height: number; dpr: number; holeX: number; holeY: number } | null = null
/** 壁纸叠加代次标记：换图 / 重建后未完成的旧加载结果直接作废 */
let wallpaperToken = 0

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

/**
 * 拼图块轮廓：圆角方块 + 顶边 / 右边半圆凸起
 * - 单条闭合路径（凸起替换对应边线段），描边时不会在块内出现多余圆弧
 */
function createPiecePath(x: number, y: number, size: number): Path2D {
  const radius = size * 0.1
  const bump = size * BUMP_RATIO
  const centerX = x + size / 2
  const centerY = y + size / 2
  const path = new Path2D()

  path.moveTo(x + radius, y)

  /* 顶边：向右 → 向上半圆凸起 → 继续向右 */
  path.lineTo(centerX - bump, y)
  path.arc(centerX, y, bump, Math.PI, Math.PI * 2)
  path.lineTo(x + size - radius, y)
  path.quadraticCurveTo(x + size, y, x + size, y + radius)

  /* 右边：向下 → 向右半圆凸起 → 继续向下 */
  path.lineTo(x + size, centerY - bump)
  path.arc(x + size, centerY, bump, -Math.PI / 2, Math.PI / 2)
  path.lineTo(x + size, y + size - radius)
  path.quadraticCurveTo(x + size, y + size, x + size - radius, y + size)

  /* 底边 */
  path.lineTo(x + radius, y + size)
  path.quadraticCurveTo(x, y + size, x, y + size - radius)

  /* 左边 */
  path.lineTo(x, y + radius)
  path.quadraticCurveTo(x, y, x + radius, y)
  path.closePath()

  return path
}

/** 清空所有延时任务 */
function clearTimers(): void {
  if (failTimer) {
    clearTimeout(failTimer)
    failTimer = null
  }
  if (rebuildTimer) {
    clearTimeout(rebuildTimer)
    rebuildTimer = null
  }
  if (successTimer) {
    clearTimeout(successTimer)
    successTimer = null
  }
}

/**
 * 重建一张拼图
 * - 度量容器尺寸 → 随机缺口 → 离屏绘制底图 → 分别合成舞台与拼图块
 * - 底图只绘制一次并复用，保证拼图块像素与缺口背后的图案完全一致
 */
function rebuild(): boolean {
  const stage = stageRef.value
  const bg = bgCanvasRef.value
  const piece = pieceCanvasRef.value
  if (!stage || !bg || !piece) return false

  const width = stage.clientWidth
  if (width < 80) return false
  const height = Math.round(width / STAGE_RATIO)

  const dpr = Math.min(window.devicePixelRatio || 1, 2)

  /* 拼图块几何 */
  pieceSize = Math.round(width * PIECE_RATIO)
  piecePad = Math.ceil(pieceSize * BUMP_RATIO) + 2
  pieceBox.value = pieceSize + piecePad * 2

  /* 滑块可拖动范围（轨道宽度 - 滑块宽度） */
  const trackWidth = trackRef.value?.clientWidth ?? width
  const knobWidth = knobRef.value?.clientWidth ?? 64
  maxDrag = Math.max(trackWidth - knobWidth, 0)

  /* 缺口位置：右侧 50%~92% 区间随机，并保证滑块拖得到 */
  const minX = Math.round(width * 0.5)
  const maxX = Math.round(Math.min(width - pieceSize - width * 0.04, maxDrag + piecePad - 8))
  const targetX = maxX > minX ? Math.round(randomBetween(minX, maxX)) : minX
  const targetY = Math.round(
    randomBetween(height * 0.1, Math.max(height * 0.1, height - pieceSize - height * 0.12)),
  )

  targetDrag = Math.max(targetX - piecePad, 0)
  pieceTop.value = targetY - piecePad
  pieceLeft.value = 0
  status.value = 'idle'

  /* 1) 离屏底图：同一份像素同时供舞台与拼图块裁切 */
  const source = document.createElement('canvas')
  source.width = Math.round(width * dpr)
  source.height = Math.round(height * dpr)
  const sourceCtx = source.getContext('2d')
  if (!sourceCtx) return false
  sourceCtx.scale(dpr, dpr)
  paintCaptchaBackground(sourceCtx, width, height)

  /* 2) 舞台与拼图块：先以程序化底图合成，保证壁纸加载期间即可交互 */
  composeCaptcha(source, width, height, dpr, targetX, targetY)

  /* 3) 异步叠加必应随机壁纸：加载成功后重绘同源底图，失败静默保留程序化兜底 */
  sourceCanvas = source
  sourceMeta = { width, height, dpr, holeX: targetX, holeY: targetY }
  void applyBingWallpaper()

  return true
}

/**
 * 用同源底图画布合成舞台（底图 + 镂空缺口）与拼图块
 * - 底图内容变化（壁纸叠加前后）都需重新执行，保证拼图块像素与缺口背后图案一致
 */
function composeCaptcha(
  source: HTMLCanvasElement,
  width: number,
  height: number,
  dpr: number,
  targetX: number,
  targetY: number,
): void {
  const bg = bgCanvasRef.value
  const piece = pieceCanvasRef.value
  if (!bg || !piece) return

  /* 舞台：底图 + 镂空缺口（暗色填充 + 白色描边） */
  bg.width = source.width
  bg.height = source.height
  const bgCtx = bg.getContext('2d')
  if (!bgCtx) return
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  bgCtx.clearRect(0, 0, width, height)
  bgCtx.drawImage(source, 0, 0, width, height)

  const holePath = createPiecePath(targetX, targetY, pieceSize)
  bgCtx.save()
  bgCtx.fillStyle = 'rgba(0, 0, 0, 0.55)'
  bgCtx.fill(holePath)
  bgCtx.lineWidth = 2
  bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
  bgCtx.stroke(holePath)
  bgCtx.restore()

  /* 拼图块：裁切缺口位置的同源像素，拖动时视觉可直接拼合 */
  piece.width = Math.round(pieceBox.value * dpr)
  piece.height = piece.width
  const pieceCtx = piece.getContext('2d')
  if (!pieceCtx) return
  pieceCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  pieceCtx.clearRect(0, 0, pieceBox.value, pieceBox.value)

  const piecePath = createPiecePath(piecePad, piecePad, pieceSize)
  pieceCtx.save()
  pieceCtx.clip(piecePath)
  pieceCtx.drawImage(source, piecePad - targetX, piecePad - targetY, width, height)
  pieceCtx.restore()
  pieceCtx.lineWidth = 1.5
  pieceCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  pieceCtx.stroke(piecePath)
}

/**
 * 异步叠加必应随机壁纸
 * - 加载成功后按 cover 裁切铺满同源底图，再整体重合成舞台与拼图块
 * - 代次与画布引用双重校验：期间发生换图 / 重建则丢弃本次结果
 */
async function applyBingWallpaper(): Promise<void> {
  const meta = sourceMeta
  const source = sourceCanvas
  if (!meta || !source) return
  wallpaperToken += 1
  const token = wallpaperToken
  const img = await loadConfiguredWallpaper()
  if (!img || token !== wallpaperToken || source !== sourceCanvas) return

  const ctx = source.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.setTransform(meta.dpr, 0, 0, meta.dpr, 0, 0)
  drawImageCover(ctx, img, meta.width, meta.height)
  ctx.restore()

  composeCaptcha(source, meta.width, meta.height, meta.dpr, meta.holeX, meta.holeY)
}

/** 判定：误差在阈值内即通过，否则失败并换图 */
function judge(): void {
  /* 底图未就绪（容器不可测量等极端场景）时不判定，避免误通过 */
  if (!pieceBox.value) return
  const offset = Math.abs(pieceLeft.value - targetDrag)
  if (offset <= TOLERANCE) {
    pieceLeft.value = targetDrag
    status.value = 'success'
    successTimer = setTimeout(() => {
      successTimer = null
      emit('success')
    }, SUCCESS_HOLD)
    return
  }

  status.value = 'fail'
  failTimer = setTimeout(() => {
    failTimer = null
    pieceLeft.value = 0
    rebuildTimer = setTimeout(() => {
      rebuildTimer = null
      rebuild()
    }, FAIL_REBUILD_DELAY)
  }, FAIL_HOLD)
}

function addDragListeners(): void {
  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
}

function removeDragListeners(): void {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
}

function onPointerDown(event: PointerEvent): void {
  if (!pieceBox.value) return
  if (status.value === 'success' || status.value === 'fail') return
  if (event.button !== 0) return
  event.preventDefault()
  dragging = true
  dragMoved = false
  status.value = 'dragging'
  dragStartX = event.clientX
  dragStartLeft = pieceLeft.value
  try {
    knobRef.value?.setPointerCapture(event.pointerId)
  } catch {
    /* 部分环境不支持指针捕获，退回 window 监听 */
  }
  addDragListeners()
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging) return
  event.preventDefault()
  const delta = event.clientX - dragStartX
  if (Math.abs(delta) > 1) dragMoved = true
  pieceLeft.value = clamp(dragStartLeft + delta, 0, maxDrag)
}

function onPointerUp(): void {
  if (!dragging) return
  dragging = false
  removeDragListeners()
  if (!dragMoved) {
    /* 仅点击未拖动：复位交互态，不判失败 */
    status.value = 'idle'
    return
  }
  /* 触屏拖拽存在亚像素偏差：吸附到整数像素再判定，提升通过率 */
  pieceLeft.value = Math.round(pieceLeft.value)
  judge()
}

/** 键盘微调拼图块位置 */
function stepPiece(delta: number): void {
  if (status.value === 'success' || status.value === 'fail') return
  pieceLeft.value = clamp(pieceLeft.value + delta, 0, maxDrag)
}

/** 键盘提交 */
function submitByKeyboard(): void {
  if (status.value === 'success' || status.value === 'fail') return
  judge()
}

/** 换一张（刷新底图与缺口） */
function onRefresh(): void {
  clearTimers()
  dragging = false
  removeDragListeners()
  rebuild()
}

function observeResize(): void {
  const stage = stageRef.value
  if (!stage || typeof ResizeObserver === 'undefined') return
  let lastWidth = stage.clientWidth
  resizeObserver = new ResizeObserver(() => {
    const width = stage.clientWidth
    if (!width || width === lastWidth) return
    lastWidth = width
    clearTimers()
    dragging = false
    removeDragListeners()
    rebuild()
  })
  resizeObserver.observe(stage)
}

onMounted(() => {
  /* 弹窗入场动画期间容器宽度可能尚未稳定，逐帧重试直至可测量 */
  let retry = 0
  const start = (): void => {
    if (rebuild() || retry > 8) {
      observeResize()
      return
    }
    retry += 1
    initFrame = requestAnimationFrame(start)
  }
  start()
})

onBeforeUnmount(() => {
  clearTimers()
  removeDragListeners()
  if (initFrame) cancelAnimationFrame(initFrame)
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div class="senro-captcha">
    <!-- 画布舞台：底图 + 缺口 + 拼图块 -->
    <div
      ref="stageRef"
      class="senro-captcha-stage"
      :class="{ 'is-fail': status === 'fail', 'is-success': status === 'success' }"
    >
      <canvas ref="bgCanvasRef" class="senro-captcha-stage__bg" aria-hidden="true" />
      <canvas
        ref="pieceCanvasRef"
        class="senro-captcha-stage__piece"
        :class="{ 'is-dragging': status === 'dragging' }"
        :style="pieceStyle"
        aria-hidden="true"
      />

      <Transition name="senro-captcha-toast">
        <span
          v-if="status === 'fail'"
          class="senro-captcha-toast senro-captcha-toast--fail"
          role="status"
        >拼图未对齐，请重试</span>
        <span
          v-else-if="status === 'success'"
          class="senro-captcha-toast senro-captcha-toast--success"
          role="status"
        >验证通过</span>
      </Transition>
    </div>

    <!-- 滑块：轨道 + 拖拽进度填充 + 提示文字 + 绿色拖拽按钮 -->
    <div ref="trackRef" class="senro-captcha-slider" :class="{ 'is-dragging': status === 'dragging' }">
      <div class="senro-captcha-slider__rail" aria-hidden="true" />
      <!-- 进度填充：宽度跟随拼图块位移（覆盖滑块已扫过区域） -->
      <div class="senro-captcha-slider__fill" aria-hidden="true" :style="{ width: `${pieceLeft + 64}px` }" />
      <!-- 轨道内操作提示：左侧让位滑块按钮，拖动 / 判定期间隐藏，避免被遮挡 -->
      <Transition name="senro-captcha-hint">
        <span
          v-if="status === 'idle'"
          class="senro-captcha-slider__hint"
          aria-hidden="true"
        >按住滑块拖动对齐拼图</span>
      </Transition>
      <button
        ref="knobRef"
        type="button"
        class="senro-captcha-slider__knob"
        :class="{ 'is-dragging': status === 'dragging', 'is-success': status === 'success' }"
        :style="knobStyle"
        :aria-label="status === 'success' ? '验证通过' : '按住滑块，拖动到缺口位置完成拼图'"
        @pointerdown="onPointerDown"
        @keydown.left.prevent="stepPiece(-4)"
        @keydown.right.prevent="stepPiece(4)"
        @keydown.enter.prevent="submitByKeyboard"
      >
        <svg
          v-if="status === 'success'"
          class="senro-captcha-slider__check"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M5 12.6 10 17.4 19 7.4"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span v-else class="senro-captcha-slider__bars" aria-hidden="true">
          <i /><i /><i /><i />
        </span>
      </button>
    </div>

    <!-- 触屏端微调：拖拽精度不足时提供像素级微调与提交（键盘可用方向键 / Enter） -->
    <div class="senro-captcha-nudge">
      <button
        type="button"
        class="senro-captcha-nudge__btn"
        aria-label="向左微调拼图块"
        @click="stepPiece(-4)"
      >
        −
      </button>
      <button
        type="button"
        class="senro-captcha-nudge__btn"
        aria-label="向右微调拼图块"
        @click="stepPiece(4)"
      >
        +
      </button>
      <button
        type="button"
        class="senro-captcha-nudge__btn senro-captcha-nudge__btn--primary"
        @click="submitByKeyboard"
      >
        验证
      </button>
    </div>

    <!-- 辅助操作：换一张（Basics 图标原子件，换图行为由本组件接管） -->
    <div class="senro-captcha-actions">
      <SeedRefreshIcon size="small" label="换一张验证图" @click="onRefresh" />
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
