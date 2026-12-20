<script setup lang="ts">
import { computed, useSlots } from 'vue'

defineOptions({ name: 'StatisticChart' })


const props = withDefaults(
  defineProps<{
    label?: string
    value?: string | number
    hint?: string
    data?: number[]
  }>(),
  {
    label: '',
    value: '',
    hint: '',
    data: () => [],
  },
)

const slots = useSlots()

/** SVG 画布尺寸（viewBox 单位；样式用 CSS 缩放） */
const CHART_W = 88
const CHART_H = 36
const CHART_PAD_Y = 2

type Pt = { x: number; y: number }

/** Catmull-Rom → 三次贝塞尔平滑折线（张力 1/6，端点钳制） */
function smoothLinePath(pts: Pt[]): string {
  if (pts.length < 2) return ''
  if (pts.length === 2) {
    return `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)} L${pts[1].x.toFixed(2)},${pts[1].y.toFixed(2)}`
  }

  let d = `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? 0 : i - 1]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`
  }
  return d
}

/**
 * 由 data 生成平滑折线 path + 面积 path（y 轴按 min/max 归一；单点退化为水平线）
 */
const sparkPaths = computed(() => {
  const raw = (props.data || []).map((n) => Number(n)).filter((n) => Number.isFinite(n))
  if (!raw.length) return { line: '', area: '' }

  const series = raw.length === 1 ? [raw[0], raw[0]] : raw
  const min = Math.min(...series)
  const max = Math.max(...series)
  const range = max - min || 1
  const usableH = CHART_H - CHART_PAD_Y * 2
  const step = series.length > 1 ? CHART_W / (series.length - 1) : 0

  const pts: Pt[] = series.map((v, i) => ({
    x: i * step,
    y: CHART_PAD_Y + usableH - ((v - min) / range) * usableH,
  }))

  const line = smoothLinePath(pts)
  const area = `${line} L${CHART_W},${CHART_H} L0,${CHART_H} Z`
  return { line, area }
})

const hasSpark = computed(() => Boolean(sparkPaths.value.line))
</script>

<template>
  <div class="senro-statistic__main">
    <p v-if="label || slots.label" class="senro-statistic__label">
      <slot name="label">{{ label }}</slot>
    </p>
    <p class="senro-statistic__value">
      <slot name="value">{{ value }}</slot>
    </p>
    <p v-if="hint || slots.hint" class="senro-statistic__hint">
      <slot name="hint">{{ hint }}</slot>
    </p>
  </div>

  <div class="senro-statistic__chart" aria-hidden="true">
    <slot name="chart">
      <svg
        v-if="hasSpark"
        class="senro-statistic__spark"
        :viewBox="`0 0 ${CHART_W} ${CHART_H}`"
        preserveAspectRatio="none"
      >
        <path class="senro-statistic__spark-area" :d="sparkPaths.area" />
        <path class="senro-statistic__spark-line" :d="sparkPaths.line" />
      </svg>
    </slot>
  </div>
</template>