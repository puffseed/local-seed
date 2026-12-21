<!--
  业务说明：coding-ui · 【Picture 图片】
  - 能力：object-fit（fill/contain/cover/none/scale-down）· 占位 · 失败态 · 懒加载 · 大图预览
  - 约定：preview 开启后点击打开灯箱；懒加载用原生 loading="lazy"

  ========== 使用示例 ==========
  <SeedPicture src="/a.jpg" fit="cover" preview />
  <SeedPicture src="bad.png"><template #error>加载失败</template></SeedPicture>
-->
<script lang="ts">
export type { PictureFit } from './types'
</script>

<script setup lang="ts">
import type { PictureFit } from './types'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedPicture' })


const props = withDefaults(
  defineProps<{
    /** 图片地址 */
    src?: string
    /** 适应方式 */
    fit?: PictureFit
    /** alt */
    alt?: string
    /** 宽度（css） */
    width?: string | number
    /** 高度（css） */
    height?: string | number
    /** 懒加载 */
    lazy?: boolean
    /** 点击预览大图 */
    preview?: boolean
    /** 预览图列表（多图时可左右切换；默认仅当前 src） */
    previewSrcList?: string[]
  }>(),
  {
    src: '',
    fit: 'cover',
    alt: '',
    width: '100%',
    height: '160px',
    lazy: false,
    preview: false,
    previewSrcList: undefined,
  },
)

const emit = defineEmits<{
  load: [event: Event]
  error: [event: Event]
}>()

const loading = ref(true)
const errored = ref(false)
const previewOpen = ref(false)
const previewIndex = ref(0)

watch(
  () => props.src,
  () => {
    loading.value = true
    errored.value = false
  },
)

const boxStyle = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}))

const list = computed(() => {
  if (props.previewSrcList?.length) return props.previewSrcList
  return props.src ? [props.src] : []
})

function onLoad(e: Event) {
  loading.value = false
  errored.value = false
  emit('load', e)
}

function onError(e: Event) {
  loading.value = false
  errored.value = true
  emit('error', e)
}

function openPreview() {
  if (!props.preview || errored.value || !props.src) return
  previewIndex.value = Math.max(0, list.value.indexOf(props.src))
  previewOpen.value = true
  document.addEventListener('keydown', onKey)
}

function closePreview() {
  previewOpen.value = false
  document.removeEventListener('keydown', onKey)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') closePreview()
  if (e.key === 'ArrowRight') previewIndex.value = (previewIndex.value + 1) % list.value.length
  if (e.key === 'ArrowLeft') previewIndex.value = (previewIndex.value - 1 + list.value.length) % list.value.length
}

onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div
    class="senro-picture"
    :class="{ 'is-previewable': preview && !errored }"
    :style="boxStyle"
    @click="openPreview"
  >
    <div v-if="loading && !errored" class="senro-picture__placeholder">
      <slot name="placeholder">加载中…</slot>
    </div>
    <div v-if="errored" class="senro-picture__error">
      <slot name="error">加载失败</slot>
    </div>
    <img
      v-show="!errored"
      class="senro-picture__img"
      :src="src"
      :alt="alt"
      referrerpolicy="no-referrer"
      :loading="lazy ? 'lazy' : 'eager'"
      :style="{ objectFit: fit, opacity: loading ? 0 : 1 }"
      @load="onLoad"
      @error="onError"
    />

    <Teleport to="body">
      <div v-if="previewOpen" class="senro-picture__viewer" role="dialog" aria-modal="true" @click.self="closePreview">
        <button type="button" class="senro-picture__close" aria-label="关闭预览" @click="closePreview">×</button>
        <button
          v-if="list.length > 1"
          type="button"
          class="senro-picture__nav senro-picture__nav--prev"
          aria-label="上一张"
          @click="previewIndex = (previewIndex - 1 + list.length) % list.length"
        >
          ‹
        </button>
        <img
          class="senro-picture__viewer-img"
          :src="list[previewIndex]"
          :alt="alt"
          referrerpolicy="no-referrer"
        />
        <button
          v-if="list.length > 1"
          type="button"
          class="senro-picture__nav senro-picture__nav--next"
          aria-label="下一张"
          @click="previewIndex = (previewIndex + 1) % list.length"
        >
          ›
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
