<!--
  业务说明：coding-ui · 全局【多选框】组件
  - 手绘方框勾选：SVG 描边勾勒（选中主题色描边 + 对勾书写动画，未选中细描边，悬停变主题色）
  - 单选用法：v-model 绑定 boolean（label / 默认插槽提供文案）
  - 选项组用法：v-model 绑定数组，经 options 一次渲染多选（纯字符串或 { label, value, disabled }）
  - 能力：半选态（indeterminate，常配合「全选」联动）、禁用（单项 / 整组）
  - 约定：原生 input[type=checkbox] 隐藏承载语义与键盘操作，方框自绘统一样式；样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedCheckbox v-model="agree">同意协议</SeedCheckbox>
  <SeedCheckbox v-model="ind" indeterminate>半选</SeedCheckbox>
  <SeedCheckbox v-model="chosen" :options="[{ label: 'A', value: 'a' }, { label: 'B', value: 'b', disabled: true }]" />
-->
<script lang="ts">
export type { CheckboxOption } from './types'
</script>

<script setup lang="ts">
import type { CheckboxOption } from './types'
import { computed } from 'vue'

defineOptions({ name: 'SeedCheckbox' })





const props = withDefaults(
  defineProps<{
    /** 绑定值（单选为 boolean；传 options 时为数组） */
    modelValue?: boolean | Array<string>
    /** 选项列表：提供后进入选项组模式，v-model 为选中值数组 */
    options?: Array<CheckboxOption | string>
    /** 单选模式文案（优先级低于默认插槽） */
    label?: string
    /** 半选态（仅单选模式，部分选中样式） */
    indeterminate?: boolean
    /** 禁用（整组件） */
    disabled?: boolean
    /** 表单字段名 */
    name?: string
    /** 元素 id（仅单选模式） */
    id?: string
  }>(),
  {
    modelValue: false,
    options: () => [],
    label: '',
    indeterminate: false,
    disabled: false,
    name: undefined,
    id: undefined,
  },
)

const emit = defineEmits<{
  /** v-model 双向绑定 */
  'update:modelValue': [value: boolean | Array<string>]
  /** 选中变化（单选为 boolean，选项组为当前选中值数组） */
  change: [value: boolean | Array<string>]
}>()

/** 是否选项组模式 */
const isGroup = computed(() => (props.options?.length ?? 0) > 0)

/** 归一化选项 */
const normalizedOptions = computed<CheckboxOption[]>(() =>
  (props.options ?? []).map((item) => (typeof item === 'string' ? { label: item, value: item } : item)),
)

/** 单选当前选中态 */
const isChecked = computed(() => props.modelValue === true)

/** 选项组选中集合 */
const groupValue = computed(() => (Array.isArray(props.modelValue) ? props.modelValue : []))

/** 单选切换 */
function toggleSingle() {
  if (props.disabled) return
  emit('update:modelValue', !isChecked.value)
  emit('change', !isChecked.value)
}

/** 选项组切换某一项 */
function toggleOption(option: CheckboxOption) {
  if (props.disabled || option.disabled) return
  const next = groupValue.value.includes(option.value)
    ? groupValue.value.filter((value) => value !== option.value)
    : [...groupValue.value, option.value]
  emit('update:modelValue', next)
  emit('change', next)
}

/** 选项组单项选中态（v-model 数组驱动，不能直接绑 input checked） */
function optionChecked(option: CheckboxOption) {
  return groupValue.value.includes(option.value)
}
</script>

<template>
  <!-- 选项组模式 -->
  <div
    v-if="isGroup"
    class="senro-checkbox-group"
    role="group"
  >
    <label
      v-for="option in normalizedOptions"
      :key="option.value"
      class="senro-checkbox"
      :class="{
        'senro-checkbox--checked': optionChecked(option),
        'senro-checkbox--disabled': disabled || option.disabled,
      }"
    >
      <input
        type="checkbox"
        class="senro-checkbox__native"
        :checked="optionChecked(option)"
        :disabled="disabled || option.disabled"
        :name="name"
        :aria-label="option.label"
        @change="toggleOption(option)"
      >
      <span class="senro-checkbox__box" aria-hidden="true">
        <svg class="senro-checkbox__mark" viewBox="0 0 24 24" fill="none">
          <rect class="senro-checkbox__mark-rect" x="1.5" y="1.5" width="21" height="21" rx="5" ry="5" stroke="currentColor" stroke-width="3" />
          <polyline
            class="senro-checkbox__mark-check"
            points="7 10 12 16 22 2"
            stroke="currentColor"
            stroke-width="4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path class="senro-checkbox__mark-dash" d="M6 12h12" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        </svg>
      </span>
      <span class="senro-checkbox__label">{{ option.label }}</span>
    </label>
  </div>

  <!-- 单选模式 -->
  <label
    v-else
    class="senro-checkbox"
    :class="{
      'senro-checkbox--checked': isChecked,
      'senro-checkbox--indeterminate': !isChecked && indeterminate,
      'senro-checkbox--disabled': disabled,
    }"
  >
    <input
      type="checkbox"
      class="senro-checkbox__native"
      :checked="isChecked"
      :disabled="disabled"
      :indeterminate="indeterminate"
      :name="name"
      :id="id"
      :aria-label="label"
      @change="toggleSingle"
    >
    <span class="senro-checkbox__box" aria-hidden="true">
      <svg class="senro-checkbox__mark" viewBox="0 0 24 24" fill="none">
        <rect class="senro-checkbox__mark-rect" x="1.5" y="1.5" width="21" height="21" rx="5" ry="5" stroke="currentColor" stroke-width="3" />
        <polyline
          class="senro-checkbox__mark-check"
          points="7 10 12 16 22 2"
          stroke="currentColor"
          stroke-width="4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path class="senro-checkbox__mark-dash" d="M6 12h12" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      </svg>
    </span>
    <span v-if="$slots.default || label" class="senro-checkbox__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<style lang="scss" scoped src="./index.scss"></style>
