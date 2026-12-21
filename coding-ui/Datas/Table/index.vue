<!--
  业务说明：coding-ui · 全局【表格】组件
  - 类型 type：bordered 带边框（默认）/ zebra 斑马纹
  - 结构：columns 列配置 + data 行数据驱动（外层容器窄屏横向滚动兜底）
  - 能力：列宽 / 对齐、行 key、单元格插槽（插槽名 = 列 key，回传 { row, index }）、
    dense 紧凑档、内置缺省态、可选行拖拽排序（sortable + @row-drop）、
    可选多选（selectable + v-model:selected，表头全选 / 半选）
  - 约定：行内交互经单元格插槽由业务接管；多选需配合 row-key；样式走站点 Token

  ========== 使用示例 ==========
  <SeedTable :columns="columns" :data="list" row-key="id" />
  <SeedTable type="zebra" :columns="columns" :data="list" row-key="id" />
  <SeedTable
    selectable
    v-model:selected="chosen"
    :columns="columns"
    :data="list"
    row-key="id"
  />
-->
<script lang="ts">
export type { TableColumn, TableType } from './types'
</script>

<script setup lang="ts">
import type { TableColumn, TableType } from './types'
import { computed } from 'vue'
import type { DragSortCanDrop } from '../DragSort/types'
import Checkbox from '../../Forms/Checkbox/index.vue'

defineOptions({ name: 'SeedTable' })


const selected = defineModel<Array<string | number>>('selected', { default: () => [] })

const props = withDefaults(
  defineProps<{
    /** 列配置 */
    columns: Array<TableColumn>
    /** 行数据 */
    data: Array<Record<string, unknown>>
    /** 表格类型：bordered 带边框（默认）/ zebra 斑马纹 */
    type?: TableType
    /** 行 key 字段名（多选 / 拖拽时建议必填；缺省按下标） */
    rowKey?: string
    /** 表格最小宽度（窄屏横向滚动兜底，如 720px） */
    minWidth?: string
    /** 紧凑密度（12px 字号，适合多列数据表） */
    dense?: boolean
    /** 空数据缺省文案 */
    emptyText?: string
    /** 启用多选（左侧勾选列；经 v-model:selected 回传行 key） */
    selectable?: boolean
    /** 禁用多选勾选 */
    selectDisabled?: boolean
    /** 启用行拖拽排序（左侧手柄列；落点经 row-drop 回传） */
    sortable?: boolean
    /** 禁用拖拽（筛选中 / 批量态等） */
    sortDisabled?: boolean
    /** 落点校验（如仅允许相同分类） */
    canDrop?: DragSortCanDrop | null
  }>(),
  {
    type: 'bordered',
    rowKey: '',
    minWidth: '',
    dense: false,
    emptyText: '暂无数据',
    selectable: false,
    selectDisabled: false,
    sortable: false,
    sortDisabled: false,
    canDrop: null,
  },
)

const emit = defineEmits<{
  /** 行拖拽落点（sortable 时；from/to 为 data 下标） */
  'row-drop': [payload: { from: number; to: number }]
  /** 多选变化（selectable 时） */
  'selection-change': [keys: Array<string | number>]
}>()

/** 空态列跨度（含可选勾选列 / 拖拽手柄列） */
const emptyColspan = computed(
  () => props.columns.length + (props.selectable ? 1 : 0) + (props.sortable ? 1 : 0),
)

function rowIdentity(row: Record<string, unknown>, index: number): string | number {
  if (props.rowKey && row[props.rowKey] != null && row[props.rowKey] !== '') {
    const raw = row[props.rowKey]
    return typeof raw === 'number' ? raw : String(raw)
  }
  return index
}

const allRowKeys = computed(() => props.data.map((row, index) => rowIdentity(row, index)))

const isAllSelected = computed(() => {
  const keys = allRowKeys.value
  return keys.length > 0 && keys.every((k) => selected.value.includes(k))
})

const isPartialSelected = computed(() => {
  const keys = allRowKeys.value
  if (!keys.length) return false
  const n = keys.filter((k) => selected.value.includes(k)).length
  return n > 0 && n < keys.length
})

function isRowSelected(row: Record<string, unknown>, index: number) {
  return selected.value.includes(rowIdentity(row, index))
}

function setSelected(next: Array<string | number>) {
  selected.value = next
  emit('selection-change', next)
}

