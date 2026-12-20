<!--
  业务说明：coding-ui · 【Timeline 时间线】
  - 能力：按时间戳排列的活动流 · 自定义节点（颜色/尺寸/图标）· 时间戳位置（顶上/侧旁）
  - 默认布局（top）：时间在上 → 下方「标题 | 状态徽标」同行（与竖式 Steps 同构）
  - 可选 side：标题与时间左右排布 + 右侧状态徽标
  - 约定：Timeline 强调时间戳叙事，非任务进度

  ========== 使用示例 ==========
  <SeedTimeline :items="[{ timestamp: '10:24', title: '下单', status: 'completed' }]" />
  <SeedTimeline timestamp-position="side" :items="items" />
-->
<script lang="ts">
export type { TimelineStatus, TimelineItem } from './types'
</script>

<script setup lang="ts">
import type { TimelineStatus, TimelineItem } from './types'

defineOptions({ name: 'SeedTimeline' })

withDefaults(
  defineProps<{
    /** 活动列表 */
    items?: TimelineItem[]
    /** 时间戳位置：top 置于标题上方（默认）/ side 与标题同行 */
    timestampPosition?: 'side' | 'top'
    /** 是否倒序展示（调用方也可自行 reverse） */
    reverse?: boolean
  }>(),
  {
    items: () => [],
    timestampPosition: 'top',
    reverse: false,
  },
)

function statusLabel(item: TimelineItem) {
  if (item.statusText) return item.statusText
  if (item.status === 'completed') return '已完成'
  if (item.status === 'active') return '进行中'
  return '待处理'
}
</script>

<template>
  <div
    class="senro-timeline"
    :class="[`senro-timeline--ts-${timestampPosition}`]"
    role="list"
  >
    <div
      v-for="(item, index) in reverse ? [...items].reverse() : items"
      :key="index"
      class="senro-timeline__item"
      :class="[`is-${item.status || 'pending'}`]"
      role="listitem"
      :style="{
        '--senro-tl-node': `${item.size || 24}px`,
        ...(item.color ? { '--senro-tl-color': item.color } : {}),
      }"
    >
      <div class="senro-timeline__head">
        <div class="senro-timeline__node">
          <slot :name="`node-${index}`" :item="item">
            <svg
              v-if="item.status === 'completed'"
              class="senro-timeline__check"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              aria-hidden="true"
            >
              <path d="m4.5 12.75 6 6 9-13.5" stroke-linejoin="round" stroke-linecap="round" />
            </svg>
            <span v-else>{{ index + 1 }}</span>
          </slot>
        </div>
        <div
          v-if="index < items.length - 1"
          class="senro-timeline__line"
          aria-hidden="true"
        />
      </div>

      <div class="senro-timeline__body">
        <!-- 置顶：时间独占一行；下方仍为「标题 · 描述 | 状态」与竖式 Steps 同构 -->
        <div
          v-if="timestampPosition === 'top' && item.timestamp"
          class="senro-timeline__time senro-timeline__time--top"
        >
          {{ item.timestamp }}
        </div>
        <div class="senro-timeline__row">
          <div class="senro-timeline__main">
            <div class="senro-timeline__title">{{ item.title }}</div>
            <div
              v-if="timestampPosition === 'side' && item.timestamp"
              class="senro-timeline__time"
            >
              {{ item.timestamp }}
            </div>
            <div v-if="item.content" class="senro-timeline__content">{{ item.content }}</div>
          </div>
          <div class="senro-timeline__status">{{ statusLabel(item) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
