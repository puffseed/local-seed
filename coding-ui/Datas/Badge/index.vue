<!--
  业务说明：coding-ui · 【Badge 标记】
  - 能力：数字角标 · 最大值封顶 · 自定义内容 · 小红点 · 可选脉冲动效
  - 约定：默认插槽为被标记内容；value / is-dot / content 控制徽标

  ========== 使用示例 ==========
  <SeedBadge :value="12" :max="99"><SeedButton>消息</SeedButton></SeedBadge>
 <SeedBadge is-dot pulse><SeedButton variant="pearl">铃</SeedButton></SeedBadge>
  <SeedBadge content="新">更新</SeedBadge>
-->
<script lang="ts">
export type { BadgeType } from './types'
</script>

<script setup lang="ts">
import type { BadgeType } from './types'
import { computed } from 'vue'

defineOptions({ name: 'SeedBadge' })


const props = withDefaults(
  defineProps<{
    /** 展示的数字；与 content 二选一，content 优先 */
    value?: number | string
    /** 最大值，超出显示 max+ */
    max?: number
    /** 自定义文本内容 */
    content?: string
    /** 小红点（忽略数字） */
    isDot?: boolean
    /** 隐藏徽标 */
    hidden?: boolean
    /** 语义色 */
    type?: BadgeType
    /** 脉冲动效（参考通知红点） */
    pulse?: boolean
  }>(),
  {
    value: undefined,
    max: 99,
    content: undefined,
    isDot: false,
    hidden: false,
    type: 'danger',
    pulse: false,
  },
)

const display = computed(() => {
  if (props.isDot) return ''
  if (props.content != null && props.content !== '') return props.content
  if (props.value == null || props.value === '') return ''
  const n = Number(props.value)
  if (!Number.isNaN(n) && typeof props.value !== 'string') {
    return n > props.max ? `${props.max}+` : String(n)
  }
  return String(props.value)
})

const show = computed(() => {
  if (props.hidden) return false
  if (props.isDot) return true
  if (props.content != null && props.content !== '') return true
  if (props.value == null || props.value === '') return false
  if (props.value === 0 || props.value === '0') return false
  return true
})
</script>

<template>
  <div class="senro-badge">
    <slot />
    <sup
      v-if="show"
      class="senro-badge__mark"
      :class="[
        `senro-badge__mark--${type}`,
        {
          'senro-badge__mark--dot': isDot,
          'senro-badge__mark--pulse': pulse,
        },
      ]"
      aria-hidden="true"
    >
      <span v-if="pulse" class="senro-badge__ping" />
      <span v-if="!isDot" class="senro-badge__text">{{ display }}</span>
    </sup>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
