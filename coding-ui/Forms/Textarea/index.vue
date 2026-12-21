<!--
  业务说明：coding-ui · 【Textarea 文本域】
  - 样式主源：原 Input type=textarea（列布局边框盒 · 底栏 · 自定义缩放手柄）
  - 划分：
    · 基础：默认带清空（底栏左侧）；字数 / 缩放在右侧
    · 字数与自适应：showWordLimit / maxlength · autosize + maxRows
    · 禁用：自身 disabled，或 Form disabled 上下文
  - 约定：v-model 双向绑定；失焦触发 change；样式只走站点 Token

  ========== 使用示例 ==========
  <SeedTextarea v-model="text" placeholder="请输入内容" />
  <SeedTextarea v-model="text" show-word-limit :maxlength="200" autosize :max-rows="8" />
  <SeedTextarea model-value="不可编辑" disabled />
-->
<script setup lang="ts">
import { computed, inject, nextTick, onMounted, ref, watch } from 'vue'
import { FORM_CONTEXT_KEY, type FormContext } from '../Form/types'

defineOptions({ name: 'SeedTextarea' })


const props = withDefaults(
  defineProps<{
    /** 绑定值 */
    modelValue?: string
    /** 行数（autosize 关闭时生效） */
    rows?: number
    /** 占位提示 */
    placeholder?: string
    /** 禁用 */
    disabled?: boolean
    /** 只读 */
    readonly?: boolean
    /** 显示清空按钮（默认开启；有值即显示，位于字数统计左侧） */
    clearable?: boolean
    /** 最大长度 */
    maxlength?: number
    /** 显示字数统计 */
    showWordLimit?: boolean
    /** 表单字段名 */
    name?: string
    /** 元素 id（供 label for 关联） */
    id?: string
    /** 无障碍标签 */
    ariaLabel?: string
    /** 等宽字体（代码 / 正则场景） */
    mono?: boolean
    /** 自适应高度：随内容增长，最高到 maxRows 行 */
    autosize?: boolean
    /** 自适应时最大行数 */
    maxRows?: number
    /** 最小高度（CSS 值），优先级高于 rows 推导高度 */
    minHeight?: string
  }>(),
  {
    modelValue: '',
    rows: 4,
    placeholder: '',
    disabled: false,
    readonly: false,
    clearable: true,
    showWordLimit: false,
    name: undefined,
    id: undefined,
    ariaLabel: undefined,
    mono: false,
    autosize: false,
    maxRows: 12,
    minHeight: '',
  },
)

const emit = defineEmits<{
  /** v-model 双向绑定 */
  'update:modelValue': [value: string]
  /** 值变化（失焦时触发） */
  change: [value: string]
  /** 失焦 */
  blur: [event: FocusEvent]
  /** 聚焦 */
  focus: [event: FocusEvent]
  /** 点击清空 */
  clear: []
}>()

const form = inject<FormContext | null>(FORM_CONTEXT_KEY, null)

/** 当前文本 */
const text = computed(() =>
  props.modelValue === undefined || props.modelValue === null ? '' : String(props.modelValue),
)

/** 输入控件 DOM */
const controlRef = ref<HTMLTextAreaElement | null>(null)

/** 聚焦态 */
const focused = ref(false)

/** 实际禁用：自身 prop 或 Form 整表禁用 */
const isDisabled = computed(() => props.disabled || !!form?.disabled.value)

/** 是否展示清空按钮（位于字数统计左侧） */
const showClear = computed(
  () => props.clearable && !isDisabled.value && !props.readonly && text.value.length > 0,
)

/** 字数统计 */
const wordCount = computed(() => text.value.length)

/** 容器样式（最小高度覆盖） */
const wrapStyle = computed(() => (props.minHeight ? { minHeight: props.minHeight } : undefined))

/**
 * 自适应高度：先压到 0 再量 scrollHeight，保证增删内容都能跟手缩高 / 长高
 * （仅设 height:auto 时，受 min-height / 旧 height 影响往往量不准）
 */
