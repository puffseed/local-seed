<!--
  业务说明：coding-ui · 全局【拖拽排序】组件（原生 HTML5 DnD）
  - 用途：列表项拖拽重排（台词行 / 分类行 / 表格行 / 卡片等同构场景）
  - 三种模式：
    · handle — 仅手柄可拖（整项接收 drop），避免与行内输入选文冲突
    · armed  — 按住手柄后整项才 draggable（输入框友好）
    · gate   — 项常开 draggable，仅手柄武装后 dragstart 放行
  - 插入线（indicator，默认开）：容器级单线 overlay，落在目标与相邻项实测间隙中点
    （closestCenter：指针过垂直/水平中点翻侧；首尾无邻项时用 fallback 半间距）
    · 开启时根节点改为真实 flex 盒（不可再 display:contents）
    · 表格等须保留 contents 布局时传 :indicator="false"
  - indicator-target：测内层卡片（如台词行 `.script-editor__row`），默认测 item 根
  - 约定：默认原地 splice；autoReorder=false 时仅派发 drop
  - 插槽仍暴露 drop-edge / drop-target，便于业务自定义高亮

  ========== 使用示例 ==========
  <SeedDragSort v-model="list" mode="handle" axis="y" @reorder="notify('顺序已调整')">
    <template #default="{ item, itemAttrs, handleAttrs, dragging }">
      <div v-bind="itemAttrs" :class="{ 'row--dragging': dragging }">
        <span v-bind="handleAttrs" class="row__drag">⠿</span>
        <SeedInput v-model="item.name" />
      </div>
    </template>
  </SeedDragSort>
  <SeedDragSort :model-value="rows" mode="handle" :indicator="false" :auto-reorder="false" @drop="onDrop" />
-->
<script lang="ts">
export type { DragSortDropEdge, DragSortCanDrop, DragSortMode, DragSortAxis } from './types'
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DragSortAxis, DragSortCanDrop, DragSortDropEdge, DragSortMode } from './types'

defineOptions({ name: 'SeedDragSort' })


const props = withDefaults(
  defineProps<{
    /** 可排序列表（原地 splice，保持元素引用；元素类型由业务决定） */
    modelValue: any[]
    /**
     * 拖拽触发模式
     * - handle：仅手柄 draggable
     * - armed：手柄 mousedown 后整项 draggable
     * - gate：整项常开 draggable，手柄武装后 dragstart 才放行
     */
    mode?: DragSortMode
    /** 禁用拖拽（如批量操作态） */
    disabled?: boolean
    /** 是否由组件自动 splice 重排；false 时仅派发 drop */
    autoReorder?: boolean
    /** 对象项的唯一键字段（如 `_id`）；不传则用下标 */
    itemKey?: string
    /** 手柄无障碍 / title 文案 */
    handleTitle?: string
    /** 落点校验（返回 false 则不可落在该目标上） */
    canDrop?: DragSortCanDrop | null
    /**
     * 落点方位轴向：
     * - xy（默认）：四边最近侧（适合网格 / 横纵混排）
     * - y：仅按垂直中点判 top/bottom（纵向列表）
     * - x：仅按水平中点判 left/right
     */
    axis?: DragSortAxis
    /**
     * 是否显示插入指示线（默认 true）
     * - true：根节点为 flex 定位盒 + 间隙中点单线
     * - false：display:contents（表格行等场景必关）
     */
    indicator?: boolean
    /** 指示线测量目标（CSS 选择器，相对 item 根）；空则测 item 自身 */
    indicatorTarget?: string
    /** 指示线起点内边距（纵轴=left / 横轴=top） */
    indicatorInsetStart?: string
    /** 指示线终点内边距（纵轴=right / 横轴=bottom） */
    indicatorInsetEnd?: string
    /** 首/尾无邻项时，指示线相对外缘的半间距（px） */
    indicatorFallbackGap?: number
  }>(),
  {
    mode: 'armed',
    disabled: false,
    autoReorder: true,
    itemKey: '',
    handleTitle: '拖拽排序',
    canDrop: null,
    axis: 'xy',
    indicator: true,
    indicatorTarget: '',
    indicatorInsetStart: '',
    indicatorInsetEnd: '',
    indicatorFallbackGap: 10,
  },
)

