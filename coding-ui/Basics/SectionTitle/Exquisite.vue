<!--
  业务说明：SectionTitle · 精美套件（exquisite）
  - 一 / 二 / 三级形态锁定，不可互换分类皮相；仅由入口传入 align
  - 后续新增套件：同目录增文件（如 Foo.vue），在 index 按 type 挂载即可
-->
<script setup lang="ts">
import { computed } from 'vue'
import type { SectionTitleAlign, SectionTitleLevel } from './types'

defineOptions({ name: 'SectionTitleExquisite' })

const props = withDefaults(
  defineProps<{
    /** 主标题 */
    title: string
    /** 锁定分类：1 / 2 / 3 */
    level?: SectionTitleLevel
    /** 显示位置 */
    align?: SectionTitleAlign
    /** 副标题 */
    subtitle?: string
    /** 一级序号水印 */
    index?: string | number
  }>(),
  {
    level: 1,
    align: 'left',
  },
)

const indexText = computed(() => {
  if (props.index === undefined || props.index === '') return ''
  if (typeof props.index === 'number') return String(props.index).padStart(2, '0')
  return String(props.index)
})
</script>

<template>
  <!-- 一级：序号水印 + 主副标题 + 底色条；双圆：居左在右、居右在左、居中不显示 -->
  <div v-if="level === 1" class="senro-st-exq senro-st-exq--l1" :class="`senro-st-exq--${align}`">
    <span v-if="indexText" class="senro-st-exq__index" aria-hidden="true">{{ indexText }}</span>
    <div class="senro-st-exq__l1-main">
      <span class="senro-st-exq__text">{{ title }}</span>
      <span v-if="align !== 'center'" class="senro-st-exq__duo" aria-hidden="true">
        <span class="senro-st-exq__duo-fill" />
        <span class="senro-st-exq__duo-ring" />
      </span>
    </div>
    <span v-if="subtitle" class="senro-st-exq__subtitle">{{ subtitle }}</span>
    <span class="senro-st-exq__accent" aria-hidden="true" />
  </div>

  <!-- 二级：左侧双圆 + 主标题 + 同行英文 -->
  <div
    v-else-if="level === 2"
    class="senro-st-exq senro-st-exq--l2"
    :class="`senro-st-exq--${align}`"
  >
    <span class="senro-st-exq__duo senro-st-exq__duo--soft" aria-hidden="true">
      <span class="senro-st-exq__duo-soft" />
      <span class="senro-st-exq__duo-fill" />
    </span>
    <span class="senro-st-exq__text">{{ title }}</span>
    <span v-if="subtitle" class="senro-st-exq__subtitle">{{ subtitle }}</span>
  </div>

  <!-- 三级：圆点 + 主标题 -->
  <div
    v-else
    class="senro-st-exq senro-st-exq--l3"
    :class="`senro-st-exq--${align}`"
  >
    <span class="senro-st-exq__dot" aria-hidden="true" />
    <span class="senro-st-exq__text">{{ title }}</span>
  </div>
</template>

<style lang="scss" scoped src="./Exquisite.scss"></style>