function resize() {
  const el = controlRef.value
  if (!el || !props.autosize) return
  const style = getComputedStyle(el)
  const lineHeight = Number.parseFloat(style.lineHeight) || 22
  const paddingY =
    (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0)
  const minH = lineHeight + paddingY
  const maxHeight = props.maxRows * lineHeight + paddingY

  el.style.overflowY = 'hidden'
  el.style.height = '0px'
  const contentH = el.scrollHeight
  const next = Math.min(Math.max(contentH, minH), maxHeight)
  el.style.height = `${next}px`
  el.style.overflowY = contentH > maxHeight ? 'auto' : 'hidden'
}

/** 关闭自适应时清掉内联高度，交还 CSS / rows */
function clearAutosizeHeight() {
  const el = controlRef.value
  if (!el) return
  el.style.height = ''
  el.style.overflowY = ''
}

/** 自定义拖拽缩放（非 autosize；手柄在字数统计右侧） */
function onResizeStart(event: PointerEvent) {
  if (isDisabled.value || props.readonly || props.autosize || event.button !== 0) return
  const el = controlRef.value
  if (!el) return
  const handle = event.currentTarget as HTMLElement | null
  const startY = event.clientY
  const startH = el.getBoundingClientRect().height
  handle?.setPointerCapture?.(event.pointerId)

  const onMove = (ev: PointerEvent) => {
    const next = Math.max(72, Math.round(startH + (ev.clientY - startY)))
    el.style.height = `${next}px`
  }
  const onUp = (ev: PointerEvent) => {
    handle?.releasePointerCapture?.(ev.pointerId)
    handle?.removeEventListener('pointermove', onMove)
    handle?.removeEventListener('pointerup', onUp)
    handle?.removeEventListener('pointercancel', onUp)
  }
  handle?.addEventListener('pointermove', onMove)
  handle?.addEventListener('pointerup', onUp)
  handle?.addEventListener('pointercancel', onUp)
}

/** 同步输入 */
function onInput(event: Event) {
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
  if (props.autosize) resize()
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
  if (props.autosize) nextTick(resize)
}

/** 暴露聚焦方法 */
function focus() {
  controlRef.value?.focus()
}

defineExpose({ focus, control: controlRef })

onMounted(() => {
  if (props.autosize) nextTick(resize)
})

watch(
  () => props.modelValue,
  () => {
    if (props.autosize) nextTick(resize)
  },
)

watch(
  () => props.autosize,
  (on) => {
    nextTick(() => {
      if (on) resize()
      else clearAutosizeHeight()
    })
  },
)

watch(
  () => props.maxRows,
  () => {
    if (props.autosize) nextTick(resize)
  },
)
</script>

<template>
  <div
    class="senro-textarea"
    :class="{
      'senro-textarea--focused': focused,
      'senro-textarea--disabled': isDisabled,
      'senro-textarea--mono': mono,
      'senro-textarea--autosize': autosize,
    }"
    :style="wrapStyle"
  >
    <textarea
      ref="controlRef"
      class="senro-textarea__control"
      :id="id"
      :value="text"
      :rows="autosize ? 1 : rows"
      :placeholder="placeholder"
      :disabled="isDisabled"
      :readonly="readonly"
      :maxlength="maxlength"
      :name="name"
      :aria-label="ariaLabel"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
    />

    <!-- 底栏：左清空 · 右字数 + 缩放手柄 -->
    <div class="senro-textarea__footer">
      <button
        v-if="showClear"
        type="button"
        class="senro-textarea__clear"
        aria-label="清空输入"
        @click="clear"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
        </svg>
      </button>
      <div class="senro-textarea__footer-end">
        <span v-if="showWordLimit" class="senro-textarea__count">
          {{ wordCount }}<template v-if="maxlength">/{{ maxlength }}</template>
        </span>
        <button
          v-if="!isDisabled && !readonly && !autosize"
          type="button"
          class="senro-textarea__resize"
          aria-label="拖拽调整高度"
          @pointerdown.prevent="onResizeStart"
        >
          <svg viewBox="0 0 10 10" width="10" height="10" fill="none" aria-hidden="true">
            <path d="M8 2L2 8M9 5L5 9M9 8L8 9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