const emit = defineEmits<{
  /** v-model 同步（与 modelValue 同引用） */
  'update:modelValue': [value: any[]]
  /** 自动重排完成 */
  reorder: [payload: { from: number; to: number }]
  /** 落点（autoReorder=false 或业务需接管时） */
  drop: [payload: { from: number; to: number; edge: DragSortDropEdge | '' }]
}>()

const rootRef = ref<HTMLElement | null>(null)
/** 手柄已武装的下标（armed / gate） */
const armedIndex = ref(-1)
/** 拖拽源下标 */
const dragFrom = ref(-1)
/** 悬停落点下标 */
const dropOver = ref(-1)
/** 落点方位 */
const dropEdge = ref<DragSortDropEdge | ''>('')
/** 插入线偏移（相对根节点；<0 隐藏） */
const indicatorOffset = ref(-1)

const indicatorAxis = computed(() => (props.axis === 'x' ? 'x' : 'y'))

const rootStyle = computed((): Record<string, string> | undefined => {
  if (!props.indicator) return undefined
  const style: Record<string, string> = {}
  if (props.indicatorInsetStart) {
    style['--senro-drag-indicator-inset-start'] = props.indicatorInsetStart
  }
  if (props.indicatorInsetEnd) {
    style['--senro-drag-indicator-inset-end'] = props.indicatorInsetEnd
  }
  return Object.keys(style).length ? style : undefined
})

const indicatorStyle = computed((): Record<string, string> => {
  if (indicatorAxis.value === 'x') {
    return { left: `${indicatorOffset.value}px` }
  }
  return { top: `${indicatorOffset.value}px` }
})

function resolveKey(item: any, index: number): string | number {
  if (props.itemKey && item && typeof item === 'object' && props.itemKey in item) {
    const key = item[props.itemKey]
    if (key != null && key !== '') return String(key)
  }
  return index
}

function clearDrag() {
  armedIndex.value = -1
  dragFrom.value = -1
  dropOver.value = -1
  dropEdge.value = ''
  indicatorOffset.value = -1
}

function resolveDropEdge(event: DragEvent, el: HTMLElement): DragSortDropEdge {
  const rect = el.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  if (props.axis === 'y') {
    return y < rect.height / 2 ? 'top' : 'bottom'
  }
  if (props.axis === 'x') {
    return x < rect.width / 2 ? 'left' : 'right'
  }
  const toLeft = Math.max(0, x)
  const toRight = Math.max(0, rect.width - x)
  const toTop = Math.max(0, y)
  const toBottom = Math.max(0, rect.height - y)
  const nearest = Math.min(toLeft, toRight, toTop, toBottom)
  if (nearest === toLeft) return 'left'
  if (nearest === toRight) return 'right'
  if (nearest === toTop) return 'top'
  return 'bottom'
}

/** 按 edge 将 to 折算为插入下标（左/上=目标前，右/下=目标后） */
function resolveInsertIndex(from: number, to: number, edge: DragSortDropEdge | ''): number {
  let dest = to
  if (edge === 'right' || edge === 'bottom') dest = to + 1
  if (from < dest) dest -= 1
  return Math.max(0, Math.min(props.modelValue.length, dest))
}

function queryItemEls(): HTMLElement[] {
  const root = rootRef.value
  if (!root) return []
  return Array.from(root.querySelectorAll<HTMLElement>('[data-senro-drag-item]'))
}

function resolveMeasureEl(itemEl: HTMLElement): HTMLElement {
  if (!props.indicatorTarget) return itemEl
  return (itemEl.querySelector(props.indicatorTarget) as HTMLElement | null) || itemEl
}

