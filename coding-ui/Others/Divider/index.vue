<!--
  业务说明：coding-ui · 【Divider 分割线】
  - 能力：水平/垂直分割 · 线上文案 · 文案对齐（左/中/右，仅水平）
  - 约定：默认水平；垂直时请放在 flex 行内使用

  ========== 使用示例 ==========
  <SeedDivider />
  <SeedDivider content-position="left">章节</SeedDivider>
  <SeedDivider direction="vertical" />
-->
<script setup lang="ts">
import { useSlots } from 'vue'

defineOptions({ name: 'SeedDivider' })


withDefaults(
  defineProps<{
    /** 方向 */
    direction?: 'horizontal' | 'vertical'
    /** 文案位置（仅 horizontal） */
    contentPosition?: 'left' | 'center' | 'right'
    /** 无插槽时的纯文本文案 */
    content?: string
  }>(),
  {
    direction: 'horizontal',
    contentPosition: 'center',
    content: '',
  },
)

const slots = useSlots()
</script>

<template>
  <div
    class="senro-divider"
    :class="[
      `senro-divider--${direction}`,
      direction === 'horizontal' ? `senro-divider--content-${contentPosition}` : '',
      { 'senro-divider--with-text': !!(content || slots.default) },
    ]"
    role="separator"
    :aria-orientation="direction"
  >
    <span v-if="direction === 'horizontal' && (content || slots.default)" class="senro-divider__text">
      <slot>{{ content }}</slot>
    </span>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
