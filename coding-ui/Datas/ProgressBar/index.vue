<!--
  业务说明：coding-ui · 全局【进度条】组件
  - 形态 type：line 线形（默认）/ circle 环形 / dashboard 仪表盘
  - 线形：默认百分比外置右侧；text-inside 百分比内显于填充条右缘
  - 能力：status 语义色 · color 自定义色 · striped 条纹（仅 line）· stroke-width / width
  - 约定：modelValue 为 0–100；环形 / 仪表盘中心展示百分比

  ========== 使用示例 ==========
  <seed-progress-bar :model-value="50" />
  <seed-progress-bar :model-value="70" text-inside status="primary" />
  <seed-progress-bar :model-value="75" striped />
  <seed-progress-bar type="circle" :model-value="25" />
  <seed-progress-bar type="dashboard" :model-value="10" status="exception" />
-->
<script lang="ts">
export type { ProgressType, ProgressStatus } from './types'
</script>

<script setup lang="ts">
import type { ProgressType, ProgressStatus } from './types'
import { computed } from 'vue'

defineOptions({ name: 'SeedProgressBar' })


const props = withDefaults(
  defineProps<{
    /** 进度百分比（0–100） */
    modelValue?: number
    /** 形态：line / circle / dashboard */
    type?: ProgressType
    /** 线形：百分比显示在填充条内部 */
    textInside?: boolean
    /** 是否显示百分比文案（默认 true） */
    showText?: boolean
    /** 状态色 */
    status?: ProgressStatus
    /**
     * 描边 / 条高度（px）
     * - line 默认 6；text-inside 默认 18
     * - circle / dashboard 默认 6
     */
    strokeWidth?: number
    /** 环形 / 仪表盘外径（px，默认 126） */
    width?: number
    /** 自定义色值（覆盖 status） */
    color?: string
    /** 线形条纹动画（仅 type=line） */
    striped?: boolean
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    modelValue: 0,
    type: 'line',
    textInside: false,
    showText: true,
    status: 'primary',
    strokeWidth: undefined,
    width: 126,
    color: '',
    striped: false,
    ariaLabel: '进度',
  },
)

const percent = computed(() => Math.min(100, Math.max(0, Number(props.modelValue) || 0)))

const percentText = computed(() => `${Math.round(percent.value)}%`)

/** 线形内显时抬高默认高度 */
const resolvedStrokeWidth = computed(() => {
  if (props.strokeWidth != null) return Math.max(1, props.strokeWidth)
  if (props.type === 'line' && props.textInside) return 18
  return 6
})

const effectiveColor = computed(() => {
  if (props.color) return props.color
  if (props.status === 'success') return 'var(--success)'
  if (props.status === 'warning') return 'var(--warning)'
  if (props.status === 'exception') return 'var(--error)'
  if (percent.value <= 0 && props.type === 'line') return 'var(--secondary-text)'
  return 'var(--primary)'
})

const rootStyle = computed(() => ({
  '--senro-progress-color': effectiveColor.value,
}))

const lineBarStyle = computed(() => ({
  width: `${percent.value}%`,
  height: `${resolvedStrokeWidth.value}px`,
}))

const trackHeightStyle = computed(() => ({
  height: `${resolvedStrokeWidth.value}px`,
}))

/** 环形 / 仪表盘几何 */
const svgSize = computed(() => Math.max(40, props.width))

const relativeStroke = computed(() => {
  const max = Math.floor(svgSize.value / 2) - 1
  return Math.min(resolvedStrokeWidth.value, max)
})

const radius = computed(() => (svgSize.value - relativeStroke.value) / 2)

const perimeter = computed(() => 2 * Math.PI * radius.value)

/** dashboard 开口约 90° → 有效弧 270°（0.75） */
const rate = computed(() => (props.type === 'dashboard' ? 0.75 : 1))

const strokeDasharray = computed(() => {
  const full = perimeter.value
  const active = full * rate.value
  return `${active}px ${full}px`
})

const strokeDashoffset = computed(() => {
  const active = perimeter.value * rate.value
  return `${active * (1 - percent.value / 100)}px`
})

/** circle 从 12 点起；dashboard 开口朝下，自左下沿弧前进 */
const svgRotate = computed(() => (props.type === 'dashboard' ? '-210deg' : '-90deg'))

const circleViewBox = computed(() => `0 0 ${svgSize.value} ${svgSize.value}`)
</script>

<template>
  <!-- 线形 -->
  <div
    v-if="type === 'line'"
    class="senro-progress senro-progress--line"
    :class="{
      'senro-progress--text-inside': textInside,
      'senro-progress--with-text': showText && !textInside,
    }"
    :style="rootStyle"
  >
    <div
      class="senro-progress__track"
      :class="{ 'senro-progress__track--striped': striped }"
      :style="trackHeightStyle"
      role="progressbar"
      :aria-label="ariaLabel"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="Math.round(percent)"
    >
      <div class="senro-progress__bar" :style="lineBarStyle">
        <span
          v-if="showText && textInside && percent > 0"
          class="senro-progress__text senro-progress__text--inside"
        >{{ percentText }}</span>
      </div>
    </div>
    <span
      v-if="showText && !textInside"
      class="senro-progress__text senro-progress__text--outside"
    >{{ percentText }}</span>
  </div>

  <!-- 环形 / 仪表盘 -->
  <div
    v-else
    class="senro-progress senro-progress--circle"
    :class="{ 'senro-progress--dashboard': type === 'dashboard' }"
    :style="{ ...rootStyle, width: `${svgSize}px`, height: `${svgSize}px` }"
    role="progressbar"
    :aria-label="ariaLabel"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="Math.round(percent)"
  >
    <svg
      class="senro-progress__svg"
      :viewBox="circleViewBox"
      :width="svgSize"
      :height="svgSize"
      aria-hidden="true"
    >
      <circle
        class="senro-progress__circle-track"
        :cx="svgSize / 2"
        :cy="svgSize / 2"
        :r="radius"
        fill="none"
        :stroke-width="relativeStroke"
        :style="{
          strokeDasharray,
          transform: `rotate(${svgRotate})`,
          transformOrigin: 'center',
        }"
      />
      <circle
        class="senro-progress__circle-path"
        :cx="svgSize / 2"
        :cy="svgSize / 2"
        :r="radius"
        fill="none"
        :stroke-width="relativeStroke"
        stroke-linecap="round"
        :style="{
          strokeDasharray,
          strokeDashoffset,
          transform: `rotate(${svgRotate})`,
          transformOrigin: 'center',
        }"
      />
    </svg>
    <span v-if="showText" class="senro-progress__text senro-progress__text--center">{{
      percentText
    }}</span>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