/** 间隙中点插入线（对齐 ScriptLinesEditor closestCenter 策略） */
function updateIndicator(event: DragEvent, toIndex: number, edge: DragSortDropEdge | '') {
  if (!props.indicator || toIndex < 0 || !edge || dragFrom.value === toIndex) {
    indicatorOffset.value = -1
    return
  }
  const root = rootRef.value
  const items = queryItemEls()
  const itemEl = items[toIndex]
  if (!root || !itemEl) {
    indicatorOffset.value = -1
    return
  }
  const targetEl = resolveMeasureEl(itemEl)
  const targetRect = targetEl.getBoundingClientRect()
  const gap = props.indicatorFallbackGap
  const horizontal = edge === 'left' || edge === 'right'

  let boundary: number
  if (horizontal) {
    if (edge === 'left') {
      const prev = toIndex > 0 ? items[toIndex - 1] : null
      const prevRect = prev ? resolveMeasureEl(prev).getBoundingClientRect() : null
      boundary = prevRect ? (prevRect.right + targetRect.left) / 2 : targetRect.left - gap
    } else {
      const next = toIndex < items.length - 1 ? items[toIndex + 1] : null
      const nextRect = next ? resolveMeasureEl(next).getBoundingClientRect() : null
      boundary = nextRect ? (targetRect.right + nextRect.left) / 2 : targetRect.right + gap
    }
    const rootRect = root.getBoundingClientRect()
    indicatorOffset.value = boundary - rootRect.left + root.scrollLeft
    return
  }

  if (edge === 'top') {
    const prev = toIndex > 0 ? items[toIndex - 1] : null
    const prevRect = prev ? resolveMeasureEl(prev).getBoundingClientRect() : null
    boundary = prevRect ? (prevRect.bottom + targetRect.top) / 2 : targetRect.top - gap
  } else {
    const next = toIndex < items.length - 1 ? items[toIndex + 1] : null
    const nextRect = next ? resolveMeasureEl(next).getBoundingClientRect() : null
    boundary = nextRect ? (targetRect.bottom + nextRect.top) / 2 : targetRect.bottom + gap
  }
  const rootRect = root.getBoundingClientRect()
  indicatorOffset.value = boundary - rootRect.top + root.scrollTop
}

function onDragStart(index: number, event: DragEvent) {
  if (props.disabled) {
    event.preventDefault()
    return
  }
  if (props.mode === 'gate' && armedIndex.value !== index) {
    event.preventDefault()
    return
  }
  dragFrom.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }
}

function acceptsDrop(toIndex: number): boolean {
  const from = dragFrom.value
  if (from < 0 || from === toIndex) return false
  if (!props.canDrop) return true
  return props.canDrop({
    from,
    to: toIndex,
    fromItem: props.modelValue[from],
    toItem: props.modelValue[toIndex],
  })
}

function onDragOver(index: number, event: DragEvent) {
  if (props.disabled || dragFrom.value < 0 || dragFrom.value === index) {
    if (dragFrom.value === index) {
      dropOver.value = -1
      dropEdge.value = ''
      indicatorOffset.value = -1
    }
    return
  }
  if (!acceptsDrop(index)) {
    dropOver.value = -1
    dropEdge.value = ''
    indicatorOffset.value = -1
    return
  }
  dropOver.value = index
  const el = event.currentTarget
  const measureHost = el instanceof HTMLElement ? el : null
  const measureEl =
    measureHost && props.indicatorTarget
      ? (measureHost.querySelector(props.indicatorTarget) as HTMLElement | null) || measureHost
      : measureHost
  if (measureEl) dropEdge.value = resolveDropEdge(event, measureEl)
  else dropEdge.value = ''
  updateIndicator(event, index, dropEdge.value)
}

