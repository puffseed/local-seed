<!--
  业务说明：coding-ui · 全局【音频播放器】（Datas）
  - 紧凑胶囊：播放/暂停 + 波形条 + 已播时长；底色走外观 Token（--surface-secondary）
  - src 为音频地址；无 src 时按钮禁用
  - 播放钮悬停：主色加深 + 轻微放大；波形为装饰脉冲（播放中加强动效）
  - @play / @pause / @ended 供业务接管

  ========== 使用示例 ==========
  <SeedAudioPlayer src="/demo.mp3" />
  <SeedAudioPlayer :src="url" aria-label="旁白试听" @ended="onEnded" />
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedAudioPlayer' })

const props = withDefaults(
  defineProps<{
    /** 音频地址 */
    src?: string
    /** 无障碍名称 */
    ariaLabel?: string
  }>(),
  {
    src: '',
    ariaLabel: '音频播放器',
  },
)

const emit = defineEmits<{
  play: []
  pause: []
  ended: []
}>()

const audioRef = ref<HTMLAudioElement | null>(null)
const playing = ref(false)
const currentSec = ref(0)

/** 波形条相对高度（装饰） */
const WAVE_BARS = [0.35, 0.7, 0.5, 1, 0.6, 0.35, 0.85, 0.5] as const

const timeLabel = computed(() => formatTime(currentSec.value))

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}

function syncPlaying() {
  const el = audioRef.value
  playing.value = Boolean(el && !el.paused && !el.ended)
}

async function toggle() {
  const el = audioRef.value
  if (!el || !props.src) return
  if (el.paused) {
    try {
      await el.play()
      emit('play')
    } catch {
      /* 自动播放策略等：保持暂停 */
    }
  } else {
    el.pause()
    emit('pause')
  }
  syncPlaying()
}

function onTimeUpdate() {
  currentSec.value = audioRef.value?.currentTime ?? 0
}

function onEnded() {
  playing.value = false
  currentSec.value = 0
  emit('ended')
}

watch(
  () => props.src,
  () => {
    playing.value = false
    currentSec.value = 0
    const el = audioRef.value
    if (el) {
      el.pause()
      el.load()
    }
  },
)

onBeforeUnmount(() => {
  audioRef.value?.pause()
})
</script>

<template>
  <div
    class="senro-audio-player"
    :class="{ 'senro-audio-player--playing': playing }"
    role="group"
    :aria-label="ariaLabel"
  >
    <audio
      ref="audioRef"
      class="senro-audio-player__media"
      :src="src || undefined"
      preload="metadata"
      @play="syncPlaying"
      @pause="syncPlaying"
      @timeupdate="onTimeUpdate"
      @ended="onEnded"
    />

    <button
      type="button"
      class="senro-audio-player__play"
      :disabled="!src"
      :aria-label="playing ? '暂停' : '播放'"
      @click="toggle"
    >
      <svg v-if="!playing" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M8 5v14l11-7z" fill="currentColor" />
      </svg>
      <svg v-else viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
        <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
      </svg>
    </button>

    <div class="senro-audio-player__wave" aria-hidden="true">
      <span
        v-for="(h, i) in WAVE_BARS"
        :key="i"
        class="senro-audio-player__bar"
        :style="{ '--senro-bar-h': h }"
      />
    </div>

    <span class="senro-audio-player__time">{{ timeLabel }}</span>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
