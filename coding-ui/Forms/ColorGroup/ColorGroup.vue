<!--
  业务说明：取色器 · 方块纯色 / 渐变面板（供 ColorPicker variant=square|gradient）
  - panel=square：方块纯色（SV / 色相 / 透明度 / HEX·RGBA），无类型切换
  - panel=gradient：渐变色预览块（翻转 / 旋转 90°）+ 节点；节点色用圆盘取色器
  - panel=switcher：顶栏可切换纯色 / 线性渐变（兼容旧色值组）
  - 色值文案：固定 HEX（色值 + %），无格式切换
  - 屏幕取色：Basics/Eyedropper；色相 / 透明度 / 渐变节点轨道高度 8px（滑钮 12px，按下可左右拖）
  - 草稿态：由父级 ColorPicker 在确认时提交
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ColorGroupStop, ColorGroupValue } from './types'
import Tabs from '../../Navigations/Tabs/index.vue'

defineOptions({ name: 'SeedColorGroup' })

const props = withDefaults(
  defineProps<{
    modelValue: ColorGroupValue
    disabled?: boolean
    /** 面板形态：square 方块纯色 / gradient 渐变 / switcher 可切换 */
    panel?: 'square' | 'gradient' | 'switcher'
  }>(),
  {
    disabled: false,
    panel: 'switcher',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: ColorGroupValue): void
}>()

type FillMode = 'solid' | 'linear'

const MAX_STOPS = 3

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1]!, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const to2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')
  return `#${to2(r)}${to2(g)}${to2(b)}`.toUpperCase()
}

function rgbToHsv(r: number, g: number, b: number) {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d) % 6
    else if (max === gg) h = (bb - rr) / d + 2
    else h = (rr - gg) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

function hsvToRgb(h: number, s: number, v: number) {
  const c = v * s
  const hh = (h % 360) / 60
  const x = c * (1 - Math.abs((hh % 2) - 1))
  let rr = 0
  let gg = 0
  let bb = 0
  if (hh >= 0 && hh < 1) [rr, gg, bb] = [c, x, 0]
  else if (hh < 2) [rr, gg, bb] = [x, c, 0]
  else if (hh < 3) [rr, gg, bb] = [0, c, x]
  else if (hh < 4) [rr, gg, bb] = [0, x, c]
  else if (hh < 5) [rr, gg, bb] = [x, 0, c]
  else [rr, gg, bb] = [c, 0, x]
  const m = v - c
  return { r: (rr + m) * 255, g: (gg + m) * 255, b: (bb + m) * 255 }
}

function normalizeHex(raw: string): string {
  const rgb = hexToRgb(raw.startsWith('#') ? raw : `#${raw}`)
  return rgb ? rgbToHex(rgb.r, rgb.g, rgb.b) : '#C5C5C5'
}

function cloneValue(v: ColorGroupValue): ColorGroupValue {
  if (v.mode === 'solid') return { mode: 'solid', color: normalizeHex(v.color), alpha: clamp(v.alpha, 0, 1) }
  return {
    mode: 'linear',
    angle: v.angle === 90 ? 90 : 0,
    stops: v.stops.map((s) => ({
      color: normalizeHex(s.color),
      alpha: clamp(s.alpha, 0, 1),
      position: clamp(Math.round(s.position), 0, 100),
    })),
  }
}

function linearStopsCss(stops: ColorGroupStop[], angle: 0 | 90 = 0): string {
  const sorted = [...stops]
    .sort((a, b) => a.position - b.position)
    .map((s) => {
      const rgb = hexToRgb(s.color) || { r: 197, g: 197, b: 197 }
      return `rgba(${rgb.r},${rgb.g},${rgb.b},${s.alpha}) ${s.position}%`
    })
  const dir = angle === 90 ? 'to bottom' : 'to right'
  return `linear-gradient(${dir}, ${sorted.join(', ')})`
}

function defaultLinearStops(): ColorGroupStop[] {
  return [
    { color: '#FFFFFF', alpha: 1, position: 0 },
    { color: '#C5C5C5', alpha: 1, position: 100 },
  ]
}

const draft = ref<ColorGroupValue>(cloneValue(props.modelValue))
const activeStop = ref(0)

