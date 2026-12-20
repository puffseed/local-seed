<!--
  业务说明：coding-ui · 【Tabs】统一切换
  - 类型 variant：
    · basic（默认）：浅灰轨道 + 白色滑块（基础 / 副文案共用）
    · slider：主题色 Pearl 滑块（文字 / 图标+文字）
    · chip：独立边框芯片
    · exquisite：精美标签（主题色底栏 + 选中页签凹角衔接）
  - 能力：禁用项 / 整组禁用 · 图标 · 副文案 · 圆点标记（basic 默认档；slider / chip 默认紧凑档）
  - 尺寸：size=default 页签高 30px（缺省）/ small 页签高 24px
  - 面板：variant=basic / exquisite 可用默认插槽或 #panel
  - 约定：v-model 绑定当前 name；items[].name 为主键（兼容 value 别名）

  ========== 使用示例 ==========
  <SeedTabs v-model="tab" :items="[{ name: 'a', label: '资料' }, { name: 'b', label: '设置' }]">
    <template #panel="{ item }">{{ item.label }} 内容</template>
  </SeedTabs>
  <SeedTabs v-model="mode" variant="slider" size="small" :items="modes" aria-label="模式" />
  <SeedTabs v-model="cat" variant="chip" :items="[{ name: 'c', label: 'Chip C' }]" />
  <SeedTabs v-model="lang" variant="exquisite" :items="[{ name: 'html', label: 'HTML' }, { name: 'vue', label: 'Vue' }]" />
-->

<script lang="ts">
export type { TabsSize, TabsVariant, TabItem } from './types'
</script>

<script setup lang="ts">
import type { TabItem, TabsSize, TabsVariant } from './types'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Component,
} from 'vue'

defineOptions({ name: 'SeedTabs' })


const model = defineModel<string>({ default: '' })

const props = withDefaults(
  defineProps<{
    /** 选项列表 */
    items?: TabItem[]
    /**
     * 形态
     * - basic：白色滑块（默认，含副文案）
     * - slider：主题色 Pearl 滑块
     * - chip：独立芯片
     * - exquisite：精美标签（主题色底栏 + 选中凹角）
     */
    variant?: TabsVariant
    /** 尺寸：default 30px / small 24px */
    size?: TabsSize
    /** 无障碍分组标签 */
    ariaLabel?: string
    /** 整组禁用 */
    disabled?: boolean
  }>(),
  {
    items: () => [],
    variant: 'basic',
    size: 'default',
    ariaLabel: '标签切换',
    disabled: false,
  },
)

const emit = defineEmits<{
  change: [name: string]
}>()

/** 解析选项主键 */
function itemKey(item: TabItem): string {
  return String(item.name || item.value || '')
}

const rootRef = ref<HTMLElement | null>(null)
/** basic / slider 共用跟手滑块样式（transform + width） */
const indicatorStyle = ref<Record<string, string>>({})
/** 仅首屏 / 换项 / 换形态时无过渡落位，点击切换保持丝滑 */
const indicatorInstant = ref(false)

const isChip = computed(() => props.variant === 'chip')
const isSlider = computed(() => props.variant === 'slider')
const isBasic = computed(() => props.variant === 'basic')
const isExquisite = computed(() => props.variant === 'exquisite')
/** basic / exquisite 支持面板；basic / slider 有跟手滑块 */
const hasPanel = computed(() => isBasic.value || isExquisite.value)
const hasIndicator = computed(() => isBasic.value || isSlider.value)

const current = computed(() => {
  const list = props.items
  const key = model.value
  if (key && list.some((i) => itemKey(i) === key && !i.disabled)) return key
  const first = list.find((i) => !i.disabled)
  return first ? itemKey(first) : ''
})

const activeItem = computed(() => props.items.find((i) => itemKey(i) === current.value))

function select(item: TabItem) {
  if (props.disabled || item.disabled) return
  const key = itemKey(item)
  if (key === model.value) return
  model.value = key
  emit('change', key)
}

