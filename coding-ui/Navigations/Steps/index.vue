<!--
  业务说明：coding-ui · 【Steps 步骤条】
  - 能力：基础分步（≥2）· 状态（wait/process/finish/error）· 自定义图标 · 水平/竖直
  - 交互：进度连线随 active 推进；完成节点勾选缩放（参考 check 动画）
  - 约定：v-model / active 为当前步骤下标（从 0 起）

  ========== 使用示例 ==========
  <SeedSteps v-model="step" :items="[{ title: '提交' }, { title: '审核' }, { title: '完成' }]" />
  <SeedSteps direction="vertical" :items="items" :active="1" />
-->
<script lang="ts">
export type { StepStatus, StepItem } from './types'
</script>

<script setup lang="ts">
import type { StepStatus, StepItem } from './types'
import { computed } from 'vue'

defineOptions({ name: 'SeedSteps' })


const model = defineModel<number>({ default: 0 })

const props = withDefaults(
  defineProps<{
    /** 步骤列表（至少 2 项，不足时前端仍渲染但会警告） */
    items?: StepItem[]
    /** 当前步骤（与 v-model 等价；未用 v-model 时可只传 active） */
    active?: number
    /** 方向 */
    direction?: 'horizontal' | 'vertical'
    /** 简易模式：不显示描述 */
    simple?: boolean
  }>(),
  {
    items: () => [
      { title: '步骤 1' },
      { title: '步骤 2' },
    ],
    active: undefined,
    direction: 'horizontal',
    simple: false,
  },
)

const emit = defineEmits<{
  change: [index: number]
}>()

const current = computed(() => (props.active != null ? props.active : model.value))

const safeItems = computed(() => (props.items.length >= 2 ? props.items : [...props.items, { title: '步骤' }].slice(0, 2)))

function resolveStatus(index: number, item: StepItem): StepStatus {
  if (item.status) return item.status
  if (index < current.value) return 'finish'
  if (index === current.value) return 'process'
  return 'wait'
}

function select(index: number) {
  model.value = index
  emit('change', index)
}

const progressRatio = computed(() => {
  const n = safeItems.value.length
  if (n <= 1) return 0
  return Math.min(1, Math.max(0, current.value / (n - 1)))
})
</script>

<template>
  <div
    class="senro-steps"
    :class="[`senro-steps--${direction}`, { 'senro-steps--simple': simple }]"
    role="list"
    :aria-label="'步骤条'"
  >
    <div v-if="direction === 'horizontal'" class="senro-steps__track" aria-hidden="true">
      <div class="senro-steps__bar" :style="{ width: `${progressRatio * 100}%` }" />
    </div>
    <div
      v-for="(item, index) in safeItems"
      :key="index"
      class="senro-steps__item"
      :class="[`is-${resolveStatus(index, item)}`]"
      role="listitem"
      :aria-current="index === current ? 'step' : undefined"
      @click="select(index)"
    >
      <div class="senro-steps__head">
        <span class="senro-steps__node">
          <slot :name="`icon-${index}`" :item="item" :index="index" :status="resolveStatus(index, item)">
            <svg
              v-if="resolveStatus(index, item) === 'finish'"
              class="senro-steps__check"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              aria-hidden="true"
            >
              <path d="m4.5 12.75 6 6 9-13.5" stroke-linejoin="round" stroke-linecap="round" />
            </svg>
            <span v-else-if="resolveStatus(index, item) === 'error'" aria-hidden="true">!</span>
            <span v-else>{{ index + 1 }}</span>
          </slot>
        </span>
        <span v-if="direction === 'vertical' && index < safeItems.length - 1" class="senro-steps__vline" aria-hidden="true" />
      </div>
      <div class="senro-steps__body">
        <div class="senro-steps__main">
          <div class="senro-steps__title">{{ item.title }}</div>
          <div v-if="!simple && item.description" class="senro-steps__desc">{{ item.description }}</div>
        </div>
        <div v-if="!simple" class="senro-steps__status">
          {{
            resolveStatus(index, item) === 'finish'
              ? '已完成'
              : resolveStatus(index, item) === 'process'
                ? '进行中'
                : resolveStatus(index, item) === 'error'
                  ? '异常'
                  : '待处理'
          }}
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
