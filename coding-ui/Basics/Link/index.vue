<!--
  业务说明：coding-ui · 【Link 文字链接】
  - 能力：语义色（default/primary/success/warning/danger/info）· 禁用 · 下划线开关 · 前后图标插槽
  - 交互：悬停下划线从左向右展开（参考 menu__link）；禁用不可点
  - 约定：渲染为 <a>；href 空串时 preventDefault，仅作可点击文字

  ========== 使用示例 ==========
  <SeedLink type="primary" href="https://example.com" target="_blank">官网</SeedLink>
  <SeedLink type="danger" :underline="false" disabled>不可用</SeedLink>
  <SeedLink type="success"><template #prefix>★</template>带图标</SeedLink>
-->
<script lang="ts">
export type { LinkType } from './types'
</script>

<script setup lang="ts">
import type { LinkType } from './types'
import { computed, useSlots } from 'vue'

defineOptions({ name: 'SeedLink' })


const props = withDefaults(
  defineProps<{
    /** 语义色：default 正文色 / primary 主题 / success / warning / danger / info */
    type?: LinkType
    /** 链接地址；空串时不导航，仅作可点击文字 */
    href?: string
    /** 打开方式 */
    target?: '_self' | '_blank' | '_parent' | '_top'
    /** rel（target=_blank 时建议 noopener） */
    rel?: string
    /** 禁用 */
    disabled?: boolean
    /** 是否显示下划线轨道（悬停展开）；false = 无下划线 */
    underline?: boolean
  }>(),
  {
    type: 'default',
    href: '',
    target: '_self',
    rel: undefined,
    disabled: false,
    underline: true,
  },
)

const emit = defineEmits<{
  /** 点击（disabled 时不触发） */
  click: [event: MouseEvent]
}>()

const slots = useSlots()

const resolvedRel = computed(() => {
  if (props.rel) return props.rel
  return props.target === '_blank' ? 'noopener noreferrer' : undefined
})

function onClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  if (!props.href) event.preventDefault()
  emit('click', event)
}
</script>

<template>
  <a
    class="senro-link"
    :class="[
      `senro-link--${type}`,
      {
        'senro-link--disabled': disabled,
        'senro-link--underline': underline,
      },
    ]"
    :href="disabled ? undefined : href || '#'"
    :target="href && !disabled ? target : undefined"
    :rel="href && !disabled ? resolvedRel : undefined"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? -1 : 0"
    @click="onClick"
  >
    <span v-if="slots.prefix" class="senro-link__icon" aria-hidden="true">
      <slot name="prefix" />
    </span>
    <span class="senro-link__text"><slot /></span>
    <span v-if="slots.suffix" class="senro-link__icon" aria-hidden="true">
      <slot name="suffix" />
    </span>
  </a>
</template>

<style lang="scss" scoped src="./index.scss"></style>
