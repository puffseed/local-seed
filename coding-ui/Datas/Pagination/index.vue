<!--
  业务说明：coding-ui · 全局【分页】组件
  - 类型 type：default（缺省 · 总数 + 翻页文案 + 每页档位）/
    simple（精简 · 仅上一页 / 页码 / 下一页一体框）/
    background（带背景色 · 上一页 + 页码方块 + 省略号 + 下一页；当前页主色底）
  - 能力：总数展示、越界自动收敛（total / pageSize 变化时页码回缩到合法区间）、
    每页数量档位可配置（默认 8 / 20 / 50）、
    hide-on-single-page 仅一页时隐藏整组分页
  - 用法：v-model:page 绑定当前页（1 起始），v-model:pageSize 绑定每页数量；
    组件只负责页码与档位状态，数据切片由业务侧按 page / pageSize 自行计算

  ========== 使用示例 ==========
  <SeedPagination
    v-model:page="page"
    v-model:pageSize="pageSize"
    :total="list.length"
    :page-sizes="[8, 20, 50]"
  />
  <SeedPagination type="simple" v-model:page="page" v-model:pageSize="pageSize" :total="list.length" />
  <SeedPagination type="background" v-model:page="page" v-model:pageSize="pageSize" :total="list.length" />
  <SeedPagination hide-on-single-page v-model:page="page" v-model:pageSize="pageSize" :total="5" />
-->


<script lang="ts">
export type { PaginationType } from './types'
</script>

<script setup lang="ts">
import type { PaginationType } from './types'
import { computed, watch } from 'vue'

defineOptions({ name: 'SeedPagination' })

/** 页码项：数字或省略号 */
type PageItem = number | 'ellipsis'

const props = withDefaults(
  defineProps<{
    /** 类型：default 完整（缺省）/ simple 精简 / background 带背景色页码方块 */
    type?: PaginationType
    /** 数据总数 */
    total: number
    /** 每页数量档位（simple 不展示选择器） */
    pageSizes?: number[]
    /** 禁用 */
    disabled?: boolean
    /** 数量单位文案（默认「条」） */
    unit?: string
    /** 仅一页时隐藏整组分页 */
    hideOnSinglePage?: boolean
  }>(),
  {
    type: 'default',
    pageSizes: () => [8, 20, 50],
    disabled: false,
    unit: '条',
    hideOnSinglePage: false,
  },
)

/** 当前页（1 起始） */
const page = defineModel<number>('page', { default: 1 })
/** 每页数量 */
const pageSize = defineModel<number>('pageSize', { default: 8 })

/** 是否精简类型 */
const isSimple = computed(() => props.type === 'simple')

/** 是否带背景色页码方块 */
const isBackground = computed(() => props.type === 'background')

/** 总页数 */
const totalPages = computed(() => Math.max(1, Math.ceil(props.total / pageSize.value)))

/** 仅一页且开启隐藏时不渲染 */
const shouldHide = computed(() => props.hideOnSinglePage && totalPages.value <= 1)

/** 展示与跳转使用的安全页码（越界收敛） */
const safePage = computed(() => Math.min(Math.max(1, page.value), totalPages.value))

/**
 * 带背景色：页码序列（含省略号）
 * 例：1 2 3 4 5 6 … 100
 */
const pageItems = computed<PageItem[]>(() => {
  const total = totalPages.value
  const current = safePage.value
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  let start: number
  let end: number
  if (current <= 4) {
    start = 2
    end = 6
  } else if (current >= total - 3) {
    start = total - 5
    end = total - 1
  } else {
    start = current - 2
    end = current + 2
  }

  const items: PageItem[] = [1]
  if (start > 2) items.push('ellipsis')
  for (let i = start; i <= end; i += 1) items.push(i)
  if (end < total - 1) items.push('ellipsis')
  items.push(total)
  return items
})

/* 总数 / 每页数量变化后，页码回缩到合法区间 */
watch(totalPages, (value) => {
  if (page.value > value) page.value = value
})
watch(pageSize, () => {
  if (page.value > totalPages.value) page.value = totalPages.value
})

/** 翻页 */
function go(delta: number): void {
  goTo(safePage.value + delta)
}

/** 跳到指定页 */
function goTo(target: number): void {
  if (props.disabled) return
  if (target < 1 || target > totalPages.value || target === safePage.value) return
  page.value = target
}

/** 数量档位选项（Select 选项值为字符串，回传时转回数值） */
const sizeOptions = computed(() =>
  props.pageSizes.map((size) => ({ label: `${size} ${props.unit} / 页`, value: String(size) })),
)

/** 切换每页数量 */
function onSizeChange(value: string): void {
  const next = Number(value)
  if (!props.pageSizes.includes(next) || next === pageSize.value) return
  pageSize.value = next
}
</script>

<template>
  <nav
    v-if="!shouldHide"
    class="senro-pagination"
    :class="{
      'senro-pagination--disabled': disabled,
      'senro-pagination--simple': isSimple,
      'senro-pagination--background': isBackground,
    }"
    aria-label="分页"
  >
    <!-- 总数（精简类型不展示） -->
    <span v-if="!isSimple" class="senro-pagination__total">共 {{ total }} {{ unit }}</span>

    <!-- 上一页 / 页码 / 下一页 -->
    <div class="senro-pagination__nav">
      <button
        type="button"
        class="senro-pagination__btn"
        :disabled="disabled || safePage <= 1"
        aria-label="上一页"
        @click="go(-1)"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path d="m14.5 6.5-5.5 5.5 5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <!-- 带背景色：页码方块 + 省略号 -->
      <template v-if="isBackground">
        <template v-for="(item, index) in pageItems" :key="`${item}-${index}`">
          <span
            v-if="item === 'ellipsis'"
            class="senro-pagination__ellipsis"
            aria-hidden="true"
          >…</span>
          <button
            v-else
            type="button"
            class="senro-pagination__btn senro-pagination__page"
            :class="{ 'senro-pagination__btn--active': item === safePage }"
            :disabled="disabled"
            :aria-current="item === safePage ? 'page' : undefined"
            :aria-label="`第 ${item} 页`"
            @click="goTo(item)"
          >
            {{ item }}
          </button>
        </template>
      </template>

      <!-- default / simple：当前页 / 总页文案 -->
      <span
        v-else
        class="senro-pagination__pages"
        aria-live="polite"
      >{{ safePage }} / {{ totalPages }}</span>

      <button
        type="button"
        class="senro-pagination__btn"
        :disabled="disabled || safePage >= totalPages"
        aria-label="下一页"
        @click="go(1)"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path d="m9.5 6.5 5.5 5.5-5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    <!-- 每页数量（精简类型不展示；向上展开避免贴底被裁） -->
    <div v-if="!isSimple" class="senro-pagination__size">
      <SeedSelect
        size="small"
        placement="top"
        :model-value="String(pageSize)"
        :options="sizeOptions"
        :disabled="disabled || pageSizes.length <= 1"
        aria-label="每页数量"
        @update:model-value="onSizeChange"
      />
    </div>
  </nav>
</template>

<style lang="scss" scoped src="./index.scss"></style>
