<!--
  业务说明：coding-ui · 【ColorCard 颜色卡】预览组件
  - 形态：横向色块条；悬停放大（邻项联动缩放）；点击复制色值
  - 数据：colors 支持 string[] 或 { color, label? }[]；缺省内置 10 色板
  - 约定：复制成功 tip 短暂显示 ✅Copy；经 @copy 回传

  ========== 使用示例 ==========
  <SeedColorCard />
  <SeedColorCard :colors="['#e11d48', '#3b82f6', '#10b981']" @copy="onCopy" />
  <SeedColorCard :colors="[{ color: '#8b5cf6', label: 'Violet' }]" />
-->
<script lang="ts">
export type { ColorCardItem } from './types'
export { SENRO_COLOR_CARD_DEFAULTS } from './constants'
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { SENRO_COLOR_CARD_DEFAULTS } from './constants'
import type { ColorCardItem } from './types'

defineOptions({ name: 'SeedColorCard' })


const props = withDefaults(
  defineProps<{
    /** 色板：色值字符串或 { color, label }；空则用内置默认板 */
    colors?: Array<string | ColorCardItem>
    /** 整组禁用 */
    disabled?: boolean
  }>(),
  {
    colors: () => [],
    disabled: false,
  },
)

const emit = defineEmits<{
  /** 点击色块：色值 + 是否复制成功 */
  copy: [color: string, success: boolean]
  /** 选中色块（无论复制成败） */
  select: [color: string]
}>()

const copiedColor = ref('')
let copiedTimer: ReturnType<typeof setTimeout> | null = null

const swatches = computed<ColorCardItem[]>(() => {
  const list = props.colors?.length ? props.colors : SENRO_COLOR_CARD_DEFAULTS
  return list.map((item) => {
    if (typeof item === 'string') return { color: item, label: item }
    const color = String(item.color || '').trim()
    return { color, label: (item.label || color).trim() || color }
  }).filter((item) => item.color)
})

function tipText(item: ColorCardItem) {
  return copiedColor.value === item.color ? '✅Copy' : item.label || item.color
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof document === 'undefined' || !text) return false
  try {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 降级 */
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  try {
    textarea.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

async function onPick(item: ColorCardItem) {
  if (props.disabled || !item.color) return
  emit('select', item.color)
  const ok = await copyToClipboard(item.color)
  emit('copy', item.color, ok)
  if (!ok) return
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedColor.value = item.color
  copiedTimer = setTimeout(() => {
    copiedColor.value = ''
    copiedTimer = null
  }, 1200)
}

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer)
})
</script>

<template>
  <div
    class="senro-color-card"
    :class="{ 'is-disabled': disabled }"
    role="list"
    aria-label="颜色卡"
  >
    <button
      v-for="(item, index) in swatches"
      :key="`${item.color}-${index}`"
      type="button"
      class="senro-color-card__swatch"
      :class="{ 'is-copied': copiedColor === item.color }"
      role="listitem"
      :style="{ '--senro-cc-color': item.color }"
      :data-tip="tipText(item)"
      :aria-label="`复制颜色 ${item.label || item.color}`"
      :disabled="disabled"
      @click="onPick(item)"
    />
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
