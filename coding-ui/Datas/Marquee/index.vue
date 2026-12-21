<!--
  业务说明：coding-ui · Datas【跑马灯】组件（Marquee）
  - 两种形态经 type 切换：
    · bar（默认）：站点横向滚动公告屏——版心 1024px 居中，高 48px；主题色淡洗染屏面 +
      主题色走字，左侧广播指示灯呼吸闪烁；messages 串接无缝循环滚动
    · board：站点维护公告海报——多彩描边外框 + 白色衬边 + 主题色板面 +
      活页内容纸 + 手绘装饰（眼睛）
  - 外观：全部艺术色经组件 Token 取自主题 Token（--primary / --primary-bg / --senro-notice-* /
    --senro-marquee-* 等），浅色 / 深色 / 特色主题切换自动联动换肤，无恒定硬编码业务色
  - 滚动方式（bar）：自动轮播——全部消息以分隔符串接，无缝循环滚动（内容复制两份 +
    translateX(-50%) 技巧），时长按内容宽度与 speed（px/s）动态计算；悬停暂停阅读，移出续播
  - 关闭：closable（默认 true）渲染关闭钮；点击后记录当日日期到 localStorage（按 dismissKey 归档），
    **当日不再显示**（跨天自动恢复），同时派发 close 事件供业务侧联动
  - 补充约定：
    · prefers-reduced-motion：走字 / 眨眼动画关闭，静态展示
    · localStorage 不可用（隐私模式 / 配额满）时降级为「仅本次会话内不显示」，不抛错

  ========== 使用示例 ==========
  公告屏（bar，默认）：
  <SeedMarquee
    :messages="['欢迎使用本站', '新功能已上线']"
    dismiss-key="senro:<project>:home-marquee:v1"
    speed="48"
    @close="onMarqueeClose"
  />
  公告海报（board）：
  <SeedMarquee
    type="board"
    title="关于系统升级维护通知"
    :content="noticeContent"
    @close="onNoticeClose"
  />
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedMarquee' })

const props = withDefaults(
  defineProps<{
    /** 形态：bar 横向滚动公告屏（默认）/ board 公告海报 */
    type?: 'bar' | 'board'
    /** 轮播消息清单（bar 形态；以分隔符串接后无缝循环滚动；空数组时整屏不渲染） */
    messages?: string[]
    /** 走字速度（px / 秒，bar 形态） */
    speed?: number
    /** 公告名称（board 形态，板面大标题） */
    title?: string
    /** 公告内容（board 形态，\n 分段渲染进活页纸） */
    content?: string
    /** 署名（board 形态，活页纸底部；缺省不渲染） */
    signName?: string
    /** 日期（board 形态，活页纸底部；缺省不渲染） */
    signDate?: string
    /** 板面宽度（board 形态，CSS 值） */
    width?: string
    /** 是否可关闭（渲染关闭钮；关闭当日不再显示） */
    closable?: boolean
    /**
     * 关闭记录的 localStorage 归档键（**项目级必填**，避免多站共键串关闭状态）
     * - 空字符串：不写 localStorage，仅本次会话内隐藏
     */
    dismissKey?: string
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    type: 'bar',
    messages: () => [],
    speed: 48,
    title: '',
    content: '',
    signName: '',
    signDate: '',
    width: '320px',
    closable: true,
    dismissKey: '',
    ariaLabel: '滚动公告屏',
  },
)

const emit = defineEmits<{
  /** 点击关闭钮（组件内部已记录当日不再显示；事件供业务侧联动） */
  close: []
}>()

/* ===== 显隐：当日关闭记录（localStorage，跨天自动恢复；存储不可用降级为会话内隐藏） ===== */
const visible = ref(true)