function coerceDraftForPanel(value: ColorGroupValue): ColorGroupValue {
  if (props.panel === 'square') {
    if (value.mode === 'solid') return cloneValue(value)
    const stop = value.stops[0]
    return { mode: 'solid', color: stop?.color || '#C5C5C5', alpha: stop?.alpha ?? 1 }
  }
  if (props.panel === 'gradient') {
    if (value.mode === 'linear') return cloneValue(value)
    return {
      mode: 'linear',
      angle: 0,
      stops: [
        { color: '#FFFFFF', alpha: 1, position: 0 },
        { color: value.color, alpha: value.alpha, position: 100 },
      ],
    }
  }
  return cloneValue(value)
}

watch(
  () => props.modelValue,
  (next) => {
    draft.value = coerceDraftForPanel(next)
    if (draft.value.mode === 'linear') {
      activeStop.value = clamp(activeStop.value, 0, Math.max(0, draft.value.stops.length - 1))
    }
  },
  { deep: true, immediate: true },
)

function commit(next: ColorGroupValue) {
  draft.value = next
  emit('update:modelValue', cloneValue(next))
}

function commitLinear(stops: ColorGroupStop[], angle?: 0 | 90) {
  const nextAngle =
    angle ?? (draft.value.mode === 'linear' && draft.value.angle === 90 ? 90 : 0)
  commit({ mode: 'linear', angle: nextAngle, stops })
}

const fillMode = computed<FillMode>(() => {
  if (props.panel === 'square') return 'solid'
  if (props.panel === 'gradient') return 'linear'
  return draft.value.mode === 'linear' ? 'linear' : 'solid'
})

const showModeSwitch = computed(() => props.panel === 'switcher')

function setFillMode(mode: FillMode) {
  if (props.disabled || mode === fillMode.value) return
  if (props.panel === 'square' && mode !== 'solid') return
  if (props.panel === 'gradient' && mode !== 'linear') return
  if (mode === 'solid') {
    const stop =
      draft.value.mode === 'linear'
        ? draft.value.stops[activeStop.value] || draft.value.stops[0]
        : null
    commit({
      mode: 'solid',
      color: stop?.color || (draft.value.mode === 'solid' ? draft.value.color : '#C5C5C5'),
      alpha: stop?.alpha ?? (draft.value.mode === 'solid' ? draft.value.alpha : 1),
    })
    return
  }
  const solid = draft.value.mode === 'solid' ? draft.value : null
  commit({
    mode: 'linear',
    angle: 0,
    stops: solid
      ? [
          { color: '#FFFFFF', alpha: 1, position: 0 },
          { color: solid.color, alpha: solid.alpha, position: 100 },
        ]
      : defaultLinearStops(),
  })
  activeStop.value = 1
}

/* ===== 当前编辑色（纯色 或 选中节点） ===== */

const editColor = computed(() => {
  if (draft.value.mode === 'solid') return draft.value.color
  return draft.value.stops[activeStop.value]?.color || '#C5C5C5'
})

const editAlpha = computed(() => {
  if (draft.value.mode === 'solid') return draft.value.alpha
  return draft.value.stops[activeStop.value]?.alpha ?? 1
})

const hue = ref(0)
const sat = ref(0)
const val = ref(0.77)

function syncHsvFromHex(hex: string) {
  const rgb = hexToRgb(hex)
  if (!rgb) return
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b)
  hue.value = hsv.h
  sat.value = hsv.s
  val.value = hsv.v
}

watch(editColor, (hex) => syncHsvFromHex(hex), { immediate: true })

function applyEditColor(hex: string, alpha = editAlpha.value) {
  const color = normalizeHex(hex)
  if (draft.value.mode === 'solid') {
    commit({ mode: 'solid', color, alpha })
    return
  }
  const stops = draft.value.stops.map((s, i) =>
    i === activeStop.value ? { ...s, color, alpha } : { ...s },
  )
  commitLinear(stops)
}

function applyEditAlpha(alpha: number) {
  applyEditColor(editColor.value, clamp(alpha, 0, 1))
}

const currentHex = computed(() => {
  const { r, g, b } = hsvToRgb(hue.value, sat.value, val.value)
  return rgbToHex(r, g, b)
})

const currentRgb = computed(() => hsvToRgb(hue.value, sat.value, val.value))

const svStyle = computed(() => ({
  background: `
    linear-gradient(to top, #000, transparent),
    linear-gradient(to right, #fff, hsl(${Math.round(hue.value)} 100% 50%))
  `,
}))

