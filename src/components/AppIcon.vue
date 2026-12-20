<!--
  业务说明：统一 SVG 图标组件（接入 src/icon 注册表）
  - 按 name 解析 glyphs（支持 camelCase / kebab-case，如 search、trash-delete）
  - size / strokeWidth 透传给底层 stroke/fill 图标；class 随根节点透传
  - 未知 name：开发态 console.warn，生产态不渲染

  ========== 使用示例 ==========
  <AppIcon name="search" />
  <AppIcon name="trash-delete" :size="14" :stroke-width="2.4" />
  <AppIcon name="sparkles" :size="14" class="my-icon" />
-->
<script setup lang="ts">
import { computed } from 'vue'
import { resolveIcon, type IconName } from '@/icon'

defineOptions({ name: 'AppIcon' })


const props = withDefaults(
  defineProps<{
    /** 图标名（注册表键，camelCase 或 kebab-case） */
    name: IconName | (string & {})
    /** 边长（px），默认 14 */
    size?: number | string
    /** 描边宽度（仅 stroke 图标生效），默认 2 */
    strokeWidth?: number | string
  }>(),
  {
    size: 14,
    strokeWidth: 2,
  },
)

const icon = computed(() => {
  const resolved = resolveIcon(props.name)
  if (!resolved && import.meta.env.DEV) {
    console.warn(`[AppIcon] unknown icon name: "${props.name}"`)
  }
  return resolved
})
</script>

<template>
  <component
    :is="icon"
    v-if="icon"
    :size="size"
    :stroke-width="strokeWidth"
  />
</template>