function onDrop(index: number) {
  const from = dragFrom.value
  const edge = dropEdge.value
  const allowed = acceptsDrop(index)
  clearDrag()
  if (props.disabled || from < 0 || from === index || !allowed) return

  const to = resolveInsertIndex(from, index, edge)
  if (from === to) return

  if (!props.autoReorder) {
    emit('drop', { from, to, edge })
    return
  }

  const list = props.modelValue
  const [moved] = list.splice(from, 1)
  list.splice(to, 0, moved)
  emit('update:modelValue', list)
  emit('reorder', { from, to })
}

function arm(index: number) {
  if (props.disabled) return
  armedIndex.value = index
}

function disarmIfIdle() {
  if (dragFrom.value < 0) armedIndex.value = -1
}

/** 根节点 dragover：统一从 data 项解析落点（含项内子节点冒泡） */
function onRootDragOver(event: DragEvent) {
  if (!props.indicator || props.disabled || dragFrom.value < 0) return
  const hit = (event.target as HTMLElement | null)?.closest?.('[data-senro-drag-item]') as HTMLElement | null
  if (!hit) return
  const index = Number(hit.getAttribute('data-senro-drag-item'))
  if (Number.isNaN(index)) return
  if (dragFrom.value === index) {
    dropOver.value = -1
    dropEdge.value = ''
    indicatorOffset.value = -1
    return
  }
  if (!acceptsDrop(index)) return
  event.preventDefault()
  dropOver.value = index
  const measureEl = props.indicatorTarget
    ? (hit.querySelector(props.indicatorTarget) as HTMLElement | null) || hit
    : hit
  dropEdge.value = resolveDropEdge(event, measureEl)
  updateIndicator(event, index, dropEdge.value)
}

function getItemAttrs(index: number) {
  const base = {
    'data-senro-drag-item': String(index),
    onDragover: (event: DragEvent) => {
      if (props.disabled || dragFrom.value < 0) return
      if (dragFrom.value !== index && !acceptsDrop(index)) {
        onDragOver(index, event)
        return
      }
      event.preventDefault()
      onDragOver(index, event)
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      onDrop(index)
    },
    onDragend: clearDrag,
  }

  if (props.mode === 'handle') {
    return base
  }

  if (props.mode === 'armed') {
    return {
      ...base,
      draggable: !props.disabled && armedIndex.value === index,
      onDragstart: (event: DragEvent) => onDragStart(index, event),
    }
  }

  return {
    ...base,
    draggable: !props.disabled,
    onDragstart: (event: DragEvent) => onDragStart(index, event),
  }
}

function getHandleAttrs(index: number) {
  const label = { title: props.handleTitle, 'aria-label': props.handleTitle }

  if (props.mode === 'handle') {
    return {
      ...label,
      draggable: !props.disabled,
      onDragstart: (event: DragEvent) => onDragStart(index, event),
      onDragend: clearDrag,
    }
  }

  return {
    ...label,
    onMousedown: () => arm(index),
    onMouseup: disarmIfIdle,
    onClick: (event: MouseEvent) => event.stopPropagation(),
  }
}
</script>

<template>
  <div
    ref="rootRef"
    class="senro-drag-sort"
    :class="{
      'senro-drag-sort--box': indicator,
      'senro-drag-sort--axis-x': indicator && indicatorAxis === 'x',
    }"
    :style="rootStyle"
    @dragover="onRootDragOver"
  >
    <slot
      v-for="(item, index) in modelValue"
      :key="resolveKey(item, index)"
      :item="item"
      :index="index"
      :item-attrs="getItemAttrs(index)"
      :handle-attrs="getHandleAttrs(index)"
      :dragging="dragFrom === index"
      :drop-target="dropOver === index && dragFrom !== index"
      :drop-edge="dropOver === index ? dropEdge : ''"
    />
    <div
      v-if="indicator && indicatorOffset >= 0"
      class="senro-drag-sort__indicator"
      :class="`senro-drag-sort__indicator--${indicatorAxis}`"
      :style="indicatorStyle"
      aria-hidden="true"
    />
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
