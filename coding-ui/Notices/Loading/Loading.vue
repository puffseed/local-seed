<!--
  业务说明：coding-ui · 全局【加载】组件（Loading）
  - 类型（type）：
    · brand（默认，图4）：站名手写揭示 +「加载中…」
    · dots / squares / wifi / bar / orbit / bike / heart / keyboard
  - local：absolute 铺满父容器；否则 fixed 全屏磨砂层
  - 时效函数经 `@/coding-ui` 或目录 barrel 导出

  ========== 使用示例 ==========
  <SeedLoading v-if="loading" site-name="LocalSeed" />
  <SeedLoading type="dots" local />
  <SeedLoading type="wifi" text="Searching" />
-->
<script lang="ts">
export type { LoadingType, LoadingTiming } from './types'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { resolveLoadingTiming } from './loadingTiming'
import type { LoadingType } from './types'

defineOptions({ name: 'SeedLoading' })

const props = withDefaults(
  defineProps<{
    /** 形态 */
    type?: LoadingType
    /** 站名（brand） */
    siteName?: string
    /** 提示文案 */
    text?: string
    /** 局部模式 */
    local?: boolean
  }>(),
  {
    type: 'brand',
    siteName: '',
    text: '加载中',
    local: false,
  },
)

const timing = computed(() => resolveLoadingTiming(props.siteName))

const writeStyle = computed(() => {
  const { delayMs, cycleMs } = timing.value
  const strokeDur = Math.round(cycleMs * 0.58)
  const fillDur = Math.round(cycleMs * 0.5)
  const fillDelay = delayMs + Math.round(cycleMs * 0.32)
  return {
    '--stroke-dur': `${strokeDur}ms`,
    '--stroke-delay': `${delayMs}ms`,
    '--fill-dur': `${fillDur}ms`,
    '--fill-delay': `${fillDelay}ms`,
  }
})

const stageStyle = computed(() => (props.type === 'brand' ? writeStyle.value : undefined))
</script>

