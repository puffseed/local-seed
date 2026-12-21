<!--
  业务说明：coding-ui · 全局【分类管理】（Datas）
  - 入口：紧凑小图标 + Tooltip；与 LayoutSwitch / 批量删除同规格命中区
  - CRUD：默认点击入口打开内置弹窗——增 / 改名称(·标识) / 删(二次确认) / 拖拽排序 / 保存
  - 仅入口：`trigger-only` 时不挂弹窗，只派发 click（业务自管弹窗）
  - 保存：派发 save + update:categories；受控 v-model 时不自动关窗；未受控时内部关闭

  ========== 使用示例 ==========
  <SeedCategory trigger-only :disabled="batchMode" @click="openOwnDialog" />
  <SeedCategory
    v-model="visible"
    v-model:categories="categories"
    title="管理作品分类"
    :saving="saving"
    @save="persistCategories"
  />
  <SeedCategory v-model:categories="categories" show-key :max-count="20" @save="persistCategories" />
-->
<script lang="ts">
export type { CategoryItem, CategoryDraftItem } from './types'
</script>

<script setup lang="ts">
import { computed, getCurrentInstance } from 'vue'
import CategoryDialog from './CategoryDialog.vue'
import type { CategoryItem } from './types'

defineOptions({ name: 'SeedCategory' })

const visible = defineModel<boolean>({ default: false })
const categories = defineModel<CategoryItem[]>('categories', { default: () => [] })

const props = withDefaults(
  defineProps<{
    /** 禁用入口 */
    disabled?: boolean
    /** Tooltip 文案 */
    tooltip?: string
    /** 无障碍标签 */
    ariaLabel?: string
    /**
     * 仅入口按钮：不挂载内置 CRUD 弹窗，点击只派发 click
     */
    triggerOnly?: boolean
    /** 弹窗标题 */
    title?: string
    /** 顶部说明 */
    hint?: string
    /** 弹窗无障碍标签 */
    dialogAriaLabel?: string
    /** 分类数量上限（0 = 不限） */
    maxCount?: number
    /** 名称最大长度 */
    nameMaxLength?: number
    /** 是否展示分类标识列 */
    showKey?: boolean
    /** 标识输入占位 */
    keyPlaceholder?: string
    /** 标识 Tooltip */
    keyTooltip?: string
    /** 名称输入占位 */
    namePlaceholder?: string
    /** 新增输入占位 */
    addPlaceholder?: string
    /** 保存中 */
    saving?: boolean
    /** 弹窗 z-index */
    zIndex?: number
    /** 弹窗宽度 */
    width?: string
  }>(),
  {
    disabled: false,
    tooltip: '管理分类',
    ariaLabel: '管理分类',
    triggerOnly: false,
    title: '管理分类',
    hint: '删除分类点「保存」后生效；按住 ⠿ 可调整顺序。',
    dialogAriaLabel: '',
    maxCount: 20,
    nameMaxLength: 20,
    showKey: false,
    keyPlaceholder: '分类标识',
    keyTooltip: '分类标识：小写字母开头的 slug（字母 / 数字 / - / _）',
    namePlaceholder: '分类名称',
    addPlaceholder: '新分类名称',
    saving: false,
    zIndex: 3200,
    width: 'min(640px, 100%)',
  },
)

const emit = defineEmits<{
  /** 点击入口 */
  click: [event: MouseEvent]
  /** 保存（业务落库） */
  save: [categories: CategoryItem[]]
  /** 取消 / 关闭弹窗 */
  cancel: []
}>()

const manageEnabled = computed(() => !props.triggerOnly)

/** 父级是否绑定了 v-model（有则保存后不自动关窗） */
function isVisibleControlled(): boolean {
  const raw = getCurrentInstance()?.vnode.props
  return Boolean(raw && 'onUpdate:modelValue' in raw)
}

function handleClick(event: MouseEvent) {
  if (event.defaultPrevented) return
  emit('click', event)
  if (!manageEnabled.value || props.disabled) return
  visible.value = true
}

function handleSave(next: CategoryItem[]) {
  categories.value = next
  emit('save', next)
  if (!isVisibleControlled()) {
    visible.value = false
  }
}

function handleCancel() {
  emit('cancel')
}
</script>

<template>
  <SeedTooltip :content="tooltip" placement="top">
    <button
      type="button"
      class="senro-category-manage"
      :aria-label="ariaLabel"
      :disabled="disabled"
      @click="handleClick"
    >
      <!-- 分层图标：表示多分类清单 -->
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2 2 7l10 5 10-5-10-5Z" />
        <path d="m2 12 10 5 10-5" />
        <path d="m2 17 10 5 10-5" />
      </svg>
    </button>
  </SeedTooltip>

  <CategoryDialog
    v-if="manageEnabled"
    v-model="visible"
    :categories="categories"
    :title="title"
    :hint="hint"
    :aria-label="dialogAriaLabel"
    :max-count="maxCount"
    :name-max-length="nameMaxLength"
    :show-key="showKey"
    :key-placeholder="keyPlaceholder"
    :key-tooltip="keyTooltip"
    :name-placeholder="namePlaceholder"
    :add-placeholder="addPlaceholder"
    :saving="saving"
    :z-index="zIndex"
    :width="width"
    @save="handleSave"
    @cancel="handleCancel"
  />
</template>

<style lang="scss" scoped src="./index.scss"></style>
