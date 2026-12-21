<!--
  业务说明：coding-ui · 全局【刷新】小图标组件
  - 用途：环形箭头，作为「换一张 / 重新加载 / 刷新」入口（替代各业务内重复的刷新 SVG）
  - 尺寸两档：default 30×30（默认）/ small 24×24
  - 交互：默认边框线 + 主要文字色；悬停边框与文字接入外观色（--primary）
  - 约定：只派发 click 事件，重载 / 换图等具体行为由业务侧接管；样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedRefreshIcon label="换一张验证图" @click="onRefresh" />
  <SeedRefreshIcon size="small" label="重新加载" :disabled="loading" @click="reload" />
-->
<script lang="ts">
export type { RefreshIconSize } from './types'
</script>

<script setup lang="ts">
import type { RefreshIconSize } from './types'

defineOptions({ name: 'SeedRefreshIcon' })


const props = withDefaults(
  defineProps<{
    /** 尺寸：default 30×30 / small 24×24 */
    size?: RefreshIconSize
    /** 无障碍标签 / 悬停提示 */
    label?: string
    /** 禁用 */
    disabled?: boolean
  }>(),
  {
    size: 'default',
    label: '刷新',
    disabled: false,
  },
)

const emit = defineEmits<{
  /** 点击刷新 */
  click: [event: MouseEvent]
}>()

/** 派发点击（禁用时拦截并阻止冒泡，避免误触外层可点击容器） */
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
    class="senro-refresh-icon"
    :class="{ 'senro-refresh-icon--small': size === 'small' }"
    :aria-label="label"
    :disabled="disabled"
    @click="onClick"
  >
    <!-- Tooltip 置于按钮内包裹图形：组件根元素保持为按钮，业务侧 attrs 透传行为不变 -->
    <SeedTooltip :content="label" placement="top">
      <svg
        class="senro-refresh-icon__svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M20 12a8 8 0 1 1-2.6-5.9" />
        <path d="M20 4.6v4.2h-4.2" />
      </svg>
    </SeedTooltip>
  </button>
</template>

<style lang="scss" scoped src="./index.scss"></style>
