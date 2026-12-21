<!--
  业务说明：coding-ui · Datas【音乐播放器】组件（MusicPlayer）
  - 造型：黑色圆角播放卡（参考 Apple Music 风格）——左侧渐变专辑封面 + 曲名 / 歌手 +
    跳动音量条，下方 m:ss 计时 + 渐变进度条（白色手柄）+ 上一曲 / 播放暂停 / 下一曲 / 雷达按钮
  - 状态：v-model:playing 双向绑定播放态（默认播放中）；暂停时音量条跳动与计时进度全部冻结
  - 计时：JS interval 按秒推进 elapsed（duration 秒，循环播放：到末尾自动归零续播）
  - 交互：@prev / @next / @radar 交业务接管（组件不切歌）
  - 主题：专辑封面 / 强调渐变经组件 Token（--senro-music-album / --senro-music-accent /
    --senro-music-accent-bar）可覆写换肤

  ========== 使用示例 ==========
  <SeedMusicPlayer title="Glow" artist="Echo" :duration="45" />
  <SeedMusicPlayer v-model:playing="playing" @prev="onPrev" @next="onNext" @radar="onRadar" />
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedMusicPlayer' })

const props = withDefaults(
  defineProps<{
    /** 曲名 */
    title?: string
    /** 歌手名 */
    artist?: string
    /** 曲长（秒；计时循环播放，到末尾自动归零续播） */
    duration?: number
  }>(),
  {
    title: 'Glow',
    artist: 'Echo',
    duration: 45,
  },
)

/** 播放态（默认播放中；暂停时音量条 / 进度 / 计时冻结） */
const playing = defineModel<boolean>('playing', { default: true })

const emit = defineEmits<{
  /** 上一曲（业务接管切歌） */
  prev: []
  /** 下一曲（业务接管切歌） */
  next: []
  /** 雷达按钮（识曲 / 发现 等业务语义） */
  radar: []
}>()

/* ===== 计时：播放中每秒推进，循环播放 ===== */
const elapsed = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

/** 秒 → m:ss */
function format(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${`${s % 60}`.padStart(2, '0')}`
}

const currentText = computed(() => format(elapsed.value))
const remainingText = computed(() => format(props.duration - elapsed.value))
const progress = computed(() =>
  props.duration > 0 ? Math.min(elapsed.value / props.duration, 1) * 100 : 0,
)

function stopTimer(): void {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function startTimer(): void {
  stopTimer()
  if (!playing.value) return
  timer = setInterval(() => {
    elapsed.value += 1
    if (elapsed.value >= props.duration) elapsed.value = 0
  }, 1000)
}

watch(playing, startTimer, { immediate: true })

/** 曲长变化：进度越界则归零 */
watch(
  () => props.duration,
  () => {
    if (elapsed.value > props.duration) elapsed.value = 0
  },
)

onBeforeUnmount(stopTimer)
</script>

<template>
  <div class="senro-music" :class="{ 'is-paused': !playing }">
    <!-- 曲目信息：封面 + 曲名/歌手 + 跳动音量条 -->
    <div class="senro-music__info">
      <div class="senro-music__album" />
      <div class="senro-music__detail">
        <div class="senro-music__title">{{ title }}</div>
        <div class="senro-music__artist">{{ artist }}</div>
      </div>
      <div class="senro-music__bars" aria-hidden="true">
        <i
          v-for="n in 8"
          :key="n"
          class="senro-music__bar"
          :style="{ '--delay': `${(n - 1) * 0.1}s` }"
        />
      </div>
    </div>

    <!-- 播放控制：计时 + 进度条 + 按键行 -->
    <div class="senro-music__controls">
      <div class="senro-music__time">
        <span>{{ currentText }}</span>
        <span>{{ remainingText }}</span>
      </div>

      <div class="senro-music__track">
        <div class="senro-music__fill" :style="{ width: `${progress}%` }" />
        <div class="senro-music__handle" :style="{ left: `${progress}%` }" />
      </div>

      <div class="senro-music__row">
        <div class="senro-music__main-btns">
          <button
            type="button"
            class="senro-music__ctrl"
            aria-label="上一曲"
            @click="emit('prev')"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M.5 3.5A.5.5 0 0 0 0 4v8a.5.5 0 0 0 1 0V8.753l6.267 3.636c.54.313 1.233-.066 1.233-.697v-2.94l6.267 3.636c.54.314 1.233-.065 1.233-.696V4.308c0-.63-.693-1.01-1.233-.696L8.5 7.248v-2.94c0-.63-.692-1.01-1.233-.696L1 7.248V4a.5.5 0 0 0-.5-.5" />
            </svg>
          </button>
          <button
            type="button"
            class="senro-music__ctrl senro-music__ctrl--play"
            :aria-label="playing ? '暂停' : '播放'"
            @click="playing = !playing"
          >
            <svg v-if="!playing" xmlns="http://www.w3.org/2000/svg" width="30" height="30" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M11.596 8.697l-6.363 3.692c-.54.314-1.233-.065-1.233-.696V4.308c0-.63.693-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393" />
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="30" height="30" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5m5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5" />
            </svg>
          </button>
          <button
            type="button"
            class="senro-music__ctrl"
            aria-label="下一曲"
            @click="emit('next')"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M15.5 3.5a.5.5 0 0 1 .5.5v8a.5.5 0 0 1-1 0V8.753l-6.267 3.636c-.54.313-1.233-.066-1.233-.697v-2.94l-6.267 3.636C.693 12.703 0 12.324 0 11.693V4.308c0-.63.693-1.01 1.233-.696L7.5 7.248v-2.94c0-.63.693-1.01 1.233-.696L15 7.248V4a.5.5 0 0 1 .5-.5" />
            </svg>
          </button>
        </div>
        <button
          type="button"
          class="senro-music__ctrl"
          aria-label="雷达识曲"
          @click="emit('radar')"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6.634 1.135A7 7 0 0 1 15 8a.5.5 0 0 1-1 0 6 6 0 1 0-6.5 5.98v-1.005A5 5 0 1 1 13 8a.5.5 0 0 1-1 0 4 4 0 1 0-4.5 3.969v-1.011A2.999 2.999 0 1 1 11 8a.5.5 0 0 1-1 0 2 2 0 1 0-2.5 1.936v-1.07a1 1 0 1 1 1 0V15.5a.5.5 0 0 1-1 0v-.518a7 7 0 0 1-.866-13.847" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
