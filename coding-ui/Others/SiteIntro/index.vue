<!--
  业务说明：进站开场动画（SiteIntro）
  - 参考 qijishow.com 进入站点的首屏开场：全屏磨砂玻璃遮罩，居中演示品牌后淡出
  - 演示时间线（总时长约 3.6s）：
  *   0.00s 遮罩淡入（0.25s）
  *   0.15s AIQ 品牌方块弹入（缩放 + 上浮，Apple 缓动）
  *   0.45s 站名「波仔椿」SVG 文本描边勾勒（1.5s，描边完成后填充渐显）
  *   2.00s slogan「一人公司 · AI 与设计」上浮淡入
  *   2.90s 遮罩整体淡出并轻微放大（0.7s），随后移除 DOM
  - 仅整页首次挂载播放一次（SPA 路由切换不重播）；刷新后重新播放
  - 尊重系统「减弱动态效果」偏好：直接跳过，不播动画
  - 深浅色外观自动适配：遮罩 / 描边 / 文本全部引用主题 Token
  - 品牌文案由 props 注入（logo / siteName / slogan），跨项目可复用
  - 跳过开场：优先 `skip` / `routeName` + `skipRouteNames`；不强制依赖 vue-router
-->
<script setup lang="ts">
import { getCurrentInstance, onBeforeUnmount, onMounted, ref } from 'vue'

defineOptions({ name: 'SeedSiteIntro' })


const props = withDefaults(
  defineProps<{
    /** 品牌方块文案（如 AIQ） */
    logo?: string
    /** 站名（描边动画） */
    siteName?: string
    /** 标语 */
    slogan?: string
    /** 强制跳过开场（业务侧自行判定） */
    skip?: boolean
    /**
     * 当前路由 name（推荐由业务传入，避免组件硬依赖 vue-router）
     * - 与 skipRouteNames 联用
     */
    routeName?: string
    /** 跳过开场的路由 name 列表 */
    skipRouteNames?: string[]
  }>(),
  {
    logo: '',
    siteName: '',
    slogan: '',
    skip: false,
    routeName: '',
    skipRouteNames: () => [],
  },
)

/** 开场阶段：playing 演示中 → leaving 遮罩淡出 → done 已移除 */
const phase = ref<'playing' | 'leaving' | 'done'>('playing')

/** 各阶段切换的计时器（卸载时清理） */
let leaveTimer = 0
let doneTimer = 0

/** 解析当前路由名：props 优先；否则尝试读取已安装的 vue-router（无则空串） */
function resolveRouteName(): string {
  if (props.routeName) return props.routeName
  const router = getCurrentInstance()?.appContext.config.globalProperties.$router as
    | { currentRoute?: { value?: { name?: unknown } } }
    | undefined
  return String(router?.currentRoute?.value?.name || '')
}

onMounted(() => {
  if (props.skip) {
    phase.value = 'done'
    return
  }
  const name = resolveRouteName()
  if (props.skipRouteNames.includes(name)) {
    phase.value = 'done'
    return
  }
  // 减弱动态效果偏好：跳过整段开场，内容直接可见
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    phase.value = 'done'
    return
  }
  // 2.9s：遮罩开始淡出；3.6s：动画收尾后移除 DOM
  leaveTimer = window.setTimeout(() => (phase.value = 'leaving'), 2900)
  doneTimer = window.setTimeout(() => (phase.value = 'done'), 3600)
})

onBeforeUnmount(() => {
  window.clearTimeout(leaveTimer)
  window.clearTimeout(doneTimer)
})
</script>

<template>
  <div
    v-if="phase !== 'done'"
    class="site-intro"
    :class="{ 'is-leaving': phase === 'leaving' }"
    aria-hidden="true"
  >
    <div class="site-intro__stage">
      <!-- 品牌方块：与页头 LOGO 同构，开场放大居中演示 -->
      <span v-if="logo" class="site-intro__logo">{{ logo }}</span>

      <!-- 站名：SVG 文本描边勾勒 → 填充渐显（对应 qijishow 的矢量标题描边动画） -->
      <svg
        class="site-intro__name"
        viewBox="0 0 320 110"
        role="img"
        :aria-label="siteName"
      >
        <text
          class="site-intro__name-text"
          x="160"
          y="84"
          text-anchor="middle"
          textLength="272"
          lengthAdjust="spacing"
        >
          {{ siteName }}
        </text>
      </svg>

      <!-- slogan：上浮淡入 -->
      <p v-if="slogan" class="site-intro__slogan">{{ slogan }}</p>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
