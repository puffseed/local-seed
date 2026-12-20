<!--
  业务说明：访问提示缺省页（VisitNotice）
  - 参考 CNB 外链前置层：跳转第三方链接前，新窗口先整页展示「即将离开本站」安全提示，
    用户点击「继续访问」后才进入目标页（emit continue，由宿主页决定跳转方式）
  - 结构：警示插画（盾牌 + 感叹号 + 等距底座）→ 自动访问倒计时 → 提示标题 → 目标链接 → 继续访问按钮
  - 仅放行 http(s) 目标：targetUrl 非法 / 缺失时按钮禁用并给出缺省文案，杜绝误跳
  - 自动访问：目标合法时 3s 倒计时（N秒后自动访问），归零自动 emit continue；目标非法不计时
  - 深浅色外观自动适配：文案 / 底座网格 / 警示盾牌全部引用主题 Token
    （盾牌为纯色 --primary 主题色：浅 / 深外观与特色主题切换时盾牌同步换色）
  - props 注入站点名与目标链接，跨项目可复用
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedVisitNotice' })


const props = withDefaults(
  defineProps<{
    /** 目标链接（仅 http(s) 绝对链接可继续访问） */
    targetUrl?: string
    /** 站点名称（提示标题中的「即将离开 xx」） */
    siteName?: string
  }>(),
  {
    targetUrl: '',
    siteName: '',
  },
)

const emit = defineEmits<{
  /** 用户点击「继续访问」且目标合法时触发（跳转行为由宿主页承担） */
  continue: []
}>()

/** 目标链接是否可继续访问（仅 http(s) 绝对链接） */
const isValidTarget = computed(() => {
  const target = String(props.targetUrl || '').trim()
  if (!/^https?:\/\//i.test(target)) return false
  try {
    const parsed = new URL(target)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
})

/** 提示标题：即将离开 {站点名}，请注意账号和财产安全 */
const noticeTitle = computed(
  () => `即将离开 ${props.siteName || '本站'}，请注意账号和财产安全`,
)

/** 点击继续访问（目标非法时不触发） */
function handleContinue() {
  if (!isValidTarget.value) return
  emit('continue')
}

/** 自动访问倒计时（秒）：目标合法时 3s 归零自动进入业务 */
const AUTO_REDIRECT_SECONDS = 3
const autoCountdown = ref(0)
let autoTimer: ReturnType<typeof setInterval> | null = null

function stopAutoCountdown() {
  if (autoTimer) {
    clearInterval(autoTimer)
    autoTimer = null
  }
}

function startAutoCountdown() {
  stopAutoCountdown()
  if (!isValidTarget.value) return
  autoCountdown.value = AUTO_REDIRECT_SECONDS
  autoTimer = setInterval(() => {
    autoCountdown.value -= 1
    if (autoCountdown.value <= 0) {
      stopAutoCountdown()
      handleContinue()
    }
  }, 1000)
}

/** 目标链接变化时重新计时（非法目标停止倒计时） */
watch(
  () => props.targetUrl,
  () => {
    if (isValidTarget.value) startAutoCountdown()
    else stopAutoCountdown()
  },
)

onMounted(startAutoCountdown)
onBeforeUnmount(stopAutoCountdown)
</script>

<template>
  <div class="visit-notice">
    <div class="visit-notice__stage">
      <!-- 警示插画：盾牌感叹号悬浮于等距底座之上（画布裁紧内容，底部无多余空白） -->
      <svg
        class="visit-notice__art"
        viewBox="0 0 240 175"
        aria-hidden="true"
      >
        <!-- 插画内容在裁紧的画布中垂直居中（内容 y 28~174，上下各留 12 余量） -->
        <g transform="translate(0 -14)">
          <!-- 等距底座：交叉网格线 + 三层菱形台面（颜色随主题分隔线色） -->
          <g class="visit-notice__art-base" fill="none" stroke="currentColor" stroke-width="1">
            <path d="M64 122 L176 122" opacity="0.28" />
            <path d="M44 132 L196 118" opacity="0.18" />
            <path d="M52 112 L188 138" opacity="0.18" />
            <path d="M36 134 L120 168 L204 134" opacity="0.35" />
            <path d="M50 144 L120 172 L190 144" opacity="0.22" />
            <path d="M68 153 L120 174 L172 153" opacity="0.12" />
          </g>
          <!-- 盾牌（纯色主题色，宽 100 × 高 104，接近 1:1 的宽扁比例） -->
          <path
            d="M120 28 C120 28 144 36 170 40 L170 88 C170 116 146 128 120 136 C94 128 70 116 70 88 L70 40 C96 36 120 28 120 28 Z"
            fill="var(--primary)"
          />
          <!-- 感叹号 -->
          <rect x="115" y="56" width="10" height="40" rx="5" fill="#FFFFFF" />
          <circle cx="120" cy="110" r="6" fill="#FFFFFF" />
        </g>
      </svg>

      <!-- 自动访问倒计时：目标合法时展示 N秒后自动访问 -->
      <p
        v-if="isValidTarget && autoCountdown > 0"
        class="visit-notice__countdown anim anim-fade-in-up"
      >
        {{ autoCountdown }}秒后自动访问
      </p>

      <!-- 提示标题 -->
      <p class="visit-notice__title anim anim-fade-in-up">{{ noticeTitle }}</p>

      <!-- 目标链接（访客可核对即将前往的地址） -->
      <p v-if="isValidTarget" class="visit-notice__url anim anim-fade-in-up">{{ targetUrl }}</p>
      <p v-else class="visit-notice__url anim anim-fade-in-up">链接无效或缺失，无法继续访问</p>

      <!-- 继续访问：圆角主要按钮；目标非法时禁用 -->
      <SeedButton
        class="visit-notice__continue anim anim-fade-in-up"
        type="primary"
        variant="pearl"
        :disabled="!isValidTarget"
        @click="handleContinue"
      >
        继续访问
      </SeedButton>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
