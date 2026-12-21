<!--
  业务说明：coding-ui · 概念元素【跳芭蕾舞的小女孩】（蒲公英芭蕾 · Canvas 骨骼动画版）
  - 架构参考「蒲公英芭蕾 · 交互舞蹈概念」实现（Canvas 2D 骨骼肢体 + 姿态插值 + 旋转脉冲 + 光尘粒子）：
      · 骨骼双段肢体 drawLimb（肩/髋 → 肘/膝 → 腕/踝，关节圆点收尾）
      · 姿态表 POSES（呼吸待机 / 阿拉贝斯克）指数插值 lerp 平滑过渡 + breathe 呼吸项
      · 旋转脉冲 spinPulse：单击触发一次连贯足尖旋转（turnAngle 累加，深度随 cos(turn) 翻面缩放）
      · 蒲公英光尘粒子：上浮 + 随舞姿侧风摆动 + 绒毛线尾迹
      · 纱裙随 skirtSpread 展开与风偏移变形；飘带 quadraticCurve 流动
  - 等待场景编排：开场呼吸待机 → 周期性进入阿拉贝斯克舞姿 → 回到待机（循环）；单击触发旋转 + 音符
  - 组件内自持画布（DPR 适配 / RAF 生命周期管理 / prefers-reduced-motion 静态姿态）
  - 无表单 / 数据语义，纯装饰；SSR 安全：canvas 与监听均在 onMounted 建立
-->
<template>
  <div
    class="senro-ballerina"
    :style="{ '--senro-ballerina-size': `${size}px`, '--senro-ballerina-offset-x': `${offsetX}px`, '--senro-ballerina-offset-y': `${offsetY}px` }"
    role="img"
    :aria-label="ariaLabel"
    @click="onSpinBoost"
    @pointermove="onPointerMove"
  >
    <SeedTooltip :content="tip" placement="top">
      <canvas ref="canvasRef" class="senro-ballerina__canvas" aria-hidden="true"></canvas>
    </SeedTooltip>

    <!-- 漂浮音符彩蛋（单击触发） -->
    <TransitionGroup name="senro-ballerina-note">
      <span
        v-for="note in notes"
        :key="note.id"
        class="senro-ballerina__note"
        :style="{ left: `${note.left}%`, animationDelay: `${note.delay}ms` }"
        aria-hidden="true"
      >
        {{ note.glyph }}
      </span>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SeedTooltip from '../../Notices/Tooltip/index.vue'

defineOptions({ name: 'SeedBallerina' })

const props = withDefaults(
  defineProps<{
    /** 无障碍名称 */
    ariaLabel?: string
    /** 主体尺寸（px，画布宽，高 = 宽 × 1.25） */
    size?: number
    /** 相对父级中心的水平偏移（px） */
    offsetX?: number
    /** 相对父级中心的垂直偏移（px） */
    offsetY?: number
  }>(),
  {
    ariaLabel: '正在跳芭蕾舞的小女孩',
    size: 120,
    offsetX: 0,
    offsetY: 0,
  },
)

const tip = '点我转得更快～'
const canvasRef = ref<HTMLCanvasElement | null>(null)

/* ===== 姿态表（参考蒲公英芭蕾 POSES；本组件使用呼吸待机 ↔ 阿拉贝斯克循环） ===== */
interface Pose {
  name: string
  torsoTilt: number
  hipY: number
  headTilt: number
  leftArm: [number, number]
  rightArm: [number, number]
  leftLeg: [number, number]
  rightLeg: [number, number]
  skirtSpread: number
  spinBoost: number
}

const POSE_IDLE: Pose = {
  name: '呼吸待机',
  torsoTilt: 0.02,
  hipY: 0,
  headTilt: 0.03,
  leftArm: [-0.85, -0.35],
  rightArm: [0.95, 0.25],
  leftLeg: [0.06, 0.02],
  rightLeg: [-0.14, 0.28],
  skirtSpread: 1.0,
  spinBoost: 0,
}

const POSE_ARABESQUE: Pose = {
  name: '阿拉贝斯克',
  torsoTilt: 0.24,
  hipY: -6,
  headTilt: -0.1,
  leftArm: [-1.35, -0.65],
  rightArm: [1.18, 0.45],
  leftLeg: [0.12, 0.05],
  rightLeg: [-1.18, -0.45],
  skirtSpread: 1.25,
  spinBoost: 0.15,
}