const svThumbStyle = computed(() => ({
  left: `${sat.value * 100}%`,
  top: `${(1 - val.value) * 100}%`,
}))

const alphaBarStyle = computed(() => ({
  background: `
    linear-gradient(to right, transparent, ${currentHex.value}),
    repeating-conic-gradient(#d0d0d0 0% 25%, #fff 0% 50%) 0 0 / 8px 8px
  `,
}))

const linearAngle = computed<0 | 90>(() =>
  draft.value.mode === 'linear' && draft.value.angle === 90 ? 90 : 0,
)

const gradientPreviewStyle = computed(() => {
  if (draft.value.mode !== 'linear') return {}
  return {
    background: `
      ${linearStopsCss(draft.value.stops, linearAngle.value)},
      repeating-conic-gradient(#d0d0d0 0% 25%, #fff 0% 50%) 0 0 / 8px 8px
    `,
  }
})

/** 节点条始终水平，便于拖动位置 */
const gradientBarStyle = computed(() => {
  if (draft.value.mode !== 'linear') return {}
  return {
    background: `
      ${linearStopsCss(draft.value.stops, 0)},
      repeating-conic-gradient(#d0d0d0 0% 25%, #fff 0% 50%) 0 0 / 8px 8px
    `,
  }
})

/* ===== SV / Hue / Alpha 拖动 ===== */

let dragging: 'sv' | 'hue' | 'alpha' | 'grad' | null = null
const svRef = ref<HTMLElement | null>(null)
const hueRef = ref<HTMLElement | null>(null)
const alphaRef = ref<HTMLElement | null>(null)
const gradRef = ref<HTMLElement | null>(null)

function onSvPointer(e: PointerEvent) {
  const el = svRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  sat.value = clamp((e.clientX - rect.left) / rect.width, 0, 1)
  val.value = clamp(1 - (e.clientY - rect.top) / rect.height, 0, 1)
  applyEditColor(currentHex.value)
}

function onHuePointer(e: PointerEvent) {
  const el = hueRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  hue.value = clamp(((e.clientX - rect.left) / rect.width) * 360, 0, 360)
  applyEditColor(currentHex.value)
}

function onAlphaPointer(e: PointerEvent) {
  const el = alphaRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  applyEditAlpha(clamp((e.clientX - rect.left) / rect.width, 0, 1))
}

function onGradPointer(e: PointerEvent) {
  if (draft.value.mode !== 'linear') return
  const el = gradRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const pos = Math.round(clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100))
  const stops = draft.value.stops.map((s, i) =>
    i === activeStop.value ? { ...s, position: pos } : { ...s },
  )
  commitLinear(stops)
}

/** 节点滑钮按下：选中并进入左右拖动（与色相条交互一致） */
function onGradThumbDown(index: number, e: PointerEvent) {
  if (props.disabled) return
  selectStop(index)
  dragging = 'grad'
  gradRef.value?.setPointerCapture(e.pointerId)
  onGradPointer(e)
}

function bindDrag(kind: typeof dragging, handler: (e: PointerEvent) => void, e: PointerEvent) {
  if (props.disabled) return
  dragging = kind
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  handler(e)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging) return
  if (dragging === 'sv') onSvPointer(e)
  else if (dragging === 'hue') onHuePointer(e)
  else if (dragging === 'alpha') onAlphaPointer(e)
  else if (dragging === 'grad') onGradPointer(e)
}

function onPointerUp() {
  dragging = null
}

/* ===== 输入 ===== */

const hexText = ref('C5C5C5')
const alphaPct = ref(100)
const rgba = ref({ r: 197, g: 197, b: 197, a: 255 })

watch(
  [currentHex, editAlpha],
  () => {
    hexText.value = currentHex.value.replace('#', '')
    alphaPct.value = Math.round(editAlpha.value * 100)
    const rgb = currentRgb.value
    rgba.value = {
      r: Math.round(rgb.r),
      g: Math.round(rgb.g),
      b: Math.round(rgb.b),
      a: Math.round(editAlpha.value * 255),
    }
  },
  { immediate: true },
)

function commitHexText() {
  applyEditColor(`#${hexText.value.replace(/^#/, '')}`)
}

