<!--
  业务说明：coding-ui · 【Banner 横幅】组件
  - 结构：标题（必填）+ 描述（可选）+ 按钮（可选）+ 图标（可选）
  - 图标：icon 传阿里 iconfont 类名，或 png / jpeg / webp / svg 图片地址；#icon 插槽传内联 SVG（插槽优先）
  - 图标位置 icon-position：right（默认）/ left
  - 按钮：button-text 走内置 SeedButton；#action 插槽可完全自定义（插槽优先）
  - 轮播：传 items（≥2 条）自动进入轮播；autoplay / interval / show-dots / show-arrows / pause-on-hover；v-model:index
  - 翻页箭头：默认不显示，仅悬停（及键盘聚焦）时显示

  ========== 使用示例 ==========
  <SeedBanner title="欢迎回来" description="继续完成今日任务" button-text="去看看" @click="go" />
  <SeedBanner :items="list" :interval="5000" v-model:index="i" @click="onItem" />
  <SeedBanner title="自定义图标">
    <template #icon><svg … /></template>
    <template #action><SeedButton size="small">立即开通</SeedButton></template>
  </SeedBanner>
-->
<script lang="ts">
export type { BannerIconPosition, BannerItem } from './types'
</script>

<script setup lang="ts">
import type { BannerIconPosition, BannerItem } from './types'
import { computed, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import Button from '../../Basics/Button/index.vue'

defineOptions({ name: 'SeedBanner' })


const activeIndex = defineModel<number>('index', { default: 0 })

const props = withDefaults(
  defineProps<{
    /** 标题（单条模式；有 items 时以条目为准） */
    title?: string
    /** 描述（可选） */
    description?: string
    /**
     * 图标：阿里 iconfont 类名，或 png / jpeg / webp / svg 图片地址
     * 与 #icon 二选一，插槽优先
     */
    icon?: string
    /** 图标位置：right 右侧（默认）/ left 左侧 */
    iconPosition?: BannerIconPosition
    /** 按钮文案（可选；有 #action 时不渲染内置按钮） */
    buttonText?: string
    /** 内置按钮禁用 */
    buttonDisabled?: boolean
    /** 轮播数据（≥2 条进入轮播；1 条等同单条） */
    items?: BannerItem[]
    /** 自动轮播（仅多条时生效，默认开） */
    autoplay?: boolean
    /** 轮播间隔 ms（默认 4000） */
    interval?: number
    /** 显示指示点（仅多条时，默认开） */
    showDots?: boolean
    /** 启用上一页 / 下一页箭头（仅多条；默认开，平时隐藏，悬停才显示） */
    showArrows?: boolean
    /** 悬停暂停自动轮播（默认开） */
    pauseOnHover?: boolean
  }>(),
  {
    title: '',
    description: '',
    icon: '',
    iconPosition: 'right',
    buttonText: '',
    buttonDisabled: false,
    items: () => [],
    autoplay: true,
    interval: 4000,
    showDots: true,
    showArrows: true,
    pauseOnHover: true,
  },
)

const emit = defineEmits<{
  /** 内置按钮点击（回传当前条目与下标） */
  click: [payload: { item: BannerItem; index: number; event: MouseEvent }]
  /** 轮播切换 */
  change: [index: number]
}>()

const slots = useSlots()
const hovering = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const slides = computed<BannerItem[]>(() => {
  if (props.items.length) return props.items
  if (!props.title.trim()) return []
  return [
    {
      title: props.title,
      description: props.description,
      icon: props.icon,
      iconPosition: props.iconPosition,
      buttonText: props.buttonText,
      buttonDisabled: props.buttonDisabled,
    },
  ]
})

const isCarousel = computed(() => slides.value.length > 1)

const current = computed(() => {
  const list = slides.value
  if (!list.length) return null
  const i = Math.min(Math.max(activeIndex.value, 0), list.length - 1)
  return list[i] ?? null
})

function itemKey(item: BannerItem, index: number) {
  return item.key ?? index
}

function resolveIconPosition(item: BannerItem): BannerIconPosition {
  return item.iconPosition ?? props.iconPosition
}

function isImageIcon(icon?: string) {
  const value = icon?.trim()
  if (!value) return false
  if (/^(https?:|data:|blob:|\/|\.\/)/i.test(value)) return true
  return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(value)
}

function isFontIcon(icon?: string) {
  return Boolean(icon?.trim()) && !isImageIcon(icon)
}

function showMedia(item: BannerItem, index: number) {
  if (slots.icon) return true
  return isImageIcon(item.icon) || isFontIcon(item.icon)
}

function showAction(item: BannerItem) {
  if (slots.action) return true
  return Boolean(item.buttonText?.trim())
}

function goTo(index: number) {
  if (!slides.value.length) return
  const next = ((index % slides.value.length) + slides.value.length) % slides.value.length
  if (next === activeIndex.value) return
  activeIndex.value = next
  emit('change', next)
}

function nextSlide() {
  goTo(activeIndex.value + 1)
}

function prevSlide() {
  goTo(activeIndex.value - 1)
}

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function startTimer() {
  clearTimer()
  if (!props.autoplay || !isCarousel.value) return
  if (props.pauseOnHover && hovering.value) return
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }
  const ms = Math.max(1200, props.interval || 4000)
  timer = setInterval(() => nextSlide(), ms)
}