/* 当前姿态状态（指数插值目标，参考实现 lerp 结构） */
const state = {
  torsoTilt: 0.02,
  hipY: 0,
  headTilt: 0.03,
  leftArm: [-0.85, -0.35] as [number, number],
  rightArm: [0.95, 0.25] as [number, number],
  leftLeg: [0.06, 0.02] as [number, number],
  rightLeg: [-0.14, 0.28] as [number, number],
  skirtSpread: 1.0,
}

/* ===== 交互与编排 ===== */
const spinPulse = ref(0)
const notes = ref<Array<{ id: number; glyph: string; left: number; delay: number }>>([])
let noteSeq = 0
let boostTimer: number | undefined
const pointerLocal = { x: 0.5, vx: 0 }

function onPointerMove(event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const nx = (event.clientX - rect.left) / rect.width
  pointerLocal.vx = (nx - pointerLocal.x) * 14
  pointerLocal.x = nx
}

const NOTE_GLYPHS = ['♪', '♫', '♩']

function onSpinBoost() {
  spinPulse.value = 1
  if (boostTimer) clearTimeout(boostTimer)
  boostTimer = window.setTimeout(() => {
    spinPulse.value = 0
  }, 1400)
  for (let i = 0; i < 3; i += 1) {
    const id = ++noteSeq
    const note = {
      id,
      glyph: NOTE_GLYPHS[Math.floor(Math.random() * NOTE_GLYPHS.length)],
      left: 28 + Math.random() * 44,
      delay: i * 160,
    }
    notes.value.push(note)
    window.setTimeout(() => {
      notes.value = notes.value.filter((item) => item.id !== id)
    }, 1800 + note.delay)
  }
}

/* ===== 画布渲染（参考实现 drawLimb / drawParticles / frame 移植，缩放到组件画布） ===== */
let rafId = 0
let lastTime = 0
let turnAngle = 0
let poseIsArabesque = false
let cycleTimer: number | undefined
let disposed = false

interface Particle {
  x: number
  y: number
  r: number
  speedY: number
  phase: number
  alpha: number
}

let particles: Particle[] = []

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** 双段骨骼肢体（肩/髋 → 关节 → 末端，关节圆点收尾） */
function drawLimb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle1: number,
  len1: number,
  angle2: number,
  len2: number,
  width1: number,
  width2: number,
  color: string,
) {
  const x2 = x + Math.sin(angle1) * len1
  const y2 = y + Math.cos(angle1) * len1
  const x3 = x2 + Math.sin(angle1 + angle2) * len2
  const y3 = y2 + Math.cos(angle1 + angle2) * len2

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = color
  ctx.lineWidth = width1
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.lineWidth = width2
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x3, y3)
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x3, y3, width2 * 0.65, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** 蒲公英光尘：上浮 + 侧风摆动 + 绒毛线尾迹 */
function drawParticles(ctx: CanvasRenderingContext2D, particles_: Particle[], w: number, h: number, t: number, windX: number) {
  for (const p of particles_) {
    p.y -= p.speedY * 0.0045
    p.x += windX * 0.0016 + Math.sin(t * 1.4 + p.phase) * 0.0008
    if (p.y < -0.05) {
      p.y = 1.05
      p.x = Math.random()
    }
    if (p.x < -0.05) p.x = 1.05
    if (p.x > 1.05) p.x = -0.05

    const px = p.x * w
    const py = p.y * h
    ctx.save()
    ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(t * 2.5 + p.phase))
    ctx.fillStyle = '#f6b8cc'
    ctx.beginPath()
    ctx.arc(px, py, p.r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(246,184,204,0.55)'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px - windX * 2.2, py + 7)
    ctx.stroke()
    ctx.restore()
  }
}