function commitAlphaPct() {
  applyEditAlpha(clamp(alphaPct.value, 0, 100) / 100)
}

/** 解析 0~100 百分比文案 */
function parsePct(raw: string | number): number {
  return clamp(Math.round(Number(String(raw).replace('%', '')) || 0), 0, 100)
}

/**
 * puffseed：百分比方向键微调（纯色不透明度 / 渐变节点位置·不透明度共用）
 * - ↑：小于 100% 时可 +1，已达 100% 不再增加
 * - ↓：大于 0% 时可 -1
 */
function onPctArrowKey(
  event: KeyboardEvent,
  currentRaw: string | number,
  apply: (next: number) => void,
) {
  if (props.disabled) return
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
  event.preventDefault()
  const current = parsePct(currentRaw)
  let next = current
  if (event.key === 'ArrowUp' && current < 100) next = current + 1
  else if (event.key === 'ArrowDown' && current > 0) next = current - 1
  if (next === current) return
  apply(next)
}

function onAlphaPctKeydown(event: KeyboardEvent) {
  onPctArrowKey(event, alphaPct.value, (next) => {
    alphaPct.value = next
    applyEditAlpha(next / 100)
  })
}

function onStopPositionKeydown(index: number, event: KeyboardEvent) {
  if (draft.value.mode !== 'linear') return
  const stop = draft.value.stops[index]
  if (!stop) return
  onPctArrowKey(event, stop.position, (next) => updateStopPosition(index, String(next)))
}

function onStopAlphaKeydown(index: number, event: KeyboardEvent) {
  if (draft.value.mode !== 'linear') return
  const stop = draft.value.stops[index]
  if (!stop) return
  onPctArrowKey(event, Math.round(stop.alpha * 100), (next) => updateStopAlphaPct(index, String(next)))
}

function commitRgba() {
  applyEditColor(rgbToHex(rgba.value.r, rgba.value.g, rgba.value.b), clamp(rgba.value.a, 0, 255) / 255)
}

/* ===== 线性节点 ===== */

function selectStop(index: number) {
  activeStop.value = index
  if (draft.value.mode === 'linear') syncHsvFromHex(draft.value.stops[index]?.color || '#C5C5C5')
}

function addStop() {
  if (props.disabled || draft.value.mode !== 'linear') return
  if (draft.value.stops.length >= MAX_STOPS) return
  const stops = [
    ...draft.value.stops,
    { color: currentHex.value, alpha: editAlpha.value, position: 50 },
  ]
  commitLinear(stops)
  activeStop.value = stops.length - 1
}

function removeStop(index: number) {
  if (props.disabled || draft.value.mode !== 'linear') return
  if (draft.value.stops.length <= 2) return
  const stops = draft.value.stops.filter((_, i) => i !== index)
  commitLinear(stops)
  activeStop.value = clamp(activeStop.value, 0, stops.length - 1)
}

function updateStopPosition(index: number, raw: string) {
  if (draft.value.mode !== 'linear') return
  const position = clamp(Math.round(Number(raw.replace('%', '')) || 0), 0, 100)
  const stops = draft.value.stops.map((s, i) => (i === index ? { ...s, position } : { ...s }))
  commitLinear(stops)
}

function updateStopHex(index: number, raw: string) {
  if (draft.value.mode !== 'linear') return
  const color = normalizeHex(raw.startsWith('#') ? raw : `#${raw}`)
  const stops = draft.value.stops.map((s, i) => (i === index ? { ...s, color } : { ...s }))
  commitLinear(stops)
  if (index === activeStop.value) syncHsvFromHex(color)
}

function updateStopAlphaPct(index: number, raw: string) {
  if (draft.value.mode !== 'linear') return
  const alpha = clamp(Number(String(raw).replace('%', '')) || 0, 0, 100) / 100
  const stops = draft.value.stops.map((s, i) => (i === index ? { ...s, alpha } : { ...s }))
  commitLinear(stops)
}

/** 翻转渐变：节点位置镜像 */
function reverseStops() {
  if (draft.value.mode !== 'linear') return
  const stops = draft.value.stops.map((s) => ({ ...s, position: 100 - s.position }))
  commitLinear(stops)
}

/** 旋转 90°：水平 ↔ 竖直 */
function rotateStops90() {
  if (draft.value.mode !== 'linear') return
  commitLinear(
    draft.value.stops.map((s) => ({ ...s })),
    linearAngle.value === 90 ? 0 : 90,
  )
}

