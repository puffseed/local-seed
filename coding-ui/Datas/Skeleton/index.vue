<!--
  业务说明：coding-ui · 全局【骨架屏】组件（Datas）
  - 类型 type：table（表格行条 · 缺省）/ card（卡片：封面块 + 文案行）
  - 加载占位，不承载业务数据；脉冲动画默认开启（animated=false 可关）
  - table：四条不等宽圆角条，模拟表行 / 段落加载
  - card：圆角卡片壳 + 上封面块 + 下四行文案条

  ========== 使用示例 ==========
  <SeedSkeleton />
  <SeedSkeleton type="table" />
  <SeedSkeleton type="card" />
  <SeedSkeleton type="card" :animated="false" />
-->
<script lang="ts">
export type { SkeletonType } from './types'
</script>

<script setup lang="ts">
import type { SkeletonType } from './types'

defineOptions({ name: 'SeedSkeleton' })

withDefaults(
  defineProps<{
    /** 类型：table 表格行条（缺省）/ card 卡片 */
    type?: SkeletonType
    /** 脉冲动画（默认开） */
    animated?: boolean
  }>(),
  {
    type: 'table',
    animated: true,
  },
)

/** 表格行条相对宽度（对齐常见段落骨架） */
const TABLE_WIDTHS = ['30%', '100%', '100%', '60%'] as const

/** 卡片文案行相对宽度 */
const CARD_LINE_WIDTHS = ['100%', '80%', '100%', '50%'] as const
</script>

<template>
  <div
    class="senro-skeleton"
    :class="[
      `senro-skeleton--${type}`,
      { 'senro-skeleton--animated': animated },
    ]"
    aria-busy="true"
    aria-live="polite"
    role="status"
  >
    <template v-if="type === 'card'">
      <div class="senro-skeleton__media" />
      <div class="senro-skeleton__lines">
        <span
          v-for="(width, index) in CARD_LINE_WIDTHS"
          :key="`card-${index}`"
          class="senro-skeleton__bar"
          :style="{ width }"
        />
      </div>
    </template>

    <template v-else>
      <span
        v-for="(width, index) in TABLE_WIDTHS"
        :key="`table-${index}`"
        class="senro-skeleton__bar"
        :style="{ width }"
      />
    </template>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
