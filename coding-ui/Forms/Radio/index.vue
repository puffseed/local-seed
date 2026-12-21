<!--
  业务说明：coding-ui · 全局【单选框】组件
  - 业务参考 Element Plus Radio + 手绘内凹质感圆环（参考 hand-drawn radio）：
    圆环 = 浅底 + 多层内阴影塑形（内凹 3D 感）；悬停 = 描边变主题色 + 主题色浅晕内衬；
    选中 = 圆环内主题色实心圆点（点身带内阴影立体感，圆环与文案保持基线态）；禁用 = 灰度化半透明
  - 用法：v-model 绑定字符串，经 options 一次渲染整组（纯字符串或 { label, value, disabled }）
  - 能力：禁用（整组 / 单项）
  - 约定：原生 input[type=radio] 隐藏承载语义与键盘操作，圆环自绘统一样式；样式统一走站点 Token
-->
<script lang="ts">
export type { RadioOption } from './types'
</script>

<script setup lang="ts">
import type { RadioOption } from './types'
import { computed } from 'vue'

defineOptions({ name: 'SeedRadio' })





const props = withDefaults(
  defineProps<{
    /** 绑定值（当前选中的选项值） */
    modelValue?: string
    /** 选项列表（纯字符串或对象） */
    options?: Array<RadioOption | string>
    /** 禁用（整组） */
    disabled?: boolean
    /** 表单字段名（同组 radio 需一致） */
    name?: string
  }>(),
  {
    modelValue: '',
    options: () => [],
    disabled: false,
    name: 'senro-radio',
  },
)

const emit = defineEmits<{
  /** v-model 双向绑定 */
  'update:modelValue': [value: string]
  /** 选中变化 */
  change: [value: string]
}>()

/** 归一化选项 */
const normalizedOptions = computed<RadioOption[]>(() =>
  (props.options ?? []).map((item) => (typeof item === 'string' ? { label: item, value: item } : item)),
)

/** 切换选中项 */
function selectOption(option: RadioOption) {
  if (props.disabled || option.disabled || option.value === props.modelValue) return
  emit('update:modelValue', option.value)
  emit('change', option.value)
}
</script>

<template>
  <div class="senro-radio-group" role="radiogroup">
    <label
      v-for="option in normalizedOptions"
      :key="option.value"
      class="senro-radio"
      :class="{
        'senro-radio--checked': option.value === modelValue,
        'senro-radio--disabled': disabled || option.disabled,
      }"
    >
      <input
        type="radio"
        class="senro-radio__native"
        :checked="option.value === modelValue"
        :disabled="disabled || option.disabled"
        :name="name"
        :value="option.value"
        :aria-label="option.label"
        @change="selectOption(option)"
      >
      <span class="senro-radio__dot" aria-hidden="true" />
      <span class="senro-radio__label">{{ option.label }}</span>
    </label>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
