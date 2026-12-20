<!--
  业务说明：coding-ui · 全局【筛选】图标组件（漏斗小图标 + 下拉单选）
  - 用途：工具栏紧凑筛选（如作品管理按分类过滤）
  - 形态：方形描边图标钮 + 玻璃下拉列表；选中非空值时图标保持激活态
  - 尺寸两档：default 30×30（默认）/ small 24×24
  - 交互：默认边框线 + 主要文字色；悬停 / 激活边框与文字接入外观色（--primary）
  - 下拉浮层 Teleport 至 body 并以 fixed 定位（按触发钮 getBoundingClientRect 实时计算，
    滚动 / 缩放跟随重算）——规避玻璃卡片（backdrop-filter 层叠上下文）等把下拉
    盖在表格卡片之下产生「半透明残影被遮挡」的问题（与 Tooltip 同范式）
  - 约定：仅派发筛选值，列表过滤由业务接管；样式走站点 Token

  ========== 使用示例 ==========
  <SeedFilterIcon v-model="categoryFilter" :options="filterOptions" />
  <SeedFilterIcon
    v-model="categoryFilter"
    size="small"
    :options="[{ value: '', label: '全部分类' }, { value: '设计', label: '设计' }]"
    aria-label="筛选分类"
    :disabled="!categories.length"
  />
-->
<script lang="ts">
export type { FilterIconSize, FilterIconOption } from './types'
</script>

<script setup lang="ts">
import type { FilterIconSize, FilterIconOption } from './types'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedFilterIcon' })






const props = withDefaults(
  defineProps<{
    /** 尺寸：default 30×30 / small 24×24 */
    size?: FilterIconSize
    /** 筛选项 */
    options?: FilterIconOption[]
    /** 无障碍组名 */
    ariaLabel?: string
    /** 未筛选时 Tooltip */
    tooltip?: string
    /** 禁用 */
    disabled?: boolean
  }>(),
  {
    size: 'default',
    options: () => [],
    ariaLabel: '筛选',
    tooltip: '筛选',
    disabled: false,
  },
)

const model = defineModel<string>({ default: '' })

const emit = defineEmits<{
  /** 选中变化（与 v-model 同步后再派发） */
  change: [value: string]
}>()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)
/** 下拉菜单节点（视口钳制用） */
const menuRef = ref<HTMLElement | null>(null)
/** 下拉 fixed 定位样式（Teleport 后挂 body，JS 按触发钮矩形实时计算） */
const menuStyle = ref<Record<string, string>>({})

const EDGE = 8
/** 触发钮 → 下拉的垂直间距（与旧 absolute 布局的 --size-12 一致） */
const MENU_GAP = 12

/** 依据触发钮矩形计算下拉 fixed 定位（右缘对齐触发钮，保持旧视觉锚点） */
function updateMenuPosition() {
  const root = rootRef.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  menuStyle.value = {
    position: 'fixed',
    top: `${rect.bottom + MENU_GAP}px`,
    left: `${rect.right}px`,
    transform: 'translateX(-100%)',
    zIndex: '2200',
  }
  void nextTick(() => clampMenuToViewport())
}

/** 将已渲染下拉平移进视口（窄屏贴屏右缘时不裁切） */
function clampMenuToViewport() {
  const el = menuRef.value
  if (!el) return
  const box = el.getBoundingClientRect()
  const vw = window.innerWidth
  let dx = 0
  if (box.right > vw - EDGE) dx = vw - EDGE - box.right
  if (box.left + dx < EDGE) dx = EDGE - box.left
  if (!dx) return
  const prev = menuStyle.value
  const left = Number.parseFloat(String(prev.left ?? '0')) || 0
  menuStyle.value = { ...prev, left: `${left + dx}px` }
}

/** 当前选中项文案（激活态 Tooltip） */
const activeLabel = computed(
  () => props.options.find((item) => item.value === model.value)?.label || '',
)

const tipContent = computed(() =>
  model.value ? `已筛选：${activeLabel.value || model.value}` : props.tooltip,
)

function toggle() {
  if (props.disabled) return
  open.value = !open.value
}

function handleSelect(value: string) {
  open.value = false
  if (value === model.value) return
  model.value = value
  emit('change', value)
}

function onDocPointerDown(event: PointerEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (rootRef.value?.contains(target)) return
  // 下拉已 Teleport 至 body：点击菜单内部不关闭
  if (menuRef.value?.contains(target)) return
  open.value = false
}

function onEscKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') open.value = false
}

/** 开合期间跟随滚动 / 缩放重算定位（捕获阶段监听，覆盖内部滚动容器） */
watch(open, (value) => {
  if (value) {
    updateMenuPosition()
    window.addEventListener('scroll', updateMenuPosition, true)
    window.addEventListener('resize', updateMenuPosition)
  } else {
    window.removeEventListener('scroll', updateMenuPosition, true)
    window.removeEventListener('resize', updateMenuPosition)
  }
})

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown)
  document.addEventListener('keydown', onEscKeydown)
})

onBeforeUnmount(() => {
  // 触发钮卸载时同步收起下拉并解除跟随监听（防孤儿浮层残留）
  open.value = false
  document.removeEventListener('pointerdown', onDocPointerDown)
  document.removeEventListener('keydown', onEscKeydown)
  window.removeEventListener('scroll', updateMenuPosition, true)
  window.removeEventListener('resize', updateMenuPosition)
})
</script>

<template>
  <div ref="rootRef" class="senro-filter-icon" :class="{ 'senro-filter-icon--small': size === 'small' }">
    <button
      type="button"
      class="senro-filter-icon__btn"
      :class="{ 'senro-filter-icon__btn--active': open || Boolean(model) }"
      :aria-label="ariaLabel"
      :aria-expanded="open"
      :aria-haspopup="true"
      :disabled="disabled"
      @click="toggle"
    >
      <SeedTooltip :content="tipContent" placement="top">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M22 3H2l8 9.5V19l4 2v-8.5Z" />
        </svg>
      </SeedTooltip>
    </button>
    <!-- 下拉浮层 Teleport 至 body：fixed 定位跟随触发钮，规避玻璃卡片层叠上下文遮挡 -->
    <Teleport to="body">
      <div
        v-if="open"
        ref="menuRef"
        class="senro-filter-icon__menu"
        role="listbox"
        :aria-label="ariaLabel"
        :style="menuStyle"
      >
        <button
          v-for="opt in options"
          :key="opt.value || '__all__'"
          type="button"
          class="senro-filter-icon__item"
          :class="{ 'senro-filter-icon__item--active': model === opt.value }"
          role="option"
          :aria-selected="model === opt.value"
          @click="handleSelect(opt.value)"
        >
          {{ opt.label }}
        </button>
        <p v-if="!options.length" class="senro-filter-icon__empty">暂无筛选项</p>
      </div>
    </Teleport>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