/** 按当前激活项量测跟手块（basic 白滑块 / slider Pearl 共用） */
function syncIndicator() {
  if (!hasIndicator.value) return
  const root = rootRef.value
  if (!root) return
  const active = root.querySelector<HTMLElement>('.senro-tabs__tab.is-active')
  if (!active) {
    indicatorStyle.value = { opacity: '0' }
    return
  }
  indicatorStyle.value = {
    width: `${active.offsetWidth}px`,
    transform: `translateX(${active.offsetLeft}px)`,
    opacity: '1',
  }
}

/** 无过渡落位后再恢复动画（挂载 / 列表变更 / 形态切换） */
function syncIndicatorInstant() {
  indicatorInstant.value = true
  syncIndicator()
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      indicatorInstant.value = false
    })
  })
}

watch(current, async () => {
  await nextTick()
  syncIndicator()
})

watch(
  () => props.items,
  async () => {
    if (model.value && !props.items.some((i) => itemKey(i) === model.value)) {
      const first = props.items.find((i) => !i.disabled)
      if (first) model.value = itemKey(first)
    }
    await nextTick()
    syncIndicatorInstant()
  },
  { deep: true },
)

watch(
  () => props.variant,
  async () => {
    await nextTick()
    syncIndicatorInstant()
  },
)

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (!model.value && current.value) model.value = current.value
  nextTick(() => {
    syncIndicatorInstant()
    document.fonts?.ready.then(syncIndicatorInstant)
  })
  window.addEventListener('resize', syncIndicator)
  if (rootRef.value && 'ResizeObserver' in window) {
    /* 字重变化导致宽度微调时跟手续动画，勿瞬时打断 */
    resizeObserver = new ResizeObserver(() => syncIndicator())
    resizeObserver.observe(rootRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncIndicator)
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div
    class="senro-tabs"
    :class="[
      `senro-tabs--${variant}`,
      size === 'small' ? 'senro-tabs--small' : '',
      { 'is-disabled': disabled },
    ]"
  >
    <div
      ref="rootRef"
      class="senro-tabs__nav"
      :role="isChip ? 'group' : hasPanel ? 'tablist' : 'radiogroup'"
      :aria-label="ariaLabel"
      :aria-disabled="disabled || undefined"
    >
      <!-- basic 白滑块 / slider Pearl：同一跟手层 -->
      <div
        v-if="hasIndicator"
        class="senro-tabs__indicator"
        :class="{ 'senro-tabs__indicator--instant': indicatorInstant }"
        :style="indicatorStyle"
        aria-hidden="true"
      />

      <button
        v-for="(item, index) in items"
        :key="itemKey(item) || index"
        type="button"
        class="senro-tabs__tab"
        :class="{
          'is-active': itemKey(item) === current,
          'is-disabled': item.disabled,
        }"
        :role="isChip ? undefined : hasPanel ? 'tab' : 'radio'"
        :aria-selected="hasPanel ? itemKey(item) === current : undefined"
        :aria-checked="!hasPanel && !isChip ? itemKey(item) === current : undefined"
        :aria-pressed="isChip ? itemKey(item) === current : undefined"
        :aria-current="isSlider && itemKey(item) === current ? 'true' : undefined"
        :disabled="disabled || item.disabled"
        @click="select(item)"
      >
        <span v-if="item.icon" class="senro-tabs__icon" aria-hidden="true">
          <component :is="item.icon" :size="12" />
        </span>
        <span class="senro-tabs__label">{{ item.label }}</span>
        <i v-if="item.dot" class="senro-tabs__mark" aria-hidden="true" />
        <em v-if="item.sub" class="senro-tabs__sub">{{ item.sub }}</em>
      </button>
    </div>

    <div
      v-if="hasPanel && ($slots.panel || $slots.default)"
      class="senro-tabs__panel"
      role="tabpanel"
    >
      <slot name="panel" :item="activeItem" :name="current" />
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