/** 本地日期串（YYYY-MM-DD，取本地时区；跨天边界以用户本地日历为准） */
function todayStamp(): string {
  const now = new Date()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function readDismissedDate(): string | null {
  if (!props.dismissKey) return null
  try {
    return window.localStorage.getItem(props.dismissKey)
  } catch {
    return null
  }
}

function persistDismissal(): void {
  if (!props.dismissKey) return
  try {
    window.localStorage.setItem(props.dismissKey, todayStamp())
  } catch {
    /* 存储不可用：静默降级为仅本次会话内隐藏 */
  }
}

function evaluateVisibility(): void {
  visible.value = readDismissedDate() !== todayStamp()
}

function handleClose(): void {
  persistDismissal()
  visible.value = false
  emit('close')
}

onMounted(evaluateVisibility)

/** dismissKey 变化（业务复用组件挂不同公告）时重评显隐 */
watch(
  () => props.dismissKey,
  () => evaluateVisibility(),
)

/* ===== 走字时长：按内容半宽 / speed 动态计算（无缝循环 = 平移一个内容组宽度） ===== */
const trackRef = ref<HTMLElement | null>(null)
const loopDuration = ref(0)
let resizeObserver: ResizeObserver | null = null

/** 消息串接（空消息滤除；屏面为空时也不渲染走字动画） */
const displayMessages = computed(() => props.messages.map((msg) => msg.trim()).filter(Boolean))

const trackStyle = computed(() =>
  loopDuration.value > 0
    ? { '--senro-marquee-duration': `${loopDuration.value}s` }
    : undefined,
)

function measureTrack(): void {
  const track = trackRef.value
  if (!track) return
  const halfWidth = track.scrollWidth / 2
  const speed = props.speed > 0 ? props.speed : 48
  loopDuration.value = halfWidth > 0 ? halfWidth / speed : 0
}

onMounted(() => {
  nextTick(measureTrack)
  /* 内容宽度随视口字体变化时重算（ResizeObserver 兜底，观察销毁于卸载前） */
  if (trackRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => measureTrack())
    resizeObserver.observe(trackRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => props.messages,
  () => nextTick(measureTrack),
  { deep: true },
)

/* ===== board 形态：公告内容分段 ===== */

/** 公告内容分段（空行滤除） */
const contentLines = computed(() =>
  props.content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean),
)

/* ===== board 形态：手绘眼睛动效（瞳孔跟随鼠标方向 + 定时眨眼） ===== */
const eyesRef = ref<HTMLElement | null>(null)
/** 瞳孔相对眼眶中心的最大位移（px） */
const PUPIL_MAX_SHIFT = 3.5
let pointerFrame = 0
let latestPointer: { x: number, y: number } | null = null
let reduceMotionQuery: MediaQueryList | null = null

function applyPupilShift() {
  pointerFrame = 0
  if (!eyesRef.value || !latestPointer) return
  const eyes = eyesRef.value.querySelectorAll<HTMLElement>('.senro-notice-board__eye')
  eyes.forEach((eye) => {
    const rect = eye.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const dx = latestPointer!.x - (rect.left + rect.width / 2)
    const dy = latestPointer!.y - (rect.top + rect.height / 2)
    const distance = Math.hypot(dx, dy) || 1
    const ratio = Math.min(distance, 600) / 600
    const shiftX = Math.max(-PUPIL_MAX_SHIFT, Math.min(PUPIL_MAX_SHIFT, (dx / distance) * PUPIL_MAX_SHIFT * ratio))
    const shiftY = Math.max(-PUPIL_MAX_SHIFT, Math.min(PUPIL_MAX_SHIFT, (dy / distance) * PUPIL_MAX_SHIFT * ratio))
    eye.style.setProperty('--eye-pupil-x', `${shiftX.toFixed(2)}px`)
    eye.style.setProperty('--eye-pupil-y', `${shiftY.toFixed(2)}px`)
  })
}

function handlePointerMove(event: PointerEvent) {
  latestPointer = { x: event.clientX, y: event.clientY }
  if (reduceMotionQuery?.matches) return
  if (!pointerFrame) pointerFrame = requestAnimationFrame(applyPupilShift)
}

onMounted(() => {
  reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', handlePointerMove)
  if (pointerFrame) cancelAnimationFrame(pointerFrame)
  pointerFrame = 0
})
</script>

<template>
  <!-- board 形态：公告海报（推荐外层配 Transition name="notice-board-pop"） -->
  <Transition v-if="type === 'board'" name="notice-board-pop">
    <article
      v-if="visible"
      class="senro-notice-board"
      :style="{ '--nb-width': width }"
      :aria-label="ariaLabel"
    >
      <!-- 关闭钮：白色圆钮压在多彩外框右上角 -->
      <button
        v-if="closable"
        type="button"
        class="senro-notice-board__close"
        aria-label="关闭公告"
        @click="handleClose"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <!-- 手绘装饰：左上外框眼睛 -->
      <span ref="eyesRef" class="senro-notice-board__eyes" aria-hidden="true">
        <span class="senro-notice-board__eye"><i /></span>
        <span class="senro-notice-board__eye"><i /></span>
      </span>

      <!-- 板面主体：多彩描边（渐变条） → 白色衬边 → 主题色板面 -->
      <div class="senro-notice-board__frame">
        <div class="senro-notice-board__mat">
          <div class="senro-notice-board__face">
            <h3 class="senro-notice-board__title">{{ title }}</h3>

            <!-- 活页内容纸（贴白纸质感） -->
            <div class="senro-notice-board__paper">
              <div class="senro-notice-board__paper-body">
                <p v-for="(line, index) in contentLines" :key="index" class="senro-notice-board__line">{{ line }}</p>
                <div v-if="signName || signDate" class="senro-notice-board__sign">
                  <p v-if="signName">{{ signName }}</p>
                  <p v-if="signDate">{{ signDate }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  </Transition>

  <!-- bar 形态：横向滚动公告屏 -->
  <div v-else-if="visible && displayMessages.length" class="senro-marquee" role="status" :aria-label="ariaLabel">
    <div class="senro-marquee__frame">
      <!-- 广播指示灯：呼吸闪烁 -->
      <span class="senro-marquee__lamp" aria-hidden="true" />

      <!-- 走字视口：内容复制两份 + translateX(-50%) 无缝循环 -->
      <div class="senro-marquee__viewport">
        <div ref="trackRef" class="senro-marquee__track" :style="trackStyle">
          <span v-for="copy in 2" :key="copy" class="senro-marquee__group" :aria-hidden="copy === 2">
            <span v-for="(msg, index) in displayMessages" :key="index" class="senro-marquee__item">
              {{ msg }}
              <i class="senro-marquee__sep" aria-hidden="true">◆</i>
            </span>
          </span>
        </div>
      </div>

      <!-- 关闭钮：当日不再显示 -->
      <button
        v-if="closable"
        type="button"
        class="senro-marquee__close"
        aria-label="关闭滚动公告（今日不再显示）"
        @click="handleClose"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
