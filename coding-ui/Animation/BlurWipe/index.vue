<!--
  业务说明：coding-ui · 全屏模糊扫过过渡（Blur Wipe）
  - 用途：视图 / 模式切换时，一道磨砂模糊带横向扫过全屏，柔化内容更替
  - 能力：`play(direction?)` 触发；`ltr` 左→右 / `rtl` 右→左；可配时长 / 模糊 / 带宽 / 层级
  - 视觉：backdrop-filter 磨砂 + mask 羽化边缘（对齐 MasterGo 类产品模糊帘）
  - 约定：不写死业务路由；调用方决定何时 play、传何方向；prefers-reduced-motion 降级短促淡雾

  ========== 使用示例 ==========
  <SeedBlurWipe ref="wipeRef" :duration="1700" />
  await wipeRef.play('ltr') // 左→右
  await wipeRef.play('rtl') // 右→左
-->
<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="senro-blur-wipe"
      :class="{ 'senro-blur-wipe--reduced': reducedMotion }"
      :style="rootStyle"
      aria-hidden="true"
    >
      <div
        class="senro-blur-wipe__band"
        :class="[
          `senro-blur-wipe__band--${direction}`,
          { 'senro-blur-wipe__band--run': running },
        ]"
        :style="bandStyle"
        @animationend="handleAnimationEnd"
      />
    </div>
  </Teleport>
</template>

<script lang="ts">
export type { BlurWipeDirection } from './types'
</script>

<script setup lang="ts">
import type { BlurWipeDirection } from './types'
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

defineOptions({ name: 'SeedBlurWipe' })




const props = withDefaults(
  defineProps<{
    /** 扫过时长（ms） */
    duration?: number
    /** 模糊半径（px） */
    blur?: number
    /** 模糊带宽（CSS 长度，相对视口） */
    bandWidth?: string
    /** 叠层层级 */
    zIndex?: number
    /** 磨砂带轻微着色（提高可读对比，可用 Token） */
    tint?: string
    /** 默认方向（可被 play(direction) 覆盖） */
    direction?: BlurWipeDirection
  }>(),
  {
    duration: 1700,
    /** 介于清晰与重糊之间的中档磨砂 */
    blur: 14,
    /**
     * 略宽于视口：左右羽化段需要余量，扫过中段仍能铺满，
     * 避免 100vw + 短 mask 导致收尾齐边生硬
     */
    bandWidth: '120vw',
    zIndex: 4800,
    tint: 'color-mix(in srgb, var(--bg, #fff) 22%, transparent)',
    direction: 'ltr',
  },
)

const emit = defineEmits<{
  /** 开始扫过 */
  start: [direction: BlurWipeDirection]
  /** 扫过结束 */
  end: [direction: BlurWipeDirection]
}>()

const visible = ref(false)
const running = ref(false)
const reducedMotion = ref(false)
const direction = ref<BlurWipeDirection>(props.direction)

let endTimer: ReturnType<typeof setTimeout> | null = null
let resolvePlay: (() => void) | null = null

const rootStyle = computed(() => ({
  zIndex: String(props.zIndex),
  '--sbw-duration': `${Math.max(120, props.duration)}ms`,
  '--sbw-blur': `${Math.max(0, props.blur)}px`,
  '--sbw-width': props.bandWidth,
  '--sbw-tint': props.tint,
}))

const bandStyle = computed(() => ({
  width: props.bandWidth,
}))

function clearEndTimer() {
  if (endTimer !== null) {
    clearTimeout(endTimer)
    endTimer = null
  }
}

function finish() {
  if (!visible.value && !resolvePlay) return
  clearEndTimer()
  running.value = false
  visible.value = false
  emit('end', direction.value)
  const done = resolvePlay
  resolvePlay = null
  done?.()
}

function handleAnimationEnd(event: AnimationEvent) {
  if (event.target !== event.currentTarget) return
  finish()
}

function normalizeDirection(value?: BlurWipeDirection): BlurWipeDirection {
  return value === 'rtl' ? 'rtl' : 'ltr'
}

/**
 * 播放一次模糊扫过；再次调用会打断并重开。
 * @param dir `ltr` 左→右（默认）· `rtl` 右→左
 */
function play(dir?: BlurWipeDirection): Promise<void> {
  if (typeof window !== 'undefined') {
    reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  direction.value = normalizeDirection(dir ?? props.direction)

  clearEndTimer()
  if (resolvePlay) {
    const prev = resolvePlay
    resolvePlay = null
    prev()
  }

  return new Promise((resolve) => {
    resolvePlay = resolve
    visible.value = true
    running.value = false
    emit('start', direction.value)

    void nextTick(() => {
      requestAnimationFrame(() => {
        running.value = true
        const ms = reducedMotion.value ? Math.min(180, props.duration) : Math.max(120, props.duration)
        endTimer = setTimeout(finish, ms + 80)
      })
    })
  })
}

onBeforeUnmount(() => {
  clearEndTimer()
  if (resolvePlay) {
    const done = resolvePlay
    resolvePlay = null
    done()
  }
})

defineExpose({ play })
</script>

<style lang="scss" scoped src="./index.scss"></style>
