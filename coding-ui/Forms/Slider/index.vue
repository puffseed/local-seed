<!--
  业务说明：coding-ui · 全局【滑块】组件
  - 用途：区间数值调节（压缩质量 / 缩放比例 / 圆角半径 / 水印透明度等）
  - 能力：说明文案、当前值展示、禁用态
  - 约定：v-model 双向绑定（数值）；样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedSlider v-model="quality" :min="1" :max="100" label="压缩质量" show-value />
-->
<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'SeedSlider' })


const props = withDefaults(
  defineProps<{
    /** 绑定值 */
    modelValue?: number
    /** 最小值 */
    min?: number
    /** 最大值 */
    max?: number
    /** 步长 */
    step?: number
    /** 左侧说明文案 */
    label?: string
    /** 是否展示当前值 */
    showValue?: boolean
    /** 当前值单位 */
    unit?: string
    /** 禁用 */
    disabled?: boolean
    /** 元素 id */
    id?: string
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    modelValue: 0,
    min: 0,
    max: 100,
    step: 1,
    label: '',
    showValue: true,
    unit: '',
    disabled: false,
    id: undefined,
    ariaLabel: '',
  },
)

const emit = defineEmits<{
  /** v-model 双向绑定 */
  'update:modelValue': [value: number]
  /** 输入中（拖动时连续触发） */
  input: [value: number]
  /** 释放 / 变更（拖动结束时触发） */
  change: [value: number]
}>()

/** 当前值 */
const current = computed(() => Number(props.modelValue) || 0)

/** 填充百分比（用于轨道进度色） */
const fillPercent = computed(() => {
  const span = props.max - props.min
  if (span <= 0) return 0
  return Math.min(100, Math.max(0, ((current.value - props.min) / span) * 100))
})

/** 轨道填充样式 */
const rangeStyle = computed(() => ({ '--fill-pct': fillPercent.value + '%' }))

/** 同步输入 */
function onInput(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  emit('update:modelValue', value)
  emit('input', value)
}

/** 释放（拖动结束） */
function onChange(event: Event) {
  emit('change', Number((event.target as HTMLInputElement).value))
}
</script>

<template>
  <div
    class="senro-slider"
    :class="{ 'senro-slider--disabled': disabled }"
  >
    <label v-if="label" class="senro-slider__label">{{ label }}</label>
    <input
      class="senro-slider__range"
      type="range"
      :id="id"
      :value="current"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
      :aria-label="ariaLabel || label"
      :style="rangeStyle"
      @input="onInput"
      @change="onChange"
    >
    <span v-if="showValue" class="senro-slider__value">{{ current }}{{ unit }}</span>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
