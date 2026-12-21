<!--
  业务说明：返回顶部组件
  - 页面滚动超过 300px 时显示（传入 target 时监听指定滚动容器）
 - 复用全局 Button 组件圆角胶囊（variant="pearl" + primary，Pearl 玻璃质感；纯图标 1:1）
  - 图标 / 「置顶」文字二选一渲染（悬停切换，触屏端文字常显），
    确保按钮内任意时刻只有一个 flex 子项，图标恒居圆心（不依赖 display:none 级联）
  - 默认 Teleport 到 body 固定于视口右下角，点击后平滑滚动到页面顶部
  - inline：容器内锚定模式——不 Teleport，绝对定位在滚动容器内右下角
    （容器需 position: relative；适合弹层 / 演示等局部滚动场景）
-->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, type PropType } from 'vue'

defineOptions({ name: 'SeedBackToTop' })


/** 滚动监听目标：缺省监听 window（整页滚动）；传入滚动容器元素时改为容器内滚动 */
const props = defineProps({
  target: { type: Object as PropType<HTMLElement | null>, default: null },
  /** 右侧定位偏移（可选）：页面存在右侧固定栏（如帮助文档目录栏）时让位，避免按钮压在固定栏上 */
  right: { type: String, default: '' },
  /** 容器内锚定模式：不 Teleport 到 body，绝对定位在滚动容器内右下角 */
  inline: { type: Boolean, default: false },
})

/** 是否显示按钮 */
const visible = ref(false)

/** 是否处于悬停（悬停时图标切换为「置顶」文字） */
const hovering = ref(false)

/** 设备是否支持悬停（触屏端不支持，文字常显） */
const canHover = ref(true)

/** 当前渲染文字（而非图标） */
const showText = computed(() => hovering.value || !canHover.value)

let hoverQuery: MediaQueryList | null = null
function onHoverQueryChange(e: MediaQueryListEvent) {
  canHover.value = e.matches
}

function scrollToTop() {
  if (props.target) {
    props.target.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
    return
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

function onScroll() {
  visible.value = (props.target ? props.target.scrollTop : window.scrollY) > 300
}

/** 绑定 / 解绑滚动监听（target 变化时切换监听对象） */
function bindScroll(el: HTMLElement | null) {
  if (el) el.addEventListener('scroll', onScroll, { passive: true })
  else window.addEventListener('scroll', onScroll, { passive: true })
}

function unbindScroll(el: HTMLElement | null) {
  if (el) el.removeEventListener('scroll', onScroll)
  else window.removeEventListener('scroll', onScroll)
}

watch(
  () => props.target,
  (next, prev) => {
    unbindScroll(prev ?? null)
    bindScroll(next ?? null)
    onScroll()
  },
)

onMounted(() => {
  bindScroll(props.target)
  // puffseed：悬停能力探测——触屏端（hover: none）文字常显，避免只剩无说明的图标
  hoverQuery = window.matchMedia('(hover: hover)')
  canHover.value = hoverQuery.matches
  hoverQuery.addEventListener('change', onHoverQueryChange)
})

onUnmounted(() => {
  unbindScroll(props.target)
  hoverQuery?.removeEventListener('change', onHoverQueryChange)
})
</script>

<template>
  <Teleport to="body" :disabled="inline">
    <Transition name="fade">
      <!--
        外层壳承载定位：Teleport 到 body 后，若把 class 写在 SeedButton 上，
        父组件 scoped 定位样式可能挂不到子根节点，按钮会落在文档流末尾（表现为左下角）。
      -->
      <div
        v-if="visible"
        class="back-to-top"
        :class="{ 'back-to-top--inline': inline }"
        :style="right ? { right } : undefined"
      >
        <SeedButton
          type="primary"
          aria-label="返回顶部"
          variant="pearl"
          @click="scrollToTop"
          @mouseenter="hovering = true"
          @mouseleave="hovering = false"
        >
          <template v-if="showText" #default>
            <span class="back-to-top__text">置顶</span>
          </template>
          <template v-else #icon>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
              <path
                d="M12 19V5m0 0-6 6m6-6 6 6"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </template>
        </SeedButton>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
