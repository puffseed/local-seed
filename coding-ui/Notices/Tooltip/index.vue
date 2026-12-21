<!--
  业务说明：coding-ui · 全局【文字提示】组件
  - 业务参考 Element Plus Tooltip：悬停 / 点击 / 聚焦触发，12 向定位 + 箭头
  - 方位（与图示一致；左/右族的上·下按气泡视觉落点：上=偏上、下=偏下）：
      上左 top-left / 上边 top / 上右 top-right
      下左 bottom-left / 下边 bottom / 下右 bottom-right
      左上 left-top / 左边 left / 左下 left-bottom
      右上 right-top / 右边 right / 右下 right-bottom
  - 浮层 Teleport 至 body 并以 fixed 定位（按触发元素 getBoundingClientRect 计算，
    滚动 / 缩放时跟随重算），避免被 overflow 滚动容器（如侧边栏）裁切
  - 能力：dark / light 两种风格、可选标题行（title，加粗大字 + 正文两段式气泡）、
    显示延迟、自定义最大宽度、禁用开关；
    interactive（默认开启）气泡可悬停进入——离开触发元素后短暂缓冲期内移入气泡不消失，
    需要复制气泡文案等场景直接把鼠标移进气泡即可
  - 视口：按方位约束可用宽度，显示后钳制 left/top，避免移动端超出屏幕被裁切
  - 约定：内容通过 content 属性传入，默认插槽为触发元素；样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedTooltip content="点击查看原图" placement="bottom">
    <button type="button">查看</button>
  </SeedTooltip>
  <SeedTooltip content="上传历史记录" placement="top-left">
    <SeedButton … />
  </SeedTooltip>
-->
<script lang="ts">
export type { TooltipPlacement, TooltipTrigger, TooltipEffect } from './types'
</script>

<script setup lang="ts">
import type { TooltipPlacement, TooltipTrigger, TooltipEffect } from './types'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedTooltip' })




const props = withDefaults(
  defineProps<{
    /** 提示内容 */
    content?: string
    /** 气泡标题行（加粗大字，与正文构成两段式气泡；缺省仅正文） */
    title?: string
    /** 提示位置（12 向，默认上边） */
    placement?: TooltipPlacement
    /** 触发方式 */
    trigger?: TooltipTrigger
    /** 是否显示箭头 */
    showArrow?: boolean
    /** 提示风格 */
    effect?: TooltipEffect
    /** 最大宽度（CSS 值） */
    maxWidth?: string
    /** 显示延迟（ms） */
    delay?: number
    /** 禁用提示 */
    disabled?: boolean
    /** 浮层与触发元素的间距（px，默认 8；需要气泡紧贴触发元素时可传 0） */
    gap?: number
    /** 浮层层级（弹窗等高层遮罩内使用时需高于遮罩层级，默认 1500） */
    zIndex?: number
    /** 气泡是否可悬停进入（默认 true：离开触发元素后移入气泡不消失，可复制文案） */
    interactive?: boolean
  }>(),
  {
    content: '',
    title: '',
    placement: 'top',
    trigger: 'hover',
    showArrow: true,
    effect: 'dark',
    maxWidth: '280px',
    delay: 120,
    disabled: false,
    gap: 8,
    zIndex: 1500,
    interactive: true,
  },
)

const emit = defineEmits<{
  /** 提示显示 */
  show: []
  /** 提示隐藏 */
  hide: []
}>()

const visible = ref(false)
/** 触发元素容器（用于计算浮层定位与判定点击是否落在组件内部） */
const wrapperRef = ref<HTMLElement | null>(null)
/** 浮层节点（钳制视口边界用） */
const popupRef = ref<HTMLElement | null>(null)
/** 点击触发时：外部点击关闭 */
let delayTimer: ReturnType<typeof setTimeout> | undefined
/** interactive 桥接：离开触发元素后的隐藏缓冲计时器（移入气泡内即取消） */
let hideTimer: ReturnType<typeof setTimeout> | undefined
/** 触发元素 → 气泡的移动缓冲时长（须覆盖跨越 gap 间隙的耗时） */
const HIDE_BUFFER_MS = 160

function clearHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = undefined
  }
}

/** 浮层 fixed 定位样式（由触发元素实时矩形计算） */
const popupStyle = ref<Record<string, string>>({})
/** 内容最大宽度（随可用视口空间动态收紧） */
const contentMaxWidth = ref(props.maxWidth)

const EDGE = 8

/** 主轴方向（用于收紧可用宽度） */
function placementAxis(placement: TooltipPlacement): 'top' | 'bottom' | 'left' | 'right' {
  if (placement.startsWith('top')) return 'top'
  if (placement.startsWith('bottom')) return 'bottom'
  if (placement.startsWith('left')) return 'left'
  return 'right'
}

