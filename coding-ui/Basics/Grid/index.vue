<!--
  业务说明：coding-ui · 全局【栅格布局】组件（卡片业务容器包裹）
  - 用途：卡片列表的自适应网格容器，按断点自动切换列数，子项等宽铺满
  - 四档断点（与站点既有卡片网格断点一致）：
    · 移动端   <641px
    · 平板端   ≥641px
    · 网页端   ≥1025px
    · 大屏     ≥1441px
  - 能力：四端列数独立配置、间距可配（默认 --size-20）、minmax(0,1fr) 防溢出
  - 约定：列数为正整数；间距走 --size-* 档位

  ========== 使用示例 ==========
  <SeedGrid :mobile="2" :tablet="3" :desktop="4" :wide="5">
    <SeedCards v-for="item in list" ... />
  </SeedGrid>
-->
<script setup lang="ts">
defineOptions({ name: 'SeedGrid' })

withDefaults(
  defineProps<{
    /** 移动端列数（<641px） */
    mobile?: number
    /** 平板端列数（≥641px） */
    tablet?: number
    /** 网页端列数（≥1025px） */
    desktop?: number
    /** 大屏列数（≥1441px） */
    wide?: number
    /** 网格间距（含行 / 列） */
    gap?: string
  }>(),
  {
    mobile: 1,
    tablet: 2,
    desktop: 3,
    wide: 4,
    gap: 'var(--size-20)',
  },
)
</script>

<template>
  <div
    class="senro-grid"
    :style="{
      '--senro-grid-mobile': mobile,
      '--senro-grid-tablet': tablet,
      '--senro-grid-desktop': desktop,
      '--senro-grid-wide': wide,
      '--senro-grid-gap': gap,
    }"
  >
    <slot />
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
