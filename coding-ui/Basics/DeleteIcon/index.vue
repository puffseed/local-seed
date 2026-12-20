<!--
  业务说明：全局【删除】小图标组件（coding-ui）
  - 用途：垃圾桶图形，作为删除入口；仅派发 click，确认 / 数据变更由业务侧处理
  - 尺寸两档：default 30×30（默认）/ small 24×24
  - 交互：默认边框线 + 主要文字色；悬停边框与文字接入错误色（--error）

  ========== 使用示例 ==========
  <SeedDeleteIcon @click="removeItem(index)" />
  <SeedDeleteIcon size="small" label="移除该奖品" :disabled="locked" @click="remove(id)" />
-->
<script lang="ts">
export type { DeleteIconSize } from './types'
</script>

<script setup lang="ts">
import type { DeleteIconSize } from './types'

defineOptions({ name: 'SeedDeleteIcon' })


const props = withDefaults(
  defineProps<{
    /** 尺寸：default 30×30 / small 24×24 */
    size?: DeleteIconSize
    /** 无障碍 / 悬停提示文案 */
    label?: string
    /** 禁用 */
    disabled?: boolean
  }>(),
  {
    size: 'default',
    label: '删除',
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

/** 点击派发（禁用时拦截并阻止冒泡，避免误触外层可点击容器） */
function onClick(event: MouseEvent) {
  if (props.disabled) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  emit('click', event)
}
</script>

<template>
  <button
    type="button"
    class="senro-delete-icon"
    :class="{ 'senro-delete-icon--small': size === 'small' }"
    :aria-label="label"
    :disabled="disabled"
    @click="onClick"
  >
    <!-- Tooltip 置于按钮内包裹图形：组件根元素保持为按钮，业务侧 attrs 透传行为不变 -->
    <SeedTooltip :content="label" placement="top">
      <svg
        class="senro-delete-icon__svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M3 6h18" />
        <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <path d="M10 11v6M14 11v6" />
      </svg>
    </SeedTooltip>
  </button>
</template>

<style lang="scss" scoped src="./index.scss"></style>
