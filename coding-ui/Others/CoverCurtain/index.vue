<!--
  业务说明：coding-ui · 全局【封面幕布】组件
  - 用途：进入型页面的沉浸式封面（AI社群 / 轻工具市场等），左右两片幕布向两侧拉开放行正式内容
  - 能力：整幅背景壁纸（左右各持一份，拼接即完整封面）、大标题 / 标语 / 进入按钮 / 署名插槽
  - 交互：点击「进入」→ 幕布滑开 + 内容淡出，动画结束派发 leave-end（供父级切换视图）；
    开幕 / 结束前释放焦点并钉住滚动位置，避免 inert 与卸载时浏览器 scrollIntoView 导致页面上跳
  - 页脚联动（可选 syncFooter，默认 true）：幕布挂载经本组件模块级计数（普通 script 块内联），
    应用根用 useCoverCurtainVisible 隐藏页脚，避免层叠穿透；不依赖 Nuxt useState，跨项目可复用
  - 约定：open 受控；样式统一走 Token

  ========== 使用示例 ==========
  <SeedCoverCurtain
    :cover="coverUrl"
    title="轻工具"
    slogan="即开即用"
    enter-text="进入工具市场"
    @enter="handleEnter"
    @leave-end="handleLeaveEnd"
  />
-->
<script lang="ts">
/**
 * 幕布挂载计数（模块级单例，内联于本组件普通 <script> 块）
 * - CoverCurtain 在 syncFooter 开启时 retain / release
 * - 应用根经 useCoverCurtainVisible 隐藏页脚，避免幕布被页脚穿透
 */
import { computed, onBeforeUnmount, onMounted, readonly, ref, watch, type ComputedRef, type DeepReadonly, type Ref } from 'vue'

const mountCount = ref(0)

/** 幕布挂载（配对 release） */
export function retainCoverCurtain(): void {
  mountCount.value += 1
}

/** 幕布卸载（兜底归零，防并发残留负数） */
export function releaseCoverCurtain(): void {
  mountCount.value = Math.max(0, mountCount.value - 1)
}

/** 当前是否有幕布处于挂载态（应用根据此隐藏页脚） */
export function useCoverCurtainVisible(): {
  count: DeepReadonly<Ref<number>>
  visible: ComputedRef<boolean>
} {
  return {
    count: readonly(mountCount),
    visible: computed(() => mountCount.value > 0),
  }
}
</script>

<script setup lang="ts">
defineOptions({ name: 'SeedCoverCurtain' })

const props = withDefaults(
  defineProps<{
    /** 是否已拉开（受控） */
    open?: boolean
    /** 背景壁纸地址（左右两片各持整幅，拼接后为完整一幅） */
    cover?: string
    /** 大标题 */
    title?: string
    /** 标语 */
    slogan?: string
    /** 署名（右下角） */
    credit?: string
    /** 进入按钮文案 */
    enterText?: string
    /** 是否展示进入按钮 */
    showEnter?: boolean
    /** 无障碍标签 */
    ariaLabel?: string
    /** 层级 */
    zIndex?: number
    /** 是否同步应用页脚显隐（跨项目可关） */
    syncFooter?: boolean
  }>(),
  {
    open: false,
    cover: '',
    title: '',
    slogan: '',
    credit: '',
    enterText: '进入',
    showEnter: true,
    ariaLabel: '封面幕布',
    zIndex: 90,
    syncFooter: true,
  },
)

const emit = defineEmits<{
  /** 用户点击进入按钮（幕布开始拉开） */
  enter: []
  /** 幕布拉开动画结束 */
  'leave-end': []
}>()

/** 幕布滑开动画时长（与 CSS transition 保持一致） */
const CURTAIN_DURATION = 1000

/** 内部拉开状态（受控 open 之外的兜底：由进入按钮直接触发） */
const leaving = ref(false)

/** 是否处于拉开状态 */
const isOpen = computed(() => props.open || leaving.value)

/** 壁纸是否就绪 */
const hasCover = computed(() => Boolean(props.cover))

/** 壁纸背景样式（未就绪时仅渐变底，避免闪现占位图） */
const wallStyle = computed(() => (props.cover ? { backgroundImage: `url(${props.cover})` } : undefined))