/** 按方位收紧可用宽度，避免长文案超出视口被截断 */
function resolveSpaceCap(rect: DOMRect, gap: number, vw: number, placement: TooltipPlacement): number {
  const axis = placementAxis(placement)
  if (axis === 'right') {
    return Math.max(140, vw - rect.right - gap - EDGE)
  }
  if (axis === 'left') {
    return Math.max(140, rect.left - gap - EDGE)
  }
  // 上 / 下：按对齐方式估算横向可用空间
  if (placement.endsWith('-left')) {
    return Math.max(140, vw - rect.left - EDGE)
  }
  if (placement.endsWith('-right')) {
    return Math.max(140, rect.right - EDGE)
  }
  // 居中：两侧取较小一侧 ×2，再封顶视口
  const leftRoom = rect.left + rect.width / 2 - EDGE
  const rightRoom = vw - (rect.left + rect.width / 2) - EDGE
  return Math.min(
    vw - EDGE * 2,
    Math.max(140, Math.min(leftRoom, rightRoom) * 2, Math.min(vw - EDGE * 2, Math.max(leftRoom, rightRoom))),
  )
}

/** 12 向锚点 + transform（相对触发元素矩形） */
function resolveAnchorStyle(
  rect: DOMRect,
  gap: number,
  placement: TooltipPlacement,
): { top: number; left: number; transform: string } {
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2

  switch (placement) {
    /* ===== 上 ===== */
    case 'top':
      return { top: rect.top - gap, left: cx, transform: 'translate(-50%, -100%)' }
    case 'top-left':
      return { top: rect.top - gap, left: rect.left, transform: 'translate(0, -100%)' }
    case 'top-right':
      return { top: rect.top - gap, left: rect.right, transform: 'translate(-100%, -100%)' }

    /* ===== 下 ===== */
    case 'bottom':
      return { top: rect.bottom + gap, left: cx, transform: 'translate(-50%, 0)' }
    case 'bottom-left':
      return { top: rect.bottom + gap, left: rect.left, transform: 'translate(0, 0)' }
    case 'bottom-right':
      return { top: rect.bottom + gap, left: rect.right, transform: 'translate(-100%, 0)' }

    /* ===== 左 =====
       左上：气泡偏上（底边贴触发底）/ 左下：气泡偏下（顶边贴触发顶） */
    case 'left':
      return { top: cy, left: rect.left - gap, transform: 'translate(-100%, -50%)' }
    case 'left-top':
      return { top: rect.bottom, left: rect.left - gap, transform: 'translate(-100%, -100%)' }
    case 'left-bottom':
      return { top: rect.top, left: rect.left - gap, transform: 'translate(-100%, 0)' }

    /* ===== 右 =====
       右上：气泡偏上（底边贴触发底）/ 右下：气泡偏下（顶边贴触发顶） */
    case 'right':
      return { top: cy, left: rect.right + gap, transform: 'translate(0, -50%)' }
    case 'right-top':
      return { top: rect.bottom, left: rect.right + gap, transform: 'translate(0, -100%)' }
    case 'right-bottom':
      return { top: rect.top, left: rect.right + gap, transform: 'translate(0, 0)' }
  }
}

/** 依据触发元素矩形 + 方位计算浮层 fixed 定位（Teleport 后挂 body，不受滚动容器裁切） */
function updatePosition() {
  const wrapper = wrapperRef.value
  if (!wrapper) return
  const rect = wrapper.getBoundingClientRect()
  const gap = props.gap
  const vw = window.innerWidth
  const placement = props.placement

  const spaceCap = resolveSpaceCap(rect, gap, vw, placement)
  contentMaxWidth.value = `min(${Math.floor(spaceCap)}px, ${props.maxWidth})`

  const anchor = resolveAnchorStyle(rect, gap, placement)
  popupStyle.value = {
    position: 'fixed',
    zIndex: String(props.zIndex ?? 1500),
    top: `${anchor.top}px`,
    left: `${anchor.left}px`,
    transform: anchor.transform,
  }

  // puffseed：下一帧按实际渲染尺寸钳制进视口（移动端长文案换行后高度也会溢出）
  void nextTick(() => clampToViewport())
}

/** 将已渲染浮层平移进视口内，保留完整文案可见 */
function clampToViewport() {
  const el = popupRef.value
  if (!el || !visible.value) return
  const box = el.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  let dx = 0
  let dy = 0
  if (box.right > vw - EDGE) dx = vw - EDGE - box.right
  if (box.left + dx < EDGE) dx = EDGE - box.left
  if (box.bottom > vh - EDGE) dy = vh - EDGE - box.bottom
  if (box.top + dy < EDGE) dy = EDGE - box.top
  if (!dx && !dy) return

  const prev = popupStyle.value
  const left = Number.parseFloat(String(prev.left ?? '0')) || 0
  const top = Number.parseFloat(String(prev.top ?? '0')) || 0
  popupStyle.value = {
    ...prev,
    left: `${left + dx}px`,
    top: `${top + dy}px`,
  }
}

