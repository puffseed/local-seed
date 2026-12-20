<!--
  业务说明：coding-ui · 【Cards 卡片】目录入口
  - 类型 type：text 文字 · media 图文并茂（模板分目录 Text / Teletext，便于新增变体）
  - 文字变体：article / go → Cards/Text/*
  - 图文变体：image（封面图卡）/ cover（封面卡）→ Cards/Teletext/*
  - 约定：样式走 Token；跳转 / 弹窗由 @action 接管

  ========== 使用示例 ==========
  <SeedCards type="text" variant="article" title="标题" description="摘要" date="2026-12-14" @action="go" />
  <SeedCards type="media" variant="image" title="图片卡" description="简介" cover-image="..." @action="open" />
  <SeedCards type="media" variant="cover" title="封面卡" description="简介" @action="open" />
-->


<script lang="ts">
export type { CardsType, CardsTextVariant, CardsMediaVariant, CardsVariant } from './types'
</script>

<script setup lang="ts">
import type { CardsType, CardsTextVariant, CardsMediaVariant, CardsVariant } from './types'
import { computed, type Component } from 'vue'
import CardsTextArticle from './Text/Article.vue'
import CardsTextGo from './Text/Go.vue'
import CardsTeletextImage from './Teletext/Image.vue'
import CardsTeletextCover from './Teletext/Cover.vue'

defineOptions({ name: 'SeedCards' })



const props = withDefaults(
  defineProps<{
    /** 大类：文字 / 图文并茂 */
    type?: CardsType
    /**
     * 变体：
     * · text：article / go
     * · media：image / cover
     */
    variant?: CardsVariant
    /** 标题 */
    title?: string
    /** 描述 / 正文 */
    description?: string
    /** 日期文案（article） */
    date?: string
    /** 封面地址（media · image：传入时上图区铺满封面图） */
    coverImage?: string
    /** 操作按钮文案 */
    actionLabel?: string
  }>(),
  {
    type: 'media',
    variant: 'image',
    title: '',
    description: '',
    date: '',
    coverImage: '',
    actionLabel: '查看详情',
  },
)

const emit = defineEmits<{
  /** 主操作（箭头 / 按钮 / 翻转点击等，业务接管） */
  action: []
}>()

const TEXT_MAP: Record<CardsTextVariant, Component> = {
  article: CardsTextArticle,
  go: CardsTextGo,
}

const TELETEXT_MAP: Record<CardsMediaVariant, Component> = {
  image: CardsTeletextImage,
  cover: CardsTeletextCover,
}

const textVariant = computed<CardsTextVariant>(() => {
  const v = props.variant
  if (v === 'article' || v === 'go') return v
  return 'article'
})

const mediaVariant = computed<CardsMediaVariant>(() =>
  props.variant === 'cover' ? 'cover' : 'image',
)

const activeComp = computed(() =>
  props.type === 'text' ? TEXT_MAP[textVariant.value] : TELETEXT_MAP[mediaVariant.value],
)

const displayDesc = computed(() => props.description?.trim() ?? '')

const rootClass = computed(() => [
  'senro-cards',
  `senro-cards--${props.type}`,
  props.type === 'text'
    ? `senro-cards--text-${textVariant.value}`
    : `senro-cards--teletext-${mediaVariant.value}`,
])

function handleAction() {
  emit('action')
}
</script>

<template>
  <article :class="rootClass">
    <component
      :is="activeComp"
      :title="title"
      :description="displayDesc"
      :date="date"
      :cover-image="coverImage"
      :action-label="actionLabel"
      @action="handleAction"
    >
      <slot />
      <template v-if="$slots.title" #title><slot name="title" /></template>
      <template v-if="$slots.date" #date><slot name="date" /></template>
      <template v-if="$slots.arrow" #arrow><slot name="arrow" /></template>
      <template v-if="$slots.media" #media><slot name="media" /></template>
    </component>
  </article>
</template>

<style lang="scss" scoped src="./index.scss"></style>
