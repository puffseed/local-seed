<!--
  业务说明：coding-ui · 全局【数值统计】组件（Datas · 数据看板指标卡）
  - 划分 type：
    · basic（默认）：数值显示 → Basic.vue
    · chart：精简图表 → Chart.vue
  - 图标（basic）：icon prop 传阿里 iconfont 类名；#icon 插槽传内联 SVG / 业务图标组件（插槽优先）
  - 风格：顶部指标色描边 + 指标色渐染底；数值为信息主体，不染色保持可读性
  - 外观：默认直驱主题主色族 Token（--primary / --primary-bg / --primary-border）；
    accent / tint 可注入色值或 Token 链覆盖
  - 插槽：#icon（basic，覆盖 icon）/ #chart（chart）/ #label / #value / #hint

  ========== 使用示例 ==========
  <SeedStatistic label="总用户" :value="3" hint="付费 1 人" icon="icon-user" />
  <SeedStatistic label="总用量" value="313MB" accent="var(--warning)" tint="var(--warning-bg)">
    <template #icon>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">…</svg>
    </template>
  </SeedStatistic>
  <SeedStatistic type="chart" label="近 7 日调用" :value="1280" :data="[12, 18, 15, 22, 19, 28, 31]" hint="环比 +12%" />
-->
<script lang="ts">
export type { StatisticType } from './types'
</script>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import type { StatisticType } from './types'
import Basic from './Basic.vue'
import Chart from './Chart.vue'

defineOptions({ name: 'SeedStatistic' })


const props = withDefaults(
  defineProps<{
    /** 形态：basic 数值（默认）/ chart 精简图表 */
    type?: StatisticType
    /** 指标名（如「总用户」） */
    label?: string
    /** 指标值（字符串 / 数字；复杂内容用 #value 插槽） */
    value?: string | number
    /** 补充提示（如「付费 1 人」；复杂内容用 #hint 插槽） */
    hint?: string
    /**
     * 左侧图标 · 阿里 iconfont 类名（basic；如 `icon-user`）
     * 与 #icon 二选一，插槽优先；业务仓须已引入对应 iconfont 样式
     */
    icon?: string
    /** 图表序列（type=chart；至少 2 点才画折线） */
    data?: number[]
    /** 指标色（CSS 色值或 Token 链；驱动顶部描边 / 图标色 / 折线色；缺省 --primary） */
    accent?: string
    /** 染色底（CSS 色值或 Token 链；驱动渐染底 / 图标底座 / 面积填充；缺省 --primary-bg） */
    tint?: string
    /** 无障碍标签（缺省读 label） */
    ariaLabel?: string
  }>(),
  {
    type: 'basic',
    label: '',
    value: '',
    hint: '',
    icon: '',
    data: () => [],
    accent: '',
    tint: '',
    ariaLabel: '',
  },
)

const slots = useSlots()

/** 指标色 / 染色底注入（值为普通 Token 链，属性处 var 引用单层求值——全引擎可靠） */
const cardStyle = computed(() => {
  const style: Record<string, string> = {}
  if (props.accent) style['--statistic-accent'] = props.accent
  if (props.tint) style['--statistic-tint'] = props.tint
  return style
})

const resolvedAriaLabel = computed(() => props.ariaLabel || props.label || '数值统计')

const isChart = computed(() => props.type === 'chart')

/** basic 左侧图标：#icon 插槽或 iconfont 类名任一存在即展示底座 */
const showIcon = computed(() => !isChart.value && Boolean(slots.icon || props.icon))
</script>

<template>
  <div
    class="senro-statistic"
    :class="{ 'senro-statistic--chart': isChart }"
    :style="cardStyle"
    :aria-label="resolvedAriaLabel"
  >
    <Basic
      v-if="!isChart"
      :label="label"
      :value="value"
      :hint="hint"
      :icon="icon"
      :show-icon="showIcon"
    >
      <template #icon><slot name="icon" /></template>
      <template #label><slot name="label" /></template>
      <template #value><slot name="value" /></template>
      <template #hint><slot name="hint" /></template>
    </Basic>
    <Chart v-else :label="label" :value="value" :hint="hint" :data="data">
      <template #chart><slot name="chart" /></template>
      <template #label><slot name="label" /></template>
      <template #value><slot name="value" /></template>
      <template #hint><slot name="hint" /></template>
    </Chart>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
