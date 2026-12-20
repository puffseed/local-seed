<!--
  业务说明：coding-ui · 全局【搜索】组件（折叠展开式搜索框）
  - 样式参考按钮组件「圆角按钮（主要）」的 Pearl 玻璃质感：
    · 折叠态：主色实色方形芯片（inset 三层玻璃高光 + 顶部椭圆光斑 + 渐变光泽），白色放大镜
    · 展开：聚焦或已有内容 → 约 0.36s 仅根节点 width 展开为完整主色胶囊（避免内部双重布局动画卡顿），
      白色文字 / 半透明白 placeholder，图标白色浮于左侧
  - 交互保留：悬停输入框 → 图标旋转 360°（0.2s）；悬停光斑上浮 / 光泽淡出（按钮悬停同构）；cursor: none
  - 能力：v-model、可清空、回车搜索、禁用；尺寸 default 30px / small 24px
  - 外观接入：主色走 --primary / --primary-hover（随浅 / 深外观与五特色主题联动）
  - 约定：展开宽度可用 CSS 变量 --senro-search-expand 覆盖（如 100% 随容器）

  ========== 使用示例 ==========
  <SeedSearch v-model="keyword" placeholder="搜索轻工具，如：计算器 / 抽奖" @enter="handleSearch" />
  <SeedSearch v-model="keyword" size="small" placeholder="搜索" />
-->
<script lang="ts">
export type { SearchSize } from './types'
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SearchSize } from './types'

defineOptions({ name: 'SeedSearch' })


const props = withDefaults(
  defineProps<{
    /** 绑定值 */
    modelValue?: string
    /** 尺寸：default 30px / small 24px（字号强制 12px） */
    size?: SearchSize
    /** 占位提示 */
    placeholder?: string
    /** 禁用 */
    disabled?: boolean
    /** 只读 */
    readonly?: boolean
    /** 显示清空按钮 */
    clearable?: boolean
    /** 无障碍标签 */
    ariaLabel?: string
    /** 展开宽度（CSS 值），不传则用内置默认展开宽度 */
    width?: string
  }>(),
  {
    modelValue: '',
    size: 'default',
    placeholder: '搜索',
    disabled: false,
    readonly: false,
    clearable: true,
    ariaLabel: '搜索',
    width: '',
  },
)

const emit = defineEmits<{
  /** v-model 双向绑定 */
  'update:modelValue': [value: string]
  /** 值变化（失焦时触发） */
  change: [value: string]
  /** 回车（触发搜索） */
  enter: [value: string]
  /** 点击清空 */
  clear: []
  /** 聚焦 */
  focus: [event: FocusEvent]
  /** 失焦 */
  blur: [event: FocusEvent]
}>()

/** 当前文本 */
const text = computed(() =>
  props.modelValue === undefined || props.modelValue === null ? '' : String(props.modelValue),
)

/** 原生输入（供外部 focus / blur） */
const inputRef = ref<HTMLInputElement | null>(null)

/** 聚焦态 */
const focused = ref(false)

/** 是否展开（聚焦或已有内容，对应参考稿 :focus / :not(:placeholder-shown)） */
const isExpanded = computed(() => focused.value || text.value.length > 0)

/** 外部聚焦（如侧栏浮层打开后夺焦） */
function focus(options?: FocusOptions) {
  inputRef.value?.focus(options)
}

/** 外部失焦 */
function blur() {
  inputRef.value?.blur()
}

defineExpose({ focus, blur, inputRef })

/** 是否展示清空按钮 */
const showClear = computed(
  () => props.clearable && !props.disabled && !props.readonly && text.value.length > 0,
)

/** 容器样式：width 即展开后的搜索框宽度（不传则用内置默认） */
const wrapStyle = computed<Record<string, string> | undefined>(() =>
  props.width ? { '--senro-search-expand': props.width } : undefined,
)

/** 同步输入 */
function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}

/** 回车：触发搜索 */
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter') return
  emit('enter', text.value)
}

/** 失焦 */
function onBlur(event: FocusEvent) {
  focused.value = false
  emit('blur', event)
  emit('change', text.value)
}

/** 聚焦 */
function onFocus(event: FocusEvent) {
  focused.value = true
  emit('focus', event)
}

/** 清空 */
function clear() {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<template>
  <div
    class="senro-search"
    :class="{
      'senro-search--expanded': isExpanded,
      'senro-search--disabled': disabled,
      'senro-search--small': size === 'small',
    }"
    :style="wrapStyle"
  >
    <!-- 输入框在前：折叠态覆盖图标芯片，悬停/聚焦生效于兄弟图标（参考稿兄弟选择器） -->
    <input
      ref="inputRef"
      class="senro-search__input"
      type="text"
      :value="text"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :aria-label="ariaLabel"
      autocomplete="off"
      @input="onInput"
      @keydown="onKeydown"
      @focus="onFocus"
      @blur="onBlur"
    >

    <!-- 图标芯片：折叠态垫在透明输入之下，展开态转透明浮于左侧 -->
    <span class="senro-search__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M7.25007 2.38782C8.54878 2.0992 10.1243 2 12 2C13.8757 2 15.4512 2.0992 16.7499 2.38782C18.06 2.67897 19.1488 3.176 19.9864 4.01358C20.824 4.85116 21.321 5.94002 21.6122 7.25007C21.9008 8.54878 22 10.1243 22 12C22 13.8757 21.9008 15.4512 21.6122 16.7499C21.321 18.06 20.824 19.1488 19.9864 19.9864C19.1488 20.824 18.06 21.321 16.7499 21.6122C15.4512 21.9008 13.8757 22 12 22C10.1243 22 8.54878 21.9008 7.25007 21.6122C5.94002 21.321 4.85116 20.824 4.01358 19.9864C3.176 19.1488 2.67897 18.06 2.38782 16.7499C2.0992 15.4512 2 13.8757 2 12C2 10.1243 2.0992 8.54878 2.38782 7.25007C2.67897 5.94002 3.176 4.85116 4.01358 4.01358C4.85116 3.176 5.94002 2.67897 7.25007 2.38782ZM9 11.5C9 10.1193 10.1193 9 11.5 9C12.8807 9 14 10.1193 14 11.5C14 12.8807 12.8807 14 11.5 14C10.1193 14 9 12.8807 9 11.5ZM11.5 7C9.01472 7 7 9.01472 7 11.5C7 13.9853 9.01472 16 11.5 16C12.3805 16 13.202 15.7471 13.8957 15.31L15.2929 16.7071C15.6834 17.0976 16.3166 17.0976 16.7071 16.7071C17.0976 16.3166 17.0976 15.6834 16.7071 15.2929L15.31 13.8957C15.7471 13.202 16 12.3805 16 11.5C16 9.01472 13.9853 7 11.5 7Z"
          clip-rule="evenodd"
          fill-rule="evenodd"
        />
      </svg>
    </span>

    <button
      v-if="showClear"
      type="button"
      class="senro-search__clear"
      aria-label="清空搜索"
      @click="clear"
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
        <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      </svg>
    </button>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
