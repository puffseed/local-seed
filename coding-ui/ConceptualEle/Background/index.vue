<!--
  业务说明：coding-ui · 概念元素【背景纹】（可选装饰）
  - type=grid（默认）：细密方格网格（首页同款）；type=checker：45° 棋盘格纹
  - 可选顶部椭圆径向渐隐（masked）
  - 绝对铺满父级（父级需 position: relative）；pointer-events: none
  - 不承载业务语义；跨项目可按需引入

  ========== 使用示例 ==========
  <div class="page" style="position: relative">
    <SeedBackground />
    <main>…</main>
  </div>
  <SeedBackground :opacity="0.4" :masked="false" />
  <SeedBackground type="checker" />
-->
<script setup lang="ts">
import type { BackgroundType } from './types'

defineOptions({ name: 'SeedBackground' })

withDefaults(
  defineProps<{
    /** 背景纹类型：grid 细密网格（默认）/ checker 棋盘格 */
    type?: BackgroundType
    /** 网格不透明度（0–1） */
    opacity?: number
    /** 顶部径向渐隐遮罩（首页默认开） */
    masked?: boolean
  }>(),
  {
    type: 'grid',
    opacity: 0.5,
    masked: true,
  },
)
</script>

<template>
  <div
    class="senro-background"
    :class="[type === 'checker' && 'senro-background--checker', { 'senro-background--masked': masked }]"
    :style="{ opacity }"
    aria-hidden="true"
  />
</template>

<style lang="scss" scoped src="./index.scss"></style>