function toggleRow(row: Record<string, unknown>, index: number, checked: boolean | string[]) {
  if (props.selectDisabled) return
  const key = rowIdentity(row, index)
  const on = checked === true
  const set = new Set(selected.value)
  if (on) set.add(key)
  else set.delete(key)
  setSelected([...set])
}

function toggleAll(checked: boolean | string[]) {
  if (props.selectDisabled) return
  if (checked === true) setSelected([...allRowKeys.value])
  else setSelected([])
}

function cellClass(col: TableColumn): string | undefined {
  const classes: string[] = []
  if (col.align) classes.push(`senro-table__cell--${col.align}`)
  if (col.wrap) classes.push('senro-table__cell--wrap')
  return classes.length ? classes.join(' ') : undefined
}

function cellStyle(col: TableColumn): Record<string, string> | undefined {
  return col.width ? { width: col.width, maxWidth: col.width } : undefined
}

function handleRowDrop(payload: { from: number; to: number }) {
  emit('row-drop', { from: payload.from, to: payload.to })
}
</script>

<template>
  <div
    class="senro-table"
    :class="[
      `senro-table--${type}`,
      {
        'senro-table--dense': dense,
        'senro-table--selectable': selectable,
      },
    ]"
  >
    <table class="senro-table__inner" :style="minWidth ? { minWidth } : undefined">
      <thead>
        <tr>
          <th v-if="selectable" class="senro-table__check-cell" scope="col">
            <Checkbox
              :model-value="isAllSelected"
              :indeterminate="isPartialSelected"
              :disabled="selectDisabled || !data.length"
              aria-label="全选"
              @update:model-value="toggleAll"
            />
          </th>
          <th v-if="sortable" class="senro-table__drag-cell" scope="col">
            <span class="senro-table__drag-label" aria-hidden="true" />
          </th>
          <th
            v-for="col in columns"
            :key="col.key"
            :class="cellClass(col)"
            :style="cellStyle(col)"
            scope="col"
          >
            {{ col.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <!-- 可排序：DragSort display:contents，行直接参与 tbody 布局 -->
        <SeedDragSort
          v-if="sortable && data.length"
          :model-value="data"
          mode="handle"
          :item-key="rowKey"
          :disabled="sortDisabled"
          :auto-reorder="false"
          :indicator="false"
          :can-drop="canDrop"
          handle-title="拖拽排序"
          @drop="handleRowDrop"
        >
          <template #default="{ item: row, index, itemAttrs, handleAttrs, dragging, dropTarget }">
            <tr
              v-bind="itemAttrs"
              class="senro-table__row"
              :class="{
                'senro-table__row--dragging': dragging,
                'senro-table__row--drop': dropTarget,
                'senro-table__row--selected': selectable && isRowSelected(row, index),
              }"
            >
              <td v-if="selectable" class="senro-table__check-cell">
                <Checkbox
                  :model-value="isRowSelected(row, index)"
                  :disabled="selectDisabled"
                  :aria-label="`选择第 ${index + 1} 行`"
                  @update:model-value="(v) => toggleRow(row, index, v)"
                />
              </td>
              <td class="senro-table__drag-cell">
                <span
                  class="senro-table__drag-handle"
                  :class="{ 'senro-table__drag-handle--disabled': sortDisabled }"
                  v-bind="handleAttrs"
                >⠿</span>
              </td>
              <td
                v-for="col in columns"
                :key="col.key"
                :class="cellClass(col)"
                :style="cellStyle(col)"
              >
                <slot :name="col.key" :row="row" :index="index">{{ row[col.key] }}</slot>
              </td>
            </tr>
          </template>
        </SeedDragSort>
        <template v-else>
          <tr
            v-for="(row, index) in data"
            :key="rowIdentity(row, index)"
            class="senro-table__row"
            :class="{ 'senro-table__row--selected': selectable && isRowSelected(row, index) }"
          >
            <td v-if="selectable" class="senro-table__check-cell">
              <Checkbox
                :model-value="isRowSelected(row, index)"
                :disabled="selectDisabled"
                :aria-label="`选择第 ${index + 1} 行`"
                @update:model-value="(v) => toggleRow(row, index, v)"
              />
            </td>
            <td
              v-for="col in columns"
              :key="col.key"
              :class="cellClass(col)"
              :style="cellStyle(col)"
            >
              <slot :name="col.key" :row="row" :index="index">{{ row[col.key] }}</slot>
            </td>
          </tr>
        </template>
        <tr v-if="!data.length" class="senro-table__row--empty">
          <td :colspan="emptyColspan">
            <SeedEmpty compact :description="emptyText" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
