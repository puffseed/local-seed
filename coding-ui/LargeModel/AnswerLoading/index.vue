<!--
  业务说明：coding-ui · AI 回答加载指示（WorkMate 创作空间等对话场景）
  - 文字扫光：径向渐变光斑在文案上左右往返（background-clip: text）
  - 外观业务：字色走 --title；扫光斑走 color-mix(--primary, --bg)，随浅 / 深 / 特色主题联动（禁写死色值）
  - 文案走真实文本节点（不用 ::before + CSS 变量 content，避免解析失败时整段不可见）
  - 尺寸经 size prop（字号 px，默认 16）
  - 减弱动效：prefers-reduced-motion 下调为静止实色字

  ========== 使用示例 ==========
  <SeedAnswerLoading />
  <SeedAnswerLoading text="回答中" :size="16" />
-->
<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'SeedAnswerLoading' })


const props = withDefaults(
  defineProps<{
    /** 加载文案 */
    text?: string
    /** 字号（px） */
    size?: number
  }>(),
  {
    text: '回答中',
    size: 16,
  },
)

/** 字号内联直出（避免仅靠 CSS 变量时被父级字阶压住）；行高按 --fs-16/--lh-24 比例 */
const loaderStyle = computed(() => ({
  fontSize: `${props.size}px`,
  lineHeight: `${Math.round(props.size * 1.5)}px`,
}))
</script>

<template>
  <span class="senro-answer-loading" :style="loaderStyle" role="status" :aria-label="text">{{ text }}</span>
</template>

<style lang="scss" scoped src="./index.scss"></style>
