<!--
  业务说明：全局【反馈提示】组件（coding-ui，轻提示 Toast）
  - 类型 position：top 顶部 / bottom 底部 / top-left 左上角 / top-right 右上角 / bottom-left 左下角 / bottom-right 右下角（默认）/ center 水平垂直居中
  - 用途：复制成功 / 下载完成等轻量操作反馈，深色毛玻璃胶囊
  - 用法：应用根挂载一次 <SeedToast />，业务侧 useToast().notify('文案')；notify 第二参可临时覆盖位置
  - 交互：默认 2 秒自动收起；连续 notify 重新计时；Teleport 到 body 避免父级 transform / overflow 影响

  ========== 使用示例 ==========
  // 根组件挂载一次（可指定默认位置）：
  <SeedToast position="bottom-right" :duration="2000" />
  // 业务侧触发：
  const { notify } = useToast()
  notify('复制成功！')
  notify('已置顶提示', 'top-right')
-->
<script lang="ts">
/**
 * 全局【反馈提示】组合式（内联于本组件普通 <script> 块，随组件导入即生效）
 * - notify 写入文案并自增序号，由组件监听序号触发动画与自动收起
 * - 模块级共享状态：应用根挂载一次本组件后，任意处调用 notify 即可触发
 * - 只由用户交互写入，SSR 期间不产生内容，模块级状态安全
 */
import { ref } from 'vue'
import type { ToastApi, ToastPosition } from './types'

export type { ToastPosition, ToastApi } from './types'

/** 提示文案 */
const message = ref('')
/** 通知序号：每次调用自增，用于触发重复同文案时的动画 */
const seq = ref(0)
/** 单次 notify 覆盖的位置（null 表示沿用组件 prop） */
const notifyPosition = ref<ToastPosition | null>(null)

export function useToast(): ToastApi {
  function notify(text: string, position?: ToastPosition): void {
    message.value = text
    notifyPosition.value = position ?? null
    seq.value += 1
  }

  return { message, seq, notifyPosition, notify }
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'

defineOptions({ name: 'SeedToast' })


const props = withDefaults(
  defineProps<{
    /** 提示停留时长（毫秒） */
    duration?: number
    /**
     * 位置类型：
     * top 顶部居中 / bottom 底部居中 /
     * top-left 左上角 / top-right 右上角 /
     * bottom-left 左下角 / bottom-right 右下角（默认）/
     * center 水平垂直居中
     */
    position?: ToastPosition
  }>(),
  {
    duration: 2000,
    position: 'bottom-right',
  },
)

const { message, seq, notifyPosition } = useToast()

const visible = ref(false)
const text = ref('')
let timer: ReturnType<typeof setTimeout> | null = null

/** 实际展示位置：单次 notify 覆盖优先，否则用组件 prop */
const resolvedPosition = computed(() => notifyPosition.value ?? props.position)

watch(seq, () => {
  if (!message.value) return
  text.value = message.value
  visible.value = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    visible.value = false
    timer = null
  }, props.duration)
})

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <Teleport to="body">
    <div
      class="senro-feedback-toast-root"
      :class="`senro-feedback-toast-root--${resolvedPosition}`"
    >
      <Transition :name="`senro-feedback-toast-${resolvedPosition}`">
        <div v-if="visible" class="senro-feedback-toast" role="status" aria-live="polite">
          <svg
            class="senro-feedback-toast__icon"
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="senro-feedback-toast__text">{{ text }}</span>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
