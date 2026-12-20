<!--
  业务说明：coding-ui · 全局【二次删除确认】悬浮框组件
  - 用途：危险操作（删除）前的轻量二次确认，锚定在触发元素附近弹出
  - 交互：点【确认】派发 confirm；点【取消】/ 点击外部 / Esc 派发 cancel 并关闭
  - 定位：Teleport 到 body + fixed 定位（遵循弹窗内浮层规范），跟随 anchor 元素
    计算，贴近视口底部时自动上翻；水平方向钳制在视口内
  - 按钮：取消 = 圆角按钮（次要）/ 确认 = 圆角按钮（主要），文案可配

  ========== 使用示例 ==========
  <SeedDeleteIcon label="删除奖品" @click="askRemove($event, prize)" />
  <SeedDeleteConfirm
    v-model="confirmVisible"
    :text="`确认删除奖品「${prize?.name ?? ''}」？`"
    :anchor="anchorEl"
    @confirm="doRemove"
  />
-->
<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedDeleteConfirm' })


const props = withDefaults(
  defineProps<{
    /** 是否显示（v-model） */
    modelValue?: boolean
    /** 确认文案 */
    text?: string
    /** 锚定元素（悬浮框贴近其弹出） */
    anchor?: HTMLElement | null
    /** 确认按钮文案 */
    confirmLabel?: string
    /** 取消按钮文案 */
    cancelLabel?: string
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    modelValue: false,
    text: '确认删除？',
    anchor: null,
    confirmLabel: '删除',
    cancelLabel: '取消',
    ariaLabel: '确认删除',
  },
)

const emit = defineEmits<{
  /** v-model 显隐 */
  'update:modelValue': [value: boolean]
  /** 点击确认（组件自行关闭） */
  confirm: []
  /** 取消 / 点击外部 / Esc（组件自行关闭） */
  cancel: []
}>()

/* ===== 定位 ===== */
const POPOVER_W = 200
const POPOVER_H = 88

const popoverRef = ref<HTMLElement | null>(null)
const pos = ref<{ x: number; y: number }>({ x: 0, y: 0 })

/** 依据锚定元素计算位置：默认弹出在下方居中，空间不足自动上翻，水平钳制在视口内 */
function place() {
  const el = props.anchor
  if (!el) return
  const rect = el.getBoundingClientRect()
  const x = Math.min(Math.max(8, rect.left + rect.width / 2 - POPOVER_W / 2), window.innerWidth - POPOVER_W - 8)
  const flip = rect.bottom + 8 + POPOVER_H > window.innerHeight - 8
  const y = flip ? Math.max(8, rect.top - POPOVER_H - 8) : rect.bottom + 8
  pos.value = { x, y }
}

watch(
  () => [props.modelValue, props.anchor] as const,
  ([visible]) => {
    if (visible) {
      place()
      void nextTick(() => {
        if (props.modelValue) place()
      })
    }
  },
  { immediate: true },
)

/* ===== 关闭与派发 ===== */

function close() {
  emit('update:modelValue', false)
}

/** 确认：派发 confirm 并关闭（删除动作由业务侧执行） */
function onConfirm() {
  close()
  emit('confirm')
}

/** 取消 / 点击外部 / Esc：派发 cancel 并关闭 */
function onCancel() {
  close()
  emit('cancel')
}

function onDocPointerDown(event: MouseEvent) {
  if (!props.modelValue) return
  const target = event.target as Node | null
  if (target && popoverRef.value?.contains(target)) return
  onCancel()
}

function onDocKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.modelValue) onCancel()
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', onDocPointerDown, true)
  document.addEventListener('keydown', onDocKeydown)
}

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('keydown', onDocKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      ref="popoverRef"
      class="senro-delete-confirm"
      role="alertdialog"
      :aria-label="ariaLabel"
      :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
    >
      <p class="senro-delete-confirm__text">{{ text }}</p>
      <div class="senro-delete-confirm__actions">
 <SeedButton type="secondary" size="small" variant="pearl" @click="onCancel">{{ cancelLabel }}</SeedButton>
 <SeedButton type="danger" size="small" variant="pearl" @click="onConfirm">{{ confirmLabel }}</SeedButton>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