function renderFrame(now: number) {
  if (disposed) return
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const t = now * 0.001
  const dt = Math.min((now - lastTime) / 1000 || 0.016, 0.05)
  lastTime = now

  ctx.clearRect(0, 0, w, h)

  /* 舞台聚光与地板光晕 */
  const stageX = w / 2
  const stageY = h * 0.82
  const glow = ctx.createRadialGradient(stageX, stageY, 6, stageX, stageY, Math.min(w, h) * 0.42)
  glow.addColorStop(0, 'rgba(240,150,180,0.4)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  /* 侧风：姿态切换风 + 指针局部风 */
  const windX = (pointerLocal.x - 0.5) * 5 + Math.sin(t * 0.9) * 1.6
  drawParticles(ctx, particles, w, h, t, windX)

  /* 姿态插值（指数平滑 + breathe 呼吸项，参考实现） */
  const target = poseIsArabesque ? POSE_ARABESQUE : POSE_IDLE
  const breathe = Math.sin(t * 2.2)
  const smooth = 1 - Math.exp(-dt * 9)

  /* 跳舞期的持续律动项（幅度远大于待机呼吸：重心侧移 + 弹跳 + 挥臂 + 裙摆扑动，避免姿态到位后僵住） */
  const dancing = poseIsArabesque
  const groove = dancing ? Math.sin(t * 3.1) : breathe * 0.3
  const grooveFast = dancing ? Math.sin(t * 5.2) : 0
  const bounce = dancing ? -Math.abs(Math.sin(t * 3.1)) * 12 : breathe * 4
  const hipSway = dancing ? Math.sin(t * 1.55) * 9 : 0

  state.torsoTilt = lerp(state.torsoTilt, target.torsoTilt + groove * 0.09, smooth)
  state.hipY = lerp(state.hipY, target.hipY + bounce, smooth * 1.4)
  state.headTilt = lerp(state.headTilt, target.headTilt + groove * 0.16, smooth)
  state.leftArm[0] = lerp(state.leftArm[0], target.leftArm[0] + groove * 0.28, smooth)
  state.leftArm[1] = lerp(state.leftArm[1], target.leftArm[1] - grooveFast * 0.3, smooth)
  state.rightArm[0] = lerp(state.rightArm[0], target.rightArm[0] - groove * 0.28, smooth)
  state.rightArm[1] = lerp(state.rightArm[1], target.rightArm[1] + grooveFast * 0.3, smooth)
  state.leftLeg[0] = lerp(state.leftLeg[0], target.leftLeg[0] + groove * 0.06, smooth)
  state.leftLeg[1] = lerp(state.leftLeg[1], target.leftLeg[1] - grooveFast * 0.1, smooth)
  state.rightLeg[0] = lerp(state.rightLeg[0], target.rightLeg[0] + groove * 0.05, smooth)
  state.rightLeg[1] = lerp(state.rightLeg[1], target.rightLeg[1] + groove * 0.12, smooth)
  state.skirtSpread = lerp(state.skirtSpread, target.skirtSpread + Math.abs(groove) * 0.22 + Math.abs(grooveFast) * 0.06, smooth)

  /* 重心水平侧移（舞蹈律动的核心：hips 左右移动，全身跟随） */
  const hipSwayX = hipSway

  /* 旋转脉冲衰减 + 足尖旋转累计角（深度随 cos(turn) 翻面缩放） */
  spinPulse.value = Math.max(0, spinPulse.value - dt * 0.9)
  const spinSpeed = target.spinBoost * 1.6 + spinPulse.value * 7.5
  turnAngle += spinSpeed * dt
  const depthScaleRaw = Math.cos(turnAngle)
  const depthScale = depthScaleRaw >= 0 ? Math.max(0.45, depthScaleRaw) : -Math.max(0.45, -depthScaleRaw)

  const bodyColor = '#e8899f'   // 人物主色：参考图暖粉（增强对比）
  const tutuColor = 'rgba(246,150,170,0.92)'
  const ribbonColor = '#57b7ec'

  /* 全身定位：以地面点为锚 + 整体缩放因子 k（全身约 190 单位，画布高度按 210 单位留余量，确保头顶不被裁切） */
  const groundY = h * 0.9
  const k = h / 210

  /* 地面影子（屏幕坐标绘制，随 hipY 缩放：跳起时影子收窄变淡） */
  const shadowScale = Math.max(0.35, 1 + state.hipY / 110)
  ctx.save()
  ctx.translate(stageX, groundY)
  ctx.scale(shadowScale, 0.22 * shadowScale)
  ctx.fillStyle = 'rgba(60,30,45,0.4)'
  ctx.beginPath()
  ctx.arc(0, 0, w * 0.26, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  /* 舞者（以髋关节为原点，地面锚定 + 整体缩放 + 旋转翻面） */
  ctx.save()
  ctx.translate(stageX + hipSwayX, groundY - 96 * k + state.hipY)
  ctx.scale(k * depthScale, k)

  /* 双腿（后腿先画） */
  drawLimb(ctx, -8, 4, state.leftLeg[0], 46, state.leftLeg[1], 46, 9, 6, bodyColor)
  drawLimb(ctx, 8, 4, state.rightLeg[0], 46, state.rightLeg[1], 46, 9, 6, bodyColor)

  /* 躯干（含裙 / 飘带 / 双臂 / 头部，随 torsoTilt 旋转） */
  ctx.save()
  ctx.rotate(state.torsoTilt)

  /* 芭蕾纱裙（Tutu）：随 skirtSpread 展开与风偏移变形 */
  const spread = 40 * state.skirtSpread
  ctx.fillStyle = tutuColor
  ctx.strokeStyle = 'rgba(230,110,140,0.85)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-13, -4)
  ctx.quadraticCurveTo(-spread, 12 + windX * 2 + grooveFast * 3, -spread * 1.15, 20)
  ctx.quadraticCurveTo(0, 27 + grooveFast * 2, spread * 1.15, 20)
  ctx.quadraticCurveTo(spread, 12 + windX * 2 + grooveFast * 3, 13, -4)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  /* 躯干 */
  ctx.fillStyle = bodyColor
  ctx.strokeStyle = 'rgba(178,74,104,0.9)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.roundRect(-11, -52, 22, 58, 11)
  ctx.fill()
  ctx.stroke()

  /* 飘带（quadraticCurve 随风流） */
  ctx.strokeStyle = ribbonColor
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(0, -44)
  ctx.quadraticCurveTo(-20 - windX * 3.2 - groove * 6, -30 + Math.sin(t * 4) * 10, -40 - windX * 5.5 - groove * 10, -10 + Math.cos(t * 3.5) * 16)
  ctx.stroke()

  /* 双臂 */
  drawLimb(ctx, -11, -44, state.leftArm[0], 34, state.leftArm[1], 32, 5.5, 4, bodyColor)
  drawLimb(ctx, 11, -44, state.rightArm[0], 34, state.rightArm[1], 32, 5.5, 4, bodyColor)

  /* 头部与丸子头 */
  ctx.save()
  ctx.translate(0, -64)
  ctx.rotate(state.headTilt)
  ctx.fillStyle = bodyColor
  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-5, -13, 6, 0, Math.PI * 2)
  ctx.fill()

  /* 光环微饰 */
  ctx.strokeStyle = ribbonColor
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, 17, -0.5, 1.2)
  ctx.stroke()

  ctx.restore()
  ctx.restore()
  ctx.restore()

  rafId = requestAnimationFrame(renderFrame)
}

function resizeCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  const ctx = canvas.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
}

/* 等待场景编排：呼吸待机 ↔ 阿拉贝斯克 周期切换 */
let standTimer: number | undefined
let danceTimer: number | undefined

function scheduleStand() {
  standTimer = window.setTimeout(() => {
    poseIsArabesque = true
    danceTimer = window.setTimeout(scheduleStand, 2600)
  }, 1600)
}

onMounted(() => {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  particles = Array.from({ length: 26 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.2,
    speedY: 0.08 + Math.random() * 0.22,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.65,
  }))

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    /* 静态姿态：直接摆出阿拉贝斯克一帧，不启动 RAF */
    poseIsArabesque = true
    Object.assign(state, {
      torsoTilt: POSE_ARABESQUE.torsoTilt,
      hipY: POSE_ARABESQUE.hipY,
      headTilt: POSE_ARABESQUE.headTilt,
      leftArm: [...POSE_ARABESQUE.leftArm] as [number, number],
      rightArm: [...POSE_ARABESQUE.rightArm] as [number, number],
      leftLeg: [...POSE_ARABESQUE.leftLeg] as [number, number],
      rightLeg: [...POSE_ARABESQUE.rightLeg] as [number, number],
      skirtSpread: POSE_ARABESQUE.skirtSpread,
    })
    renderFrame(performance.now())
    disposed = false
    /* 静态模式下不进入 RAF 循环与周期编排 */
    return
  }
  scheduleStand()
  lastTime = performance.now()
  rafId = requestAnimationFrame(renderFrame)
})

onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resizeCanvas)
  if (standTimer) clearTimeout(standTimer)
  if (danceTimer) clearTimeout(danceTimer)
  if (boostTimer) clearTimeout(boostTimer)
})
</script>

<style lang="scss" scoped src="./index.scss"></style>