<template>
  <div
    class="senro-loading"
    :class="[`senro-loading--${type}`, { 'senro-loading--local': local }]"
    role="status"
    aria-live="polite"
    :aria-label="text"
    :style="stageStyle"
  >
    <!-- brand：图4 默认 -->
    <div v-if="type === 'brand'" class="senro-loading__stage">
      <div v-if="siteName" class="senro-loading__name" role="img" :aria-label="siteName">
        <span class="senro-loading__name-stroke" aria-hidden="true">{{ siteName }}</span>
        <span class="senro-loading__name-fill" aria-hidden="true">{{ siteName }}</span>
      </div>
      <p class="senro-loading__text">
        {{ text }}<span class="senro-loading__dots" aria-hidden="true"><i /><i /><i /></span>
      </p>
    </div>

    <!-- dots -->
    <div v-else-if="type === 'dots'" class="senro-ld-dots" aria-hidden="true">
      <div v-for="n in 8" :key="n" class="senro-ld-dots__dot" />
    </div>

    <!-- squares -->
    <div v-else-if="type === 'squares'" class="senro-ld-squares" aria-hidden="true">
      <div v-for="n in 9" :key="n" class="senro-ld-squares__cell" :data-i="n" />
    </div>

    <!-- wifi -->
    <div v-else-if="type === 'wifi'" class="senro-ld-wifi">
      <svg class="senro-ld-wifi__outer" viewBox="0 0 86 86" aria-hidden="true">
        <circle class="back" cx="43" cy="43" r="40" />
        <circle class="front" cx="43" cy="43" r="40" />
      </svg>
      <svg class="senro-ld-wifi__middle" viewBox="0 0 60 60" aria-hidden="true">
        <circle class="back" cx="30" cy="30" r="27" />
        <circle class="front" cx="30" cy="30" r="27" />
      </svg>
      <svg class="senro-ld-wifi__inner" viewBox="0 0 34 34" aria-hidden="true">
        <circle class="back" cx="17" cy="17" r="14" />
        <circle class="front" cx="17" cy="17" r="14" />
      </svg>
      <div class="senro-ld-wifi__text" :data-text="text || 'Searching'" />
    </div>

    <!-- bar -->
    <div v-else-if="type === 'bar'" class="senro-ld-bar">
      <div class="senro-ld-bar__text">
        {{ text }}<span class="dot">.</span><span class="dot">.</span><span class="dot">.</span>
      </div>
      <div class="senro-ld-bar__track">
        <div class="senro-ld-bar__fill">
          <div class="senro-ld-bar__stripes">
            <span v-for="n in 10" :key="n" />
          </div>
        </div>
      </div>
    </div>

    <!-- orbit -->
    <div v-else-if="type === 'orbit'" class="senro-ld-orbit" aria-hidden="true">
      <div class="senro-ld-orbit__face"><div class="senro-ld-orbit__circle" /></div>
      <div class="senro-ld-orbit__face"><div class="senro-ld-orbit__circle" /></div>
    </div>

    <!-- bike -->
    <svg
      v-else-if="type === 'bike'"
      class="senro-ld-bike"
      viewBox="0 0 48 30"
      width="48"
      height="30"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1">
        <g transform="translate(9.5,19)">
          <circle class="tire" r="9" stroke-dasharray="56.549 56.549" />
          <g class="spokes-spin" stroke-dasharray="31.416 31.416" stroke-dashoffset="-23.562">
            <circle class="spokes" r="5" />
            <circle class="spokes" r="5" transform="rotate(180,0,0)" />
          </g>
        </g>
        <g transform="translate(24,19)">
          <g class="pedals-spin" stroke-dasharray="25.133 25.133" stroke-dashoffset="-21.991" transform="rotate(67.5,0,0)">
            <circle class="pedals" r="4" />
            <circle class="pedals" r="4" transform="rotate(180,0,0)" />
          </g>
        </g>
        <g transform="translate(38.5,19)">
          <circle class="tire" r="9" stroke-dasharray="56.549 56.549" />
          <g class="spokes-spin" stroke-dasharray="31.416 31.416" stroke-dashoffset="-23.562">
            <circle class="spokes" r="5" />
            <circle class="spokes" r="5" transform="rotate(180,0,0)" />
          </g>
        </g>
        <polyline class="seat" points="14 3,18 3" stroke-dasharray="5 5" />
        <polyline class="body" points="16 3,24 19,9.5 19,18 8,34 7,24 19" stroke-dasharray="79 79" />
        <path class="handlebars" d="m30,2h6s1,0,1,1-1,1-1,1" stroke-dasharray="10 10" />
        <polyline class="front" points="32.5 2,38.5 19" stroke-dasharray="19 19" />
      </g>
    </svg>

    <!-- heart -->
    <svg
      v-else-if="type === 'heart'"
      class="senro-ld-heart"
      viewBox="-5 -5 278 56"
      aria-hidden="true"
    >
      <g transform="translate(29.1 -127.42)">
        <path
          class="line"
          pathLength="1"
          d="M-28.73 167.2c26.43 9.21 68.46-9.46 85.45-12.03 18.45-2.78 32.82 4.86 28.75 9.83-3.82 4.66-25.77-21.18-14.81-31.5 9.54-8.98 17.64 10.64 16.42 17.06-1.51-6.2 2.95-26.6 14.74-22.11 11.7 4.46-4.33 49.03-15.44 44.08-6.97-3.1 15.44-16.26 26.1-16 23.03.56 55.6 27.51 126.63 3.36"
        />
        <path
          class="point"
          pathLength="1"
          d="M-28.73 167.2c26.43 9.21 68.46-9.46 85.45-12.03 18.45-2.78 32.82 4.86 28.75 9.83-3.82 4.66-25.77-21.18-14.81-31.5 9.54-8.98 17.64 10.64 16.42 17.06-1.51-6.2 2.95-26.6 14.74-22.11 11.7 4.46-4.33 49.03-15.44 44.08-6.97-3.1 15.44-16.26 26.1-16 23.03.56 55.6 27.51 126.63 3.36"
        />
      </g>
    </svg>

    <!-- keyboard -->
    <div v-else-if="type === 'keyboard'" class="senro-ld-kb" aria-hidden="true">
      <svg width="100" height="100" viewBox="0 0 64 40" fill="none">
        <rect x="2" y="2" width="60" height="36" rx="4" pathLength="100" class="track" />
        <rect x="2" y="2" width="60" height="36" rx="4" pathLength="100" class="car" />
        <g class="keys">
          <rect x="8" y="8" width="6" height="5" rx="1" />
          <rect x="16" y="8" width="6" height="5" rx="1" />
          <rect x="24" y="8" width="6" height="5" rx="1" />
          <rect x="32" y="8" width="6" height="5" rx="1" />
          <rect x="40" y="8" width="6" height="5" rx="1" />
          <rect x="48" y="8" width="8" height="5" rx="1" />
          <rect x="8" y="16" width="6" height="5" rx="1" />
          <rect x="16" y="16" width="6" height="5" rx="1" />
          <rect x="24" y="16" width="6" height="5" rx="1" />
          <rect x="32" y="16" width="6" height="5" rx="1" />
          <rect x="40" y="16" width="6" height="5" rx="1" />
          <rect x="48" y="16" width="8" height="5" rx="1" />
          <rect x="8" y="24" width="8" height="5" rx="1" />
          <rect x="18" y="24" width="6" height="5" rx="1" />
          <rect x="26" y="24" width="18" height="5" rx="1" />
          <rect x="46" y="24" width="10" height="5" rx="1" />
        </g>
      </svg>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./Loading.scss"></style>
<style lang="scss" scoped src="./Loading-variants.scss"></style>