/** 幕布容器样式 */
const rootStyle = computed(() => ({ zIndex: String(props.zIndex) }))

/** 动画结束定时器 */
let leaveTimer: ReturnType<typeof setTimeout> | undefined

/* ===== 页脚联动：模块级计数（本组件普通 script 块内联），应用根自行订阅 ===== */
onMounted(() => {
  if (props.syncFooter) retainCoverCurtain()
})

onBeforeUnmount(() => {
  if (props.syncFooter) releaseCoverCurtain()
})

/** 幕布是否已完成拉开（动画结束后整层隐藏，避免常驻覆盖层） */
const settled = ref(false)

/**
 * 释放当前焦点：开幕时根节点会加 inert，若「进入」按钮仍持焦，浏览器会把焦点挪到页头等元素
 * 并 scrollIntoView，表现为拉开幕布后页面自动上滚；卸载前同样先失焦，避免焦点回落再跳一次
 */
function releaseFocus(): void {
  const el = document.activeElement
  if (el instanceof HTMLElement && el !== document.body) {
    el.blur()
  }
}

/** 拉开开始 / 结束：统一在此调度动画结束回调与整层隐藏 */
watch(isOpen, (open) => {
  if (leaveTimer) clearTimeout(leaveTimer)
  if (open) {
    releaseFocus()
    leaveTimer = setTimeout(() => {
      settled.value = true
      const scrollY = window.scrollY
      releaseFocus()
      emit('leave-end')
      // 父级卸载幕布后会恢复页脚 / 主容器 padding，下一帧钉回原滚动位置，避免布局跳动连带上滚
      requestAnimationFrame(() => {
        window.scrollTo(0, scrollY)
      })
    }, CURTAIN_DURATION)
  } else {
    settled.value = false
  }
})

/** 点击进入：幕布滑开并通知父级 */
function handleEnter() {
  if (isOpen.value) return
  // 先失焦再置 inert，阻断「进入」按钮失焦时的原生滚入视口
  releaseFocus()
  leaving.value = true
  emit('enter')
}

onBeforeUnmount(() => {
  if (leaveTimer) clearTimeout(leaveTimer)
})
</script>

<template>
  <div
    class="senro-curtain"
    :class="{
      'senro-curtain--open': isOpen,
      'senro-curtain--settled': settled,
      'senro-curtain--photo': hasCover,
    }"
    :style="rootStyle"
    :inert="isOpen"
    :aria-label="ariaLabel"
  >
    <!-- 左幕布：持整幅壁纸左半 -->
    <div class="senro-curtain__half senro-curtain__half--left" aria-hidden="true">
      <div class="senro-curtain__wall senro-curtain__wall--left" :style="wallStyle" />
    </div>

    <!-- 右幕布：持整幅壁纸右半 -->
    <div class="senro-curtain__half senro-curtain__half--right" aria-hidden="true">
      <div class="senro-curtain__wall senro-curtain__wall--right" :style="wallStyle" />
    </div>

    <!-- 中央内容栈（开幕时整体淡出） -->
    <div class="senro-curtain__inner">
      <h1 v-if="title || $slots.title" class="senro-curtain__title">
        <span class="senro-curtain__title-text">
          <slot name="title">{{ title }}</slot>
        </span>
      </h1>

      <p v-if="slogan || $slots.slogan" class="senro-curtain__slogan anim anim-fade-in-up">
        <slot name="slogan">{{ slogan }}</slot>
      </p>

      <!-- 进入按钮：统一使用 coding-ui【按钮】组件（圆角 · 主要 · 大尺寸） -->
      <SeedButton
        v-if="showEnter"
        type="primary"
        size="large"
        variant="pearl"
        class="senro-curtain__enter anim anim-fade-in-up"
        @click="handleEnter"
      >
        <slot name="enter">{{ enterText }}</slot>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path
            d="M5 12h14m0 0-6-6m6 6-6 6"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </SeedButton>

      <slot name="extra" />
    </div>

    <!-- 署名 -->
    <span v-if="credit || $slots.credit" class="senro-curtain__credit" aria-hidden="true">
      <slot name="credit">{{ credit }}</slot>
    </span>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
