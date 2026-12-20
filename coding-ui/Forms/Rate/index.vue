<!--
  业务说明：coding-ui · 【Rate 评分】
  - 能力：半星可选 · 只读 · 清空 · 区分/不区分语义色 · 辅助文字 texts
  - 交互：悬停预览；选中星标缩放弹入动画（参考 star checkbox）
  - 约定：v-model 绑定 0～max 分值（步长 1，allowHalf 时 0.5）

  ========== 使用示例 ==========
  <SeedRate v-model="score" />
  <SeedRate v-model="score" colors show-text :texts="['极差','较差','一般','满意','惊喜']" />
-->
<script setup lang="ts">
import { computed, ref } from 'vue'

defineOptions({ name: 'SeedRate' })


const model = defineModel<number>({ default: 0 })

const props = withDefaults(
  defineProps<{
    /** 最大分值（星数） */
    max?: number
    /** 是否允许半星 */
    allowHalf?: boolean
    /** 只读 */
    readonly?: boolean
    /** 禁用 */
    disabled?: boolean
    /** 再次点击当前分清空为 0 */
    clearable?: boolean
    /** 是否按分值区分颜色（低→高：warning→primary→success） */
    colors?: boolean
    /** 显示辅助文字 */
    showText?: boolean
    /** 辅助文字列表（下标 = 向上取整分值 - 1） */
    texts?: string[]
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    max: 5,
    allowHalf: false,
    readonly: false,
    disabled: false,
    clearable: true,
    colors: false,
    showText: false,
    texts: () => ['极差', '失望', '一般', '满意', '惊喜'],
    ariaLabel: '评分',
  },
)

const emit = defineEmits<{
  change: [value: number]
}>()

const hoverValue = ref<number | null>(null)

const displayValue = computed(() => (hoverValue.value != null ? hoverValue.value : model.value))

const textLabel = computed(() => {
  if (!props.showText) return ''
  const v = Math.ceil(displayValue.value)
  if (v <= 0) return ''
  const list = props.texts
  return list[Math.min(v, list.length) - 1] || ''
})

const activeColor = computed(() => {
  if (!props.colors) return 'var(--warning, #e6a23c)'
  const ratio = props.max ? displayValue.value / props.max : 0
  if (ratio <= 0.4) return 'var(--error, #f56c6c)'
  if (ratio <= 0.7) return 'var(--warning, #e6a23c)'
  return 'var(--success, #67c23a)'
})

const locked = computed(() => props.readonly || props.disabled)

function scoreAt(index: number, half: boolean): number {
  return half && props.allowHalf ? index + 0.5 : index + 1
}

function starState(index: number): 'empty' | 'half' | 'full' {
  const v = displayValue.value
  if (v >= index + 1) return 'full'
  if (props.allowHalf && v >= index + 0.5) return 'half'
  return 'empty'
}

function setValue(next: number) {
  if (locked.value) return
  let value = next
  if (props.clearable && value === model.value) value = 0
  model.value = value
  emit('change', value)
}

function onEnter(index: number, half: boolean) {
  if (locked.value) return
  hoverValue.value = scoreAt(index, half)
}

function onLeave() {
  hoverValue.value = null
}
</script>

<template>
  <div
    class="senro-rate"
    :class="{
      'senro-rate--disabled': disabled,
      'senro-rate--readonly': readonly,
      'senro-rate--half': allowHalf,
    }"
    role="slider"
    :aria-label="ariaLabel"
    :aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="model"
    :aria-disabled="disabled || undefined"
    :aria-readonly="readonly || undefined"
    :style="{ '--senro-rate-active': activeColor }"
  >
    <div class="senro-rate__stars" @mouseleave="onLeave">
      <span
        v-for="i in max"
        :key="i"
        class="senro-rate__item"
        :class="[`senro-rate__item--${starState(i - 1)}`]"
      >
        <button
          v-if="allowHalf"
          type="button"
          class="senro-rate__half"
          :disabled="locked"
          :aria-label="`${scoreAt(i - 1, true)} 分`"
          @mouseenter="onEnter(i - 1, true)"
          @click="setValue(scoreAt(i - 1, true))"
        />
        <button
          type="button"
          class="senro-rate__full"
          :disabled="locked"
          :aria-label="`${scoreAt(i - 1, false)} 分`"
          @mouseenter="onEnter(i - 1, false)"
          @click="setValue(scoreAt(i - 1, false))"
        />
        <!-- 空心 -->
        <svg class="senro-rate__icon senro-rate__icon--empty" viewBox="0 0 576 512" aria-hidden="true">
          <path
            d="M287.9 0c9.2 0 17.6 5.2 21.6 13.5l68.6 141.3 153.2 22.6c9 1.3 16.5 7.6 19.3 16.3s.5 18.1-5.9 24.5L433.6 328.4l26.2 155.6c1.5 9-2.2 18.1-9.6 23.5s-17.3 6-25.3 1.7l-137-73.2L151 509.1c-8.1 4.3-17.9 3.7-25.3-1.7s-11.2-14.5-9.7-23.5l26.2-155.6L31.1 218.2c-6.5-6.4-8.7-15.9-5.9-24.5s10.3-14.9 19.3-16.3l153.2-22.6L266.3 13.5C270.4 5.2 278.7 0 287.9 0zm0 79L235.4 187.2c-3.5 7.1-10.2 12.1-18.1 13.3L99 217.9 184.9 303c5.5 5.5 8.1 13.3 6.8 21L171.4 443.7l105.2-56.2c7.1-3.8 15.6-3.8 22.6 0l105.2 56.2L384.2 324.1c-1.3-7.7 1.2-15.5 6.8-21l85.9-85.1L358.6 200.5c-7.8-1.2-14.6-6.1-18.1-13.3L287.9 79z"
          />
        </svg>
        <!-- 实心 -->
        <svg class="senro-rate__icon senro-rate__icon--solid" viewBox="0 0 576 512" aria-hidden="true">
          <path
            d="M316.9 18C311.6 7 300.4 0 288.1 0s-23.4 7-28.8 18L195 150.3 51.4 171.5c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329 113.2 474.7c-2 12 3 24.2 12.9 31.3s23 8 33.8 2.3l128.3-68.5 128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3s14.9-19.3 12.9-31.3L438.5 329 542.7 225.9c8.6-8.5 11.7-21.2 7.9-32.7s-13.7-19.9-25.7-21.7L381.2 150.3 316.9 18z"
          />
        </svg>
      </span>
    </div>
    <span v-if="showText && textLabel" class="senro-rate__text">{{ textLabel }}</span>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