/** 浮层显示期间跟随滚动 / 缩放重算定位 */
watch(visible, (value) => {
  if (value) {
    updatePosition()
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
  } else {
    window.removeEventListener('scroll', updatePosition, true)
    window.removeEventListener('resize', updatePosition)
  }
})

/** 是否有可展示的内容 */
const hasContent = computed(() => Boolean(props.content) && !props.disabled)

/** 内容被清空（如展开态传空串收起 Tooltip）或被禁用时，同步收起已显示的浮层 */
watch(hasContent, (value) => {
  if (!value && visible.value) visible.value = false
})

/** 展示提示 */
function show() {
  if (!hasContent.value) return
  if (delayTimer) {
    clearTimeout(delayTimer)
    delayTimer = undefined
  }
  visible.value = true
  emit('show')
}

/** 隐藏提示 */
function hide() {
  if (delayTimer) {
    clearTimeout(delayTimer)
    delayTimer = undefined
  }
  clearHideTimer()
  visible.value = false
  emit('hide')
}

/** 悬停进入：延迟展示 */
function handleMouseEnter() {
  if (props.trigger !== 'hover') return
  if (!hasContent.value) return
  clearHideTimer()
  if (props.delay > 0) {
    delayTimer = setTimeout(show, props.delay)
  } else {
    show()
  }
}

/** 悬停离开：interactive 时进入缓冲期（移入气泡即取消），否则立即隐藏 */
function handleMouseLeave() {
  if (props.trigger !== 'hover') return
  if (props.interactive && visible.value) {
    clearHideTimer()
    hideTimer = setTimeout(hide, HIDE_BUFFER_MS)
  } else {
    hide()
  }
}

/** 鼠标移入气泡：取消隐藏缓冲，气泡保持显示（可复制文案等） */
function handlePopupMouseEnter() {
  if (props.trigger !== 'hover' || !props.interactive) return
  clearHideTimer()
}

/** 鼠标移出气泡：隐藏 */
function handlePopupMouseLeave() {
  if (props.trigger !== 'hover' || !props.interactive) return
  hide()
}

/** 键盘聚焦：展示 */
function handleFocusIn() {
  if (props.trigger !== 'focus') return
  show()
}

/** 键盘失焦：隐藏 */
function handleFocusOut() {
  if (props.trigger !== 'focus') return
  hide()
}

/** 业务主动控制：状态切换 / 触发元素移位等场景需要立即收起气泡（如展开/收起侧边栏） */
defineExpose({ show, hide })

/** 点击切换（触屏等效入口） */
function handleClick() {
  if (props.trigger !== 'click') return
  visible.value ? hide() : show()
}

/** 文档点击：关闭点击态提示（点击落在组件内部时忽略） */
function handleDocClick(event: MouseEvent) {
  if (props.trigger !== 'click') return
  const target = event.target as Node | null
  if (target && wrapperRef.value?.contains(target)) return
  if (target && popupRef.value?.contains(target)) return
  hide()
}

// 触屏端点击后关闭：注册在捕获阶段，避免被触发元素自身的事件拦截
onMounted(() => {
  document.addEventListener('click', handleDocClick, true)
})

onBeforeUnmount(() => {
  // puffseed：触发元素卸载时同步收起浮层——手风琴折叠分组 / 页签切换等场景会把
  // 处于显示态的触发元素连同组件一起卸载，若不移除，Teleport 到 body 的浮层会成为
  // 「孤儿气泡」永久残留并叠在后续内容上（视觉上即悬浮框被遮挡）
  visible.value = false
  document.removeEventListener('click', handleDocClick, true)
  window.removeEventListener('scroll', updatePosition, true)
  window.removeEventListener('resize', updatePosition)
  if (delayTimer) clearTimeout(delayTimer)
  clearHideTimer()
})
</script>

<template>
  <span
    ref="wrapperRef"
    class="senro-tooltip__wrapper"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @focusin="handleFocusIn"
    @focusout="handleFocusOut"
    @click="handleClick"
  >
    <slot />
    <!-- 浮层 Teleport 至 body：fixed 定位跟随触发元素，规避 overflow 滚动容器裁切 -->
    <Teleport to="body">
      <span
        v-if="visible && hasContent"
        ref="popupRef"
        class="senro-tooltip__popup"
        :class="[
          `senro-tooltip__popup--${placement}`,
          `senro-tooltip__popup--${effect}`,
          { 'senro-tooltip__popup--non-interactive': !interactive },
        ]"
        :style="popupStyle"
        role="tooltip"
        @mouseenter="handlePopupMouseEnter"
        @mouseleave="handlePopupMouseLeave"
      >
        <span v-if="showArrow" class="senro-tooltip__arrow" aria-hidden="true" />
        <span class="senro-tooltip__content" :style="{ maxWidth: contentMaxWidth }">
          <span v-if="title" class="senro-tooltip__title">{{ title }}</span>
          <span class="senro-tooltip__body">{{ content }}</span>
        </span>
      </span>
    </Teleport>
  </span>
</template>

<style lang="scss" scoped src="./index.scss"></style>