function resetStops() {
  if (draft.value.mode !== 'linear') return
  commitLinear(defaultLinearStops(), 0)
  activeStop.value = 1
}

function onNodeColorPick(index: number, hex: string) {
  updateStopHex(index, hex)
}

const canAddStop = computed(
  () => draft.value.mode === 'linear' && draft.value.stops.length < MAX_STOPS,
)

/** 色值类型分段（Tabs slider：纯色默认 / 线性渐变） */
const fillModeOptions = computed(() => [
  { label: '纯色', value: 'solid', disabled: props.disabled },
  { label: '线性渐变', value: 'linear', disabled: props.disabled },
])

const fillModeModel = computed({
  get: () => fillMode.value,
  set: (mode: string) => {
    if (mode === 'solid' || mode === 'linear') setFillMode(mode)
  },
})
</script>

<template>
  <div class="senro-color-group" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp">
    <!-- puffseed：仅 switcher 显示类型切换；square / gradient 由 variant 锁定 -->
    <SeedTabs
      v-if="showModeSwitch"
      v-model="fillModeModel"
      class="senro-color-group__modes"
      variant="slider"
      size="small"
      aria-label="色值类型"
      :items="fillModeOptions"
    />

    <!-- 纯色：SV 面板 -->
    <div
      v-if="fillMode === 'solid'"
      ref="svRef"
      class="senro-color-group__sv"
      :style="svStyle"
      @pointerdown="bindDrag('sv', onSvPointer, $event)"
    >
      <span class="senro-color-group__sv-thumb" :style="svThumbStyle" />
    </div>

    <!-- 线性：渐变色预览块（翻转 / 旋转 90°）+ 节点条 -->
    <div v-else class="senro-color-group__grad-block">
      <div
        class="senro-color-group__grad-preview"
        :class="{ 'senro-color-group__grad-preview--vertical': linearAngle === 90 }"
        :style="gradientPreviewStyle"
        aria-label="渐变色预览"
      />
      <div class="senro-color-group__grad-row">
        <div
          ref="gradRef"
          class="senro-color-group__grad"
          :style="gradientBarStyle"
          @pointerdown="bindDrag('grad', onGradPointer, $event)"
        >
          <span
            v-for="(stop, index) in draft.mode === 'linear' ? draft.stops : []"
            :key="index"
            class="senro-color-group__grad-thumb"
            :class="{ 'senro-color-group__grad-thumb--active': index === activeStop }"
            :style="{ left: `${stop.position}%`, background: stop.color }"
            @pointerdown.stop="onGradThumbDown(index, $event)"
          />
        </div>
        <SeedButton
          type="secondary"
          category="rounded"
          size="small"
          aria-label="翻转渐变"
          :disabled="disabled"
          @click="reverseStops"
        >
          <template #icon>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 5h8M9 2l3 3-3 3M13 11H5M7 8l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </template>
        </SeedButton>
        <SeedButton
          type="secondary"
          category="rounded"
          size="small"
          aria-label="旋转90度"
          :disabled="disabled"
          @click="rotateStops90"
        >
          <template #icon>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 8a5 5 0 0 1 8.5-3.5M13 3v3.5H9.5M13 8a5 5 0 0 1-8.5 3.5M3 13v-3.5H6.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </template>
        </SeedButton>
        <SeedButton
          type="secondary"
          category="rounded"
          size="small"
          aria-label="重置渐变"
          :disabled="disabled"
          @click="resetStops"
        >
          <template #icon>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M4 4h8v8H4zM6 6h4v4H6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
            </svg>
          </template>
        </SeedButton>
      </div>
    </div>

    <!-- 纯色：吸管 + 色相 + 透明度 -->
    <template v-if="fillMode === 'solid'">
      <div class="senro-color-group__sliders">
        <!-- 吸管：small 24×24，对齐面板内紧凑控件 -->
        <SeedEyedropper size="small" :disabled="disabled" @pick="applyEditColor" />
        <div class="senro-color-group__slider-col">
          <div
            ref="hueRef"
            class="senro-color-group__hue"
            @pointerdown="bindDrag('hue', onHuePointer, $event)"
          >
            <span class="senro-color-group__slider-thumb" :style="{ left: `${(hue / 360) * 100}%`, background: `hsl(${hue} 100% 50%)` }" />
          </div>
          <div
            ref="alphaRef"
            class="senro-color-group__alpha"
            :style="alphaBarStyle"
            @pointerdown="bindDrag('alpha', onAlphaPointer, $event)"
          >
            <span class="senro-color-group__slider-thumb" :style="{ left: `${editAlpha * 100}%`, background: currentHex }" />
          </div>
        </div>
      </div>

      <div class="senro-color-group__hex-row">
        <div class="senro-color-group__hex-box">
          <span class="senro-color-group__swatch" :style="{ background: currentHex }" />
          <!-- 固定 HEX：色值 + 不透明度% -->
          <input
            v-model="hexText"
            class="senro-color-group__input senro-color-group__input--hex"
            maxlength="6"
            spellcheck="false"
            aria-label="HEX"
            @change="commitHexText"
            @keydown.enter="commitHexText"
          >
          <input
            v-model.number="alphaPct"
            class="senro-color-group__input senro-color-group__input--pct"
            aria-label="不透明度"
            @change="commitAlphaPct"
            @keydown.enter="commitAlphaPct"
            @keydown="onAlphaPctKeydown"
          >
          <span class="senro-color-group__suffix">%</span>
        </div>
      </div>

      <div class="senro-color-group__rgba-row">
        <div class="senro-color-group__rgba-box">
          <input v-model.number="rgba.r" class="senro-color-group__input" aria-label="R" @change="commitRgba" @keydown.enter="commitRgba">
          <input v-model.number="rgba.g" class="senro-color-group__input" aria-label="G" @change="commitRgba" @keydown.enter="commitRgba">
          <input v-model.number="rgba.b" class="senro-color-group__input" aria-label="B" @change="commitRgba" @keydown.enter="commitRgba">
          <input v-model.number="rgba.a" class="senro-color-group__input" aria-label="A" @change="commitRgba" @keydown.enter="commitRgba">
        </div>
      </div>
      <div class="senro-color-group__rgba-labels" aria-hidden="true">
        <span>R</span><span>G</span><span>B</span><span>A</span>
      </div>
    </template>

    <!-- 线性：节点列表 -->
    <template v-else>
      <div class="senro-color-group__nodes-head">
        <span>节点</span>
        <button type="button" class="senro-color-group__icon-btn" aria-label="添加节点" :disabled="disabled || !canAddStop" @click="addStop">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        </button>
      </div>
      <div class="senro-color-group__nodes">
        <div
          v-for="(stop, index) in draft.mode === 'linear' ? draft.stops : []"
          :key="index"
          class="senro-color-group__node"
          :class="{ 'senro-color-group__node--active': index === activeStop }"
          @click="selectStop(index)"
        >
          <input
            class="senro-color-group__node-pos"
            :value="`${stop.position}%`"
            aria-label="节点位置"
            @change="updateStopPosition(index, ($event.target as HTMLInputElement).value)"
            @keydown="onStopPositionKeydown(index, $event)"
            @click.stop
          >
          <div class="senro-color-group__node-color" @click.stop>
            <!-- puffseed：节点色值使用圆盘取色器（default） -->
            <SeedColorPicker
              variant="disc"
              :model-value="stop.color"
              :size="16"
              :z-index="3800"
              :disabled="disabled"
              aria-label="节点色值"
              @update:model-value="onNodeColorPick(index, String($event))"
            />
            <input
              class="senro-color-group__input"
              :value="stop.color.replace('#', '')"
              maxlength="6"
              spellcheck="false"
              aria-label="节点色值十六进制"
              @change="updateStopHex(index, ($event.target as HTMLInputElement).value)"
              @click.stop
            >
            <input
              class="senro-color-group__input senro-color-group__input--pct"
              :value="`${Math.round(stop.alpha * 100)}%`"
              aria-label="节点不透明度"
              @change="updateStopAlphaPct(index, ($event.target as HTMLInputElement).value)"
              @keydown="onStopAlphaKeydown(index, $event)"
              @click.stop
            >
          </div>
          <button
            type="button"
            class="senro-color-group__icon-btn"
            aria-label="删除节点"
            :disabled="disabled || (draft.mode === 'linear' && draft.stops.length <= 2)"
            @click.stop="removeStop(index)"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped src="./ColorGroup.scss"></style>