function onEnter() {
  hovering.value = true
  if (props.pauseOnHover) clearTimer()
}

function onLeave() {
  hovering.value = false
  if (props.pauseOnHover) startTimer()
}

function onButtonClick(item: BannerItem, index: number, event: MouseEvent) {
  if (item.buttonDisabled) return
  emit('click', { item, index, event })
}

watch(
  () => [slides.value.length, props.autoplay, props.interval, props.pauseOnHover, hovering.value] as const,
  () => {
    if (activeIndex.value >= slides.value.length) {
      activeIndex.value = Math.max(0, slides.value.length - 1)
    }
    startTimer()
  },
)

onMounted(() => startTimer())
onBeforeUnmount(() => clearTimer())
</script>

<template>
  <div
    v-if="slides.length"
    class="senro-banner"
    :class="{
      'senro-banner--carousel': isCarousel,
      'is-hover': hovering,
    }"
    role="region"
    :aria-label="current?.title || '横幅'"
    :aria-roledescription="isCarousel ? 'carousel' : undefined"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
  >
    <div class="senro-banner__stage">
      <div class="senro-banner__viewport">
        <div
          v-for="(item, index) in slides"
          :key="itemKey(item, index)"
          class="senro-banner__slide"
          :class="[
            `senro-banner--icon-${resolveIconPosition(item)}`,
            { 'is-active': index === activeIndex },
          ]"
          :aria-hidden="isCarousel ? index !== activeIndex : undefined"
        >
          <div class="senro-banner__body">
            <h3 class="senro-banner__title">{{ item.title }}</h3>
            <p v-if="item.description" class="senro-banner__desc">{{ item.description }}</p>
            <div v-if="showAction(item)" class="senro-banner__action">
              <slot name="action" :item="item" :index="index">
                <Button
                  type="primary"
                  size="small"
                  :disabled="item.buttonDisabled"
                  @click="onButtonClick(item, index, $event)"
                >
                  {{ item.buttonText }}
                </Button>
              </slot>
            </div>
          </div>

          <div v-if="showMedia(item, index)" class="senro-banner__media" aria-hidden="true">
            <span v-if="slots.icon" class="senro-banner__icon senro-banner__icon--slot">
              <slot name="icon" :item="item" :index="index" />
            </span>
            <img
              v-else-if="isImageIcon(item.icon)"
              class="senro-banner__icon"
              :src="item.icon"
              alt=""
              referrerpolicy="no-referrer"
              loading="lazy"
            >
            <i
              v-else-if="isFontIcon(item.icon)"
              class="iconfont senro-banner__icon senro-banner__icon--font"
              :class="item.icon"
            />
          </div>
        </div>
      </div>

      <template v-if="isCarousel && showArrows">
        <button
          type="button"
          class="senro-banner__arrow senro-banner__arrow--prev"
          aria-label="上一页"
          @click="prevSlide"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
            <path
              d="M10 3.5 5.5 8 10 12.5"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          class="senro-banner__arrow senro-banner__arrow--next"
          aria-label="下一页"
          @click="nextSlide"
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
            <path
              d="M6 3.5 10.5 8 6 12.5"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </template>
    </div>

    <div
      v-if="isCarousel && showDots"
      class="senro-banner__dots"
      role="tablist"
      aria-label="横幅分页"
    >
      <button
        v-for="(item, index) in slides"
        :key="`dot-${itemKey(item, index)}`"
        type="button"
        class="senro-banner__dot"
        :class="{ 'is-active': index === activeIndex }"
        role="tab"
        :aria-selected="index === activeIndex"
        :aria-label="`第 ${index + 1} 条`"
        @click="goTo(index)"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
