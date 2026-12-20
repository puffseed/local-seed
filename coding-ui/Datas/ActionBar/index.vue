<!--
  业务说明：coding-ui · 全局【底部操作栏】组件（ActionBar）
  - 用途：列表批量操作等场景的吸底操作条
  - 能力：Teleport 挂 body + fixed 贴底；左侧 Checkbox 全选（支持半选）+ 标题区；
    右侧可插自定义操作（#actions）→ 有内容时显示分隔竖线 → 取消 / 确认
  - 标题区：默认文案「批量操作」；可用 title prop 或 #title 插槽自定义（插槽优先）
  - 约定：显隐由调用方 v-if 控制；业务确认逻辑由 @confirm 接管；无 #actions 时不显示竖线

  ========== 使用示例 ==========
  <SeedActionBar v-if="batch" v-model:select-all="all" @cancel="exit" @confirm="remove" />
  <SeedActionBar v-if="batch" title="批量操作（已选 3 项）" @confirm="remove">
    <template #actions>
      <SeedButton size="small" type="secondary" @click="exportSelected">导出</SeedButton>
    </template>
  </SeedActionBar>
  <SeedActionBar v-if="batch" @confirm="remove">
    <template #title>已选 {{ count }} 项 · 可迁移</template>
  </SeedActionBar>
-->
<script setup lang="ts">
import { computed, useSlots } from 'vue'

defineOptions({ name: 'SeedActionBar' })


const props = withDefaults(
  defineProps<{
    /** 功能标题（默认「批量操作」；有 #title 插槽时作回退文案） */
    title?: string
    /** 全选勾选态 */
    selectAll?: boolean
    /** 全选半选态（部分选中） */
    selectAllIndeterminate?: boolean
    /** 全选文案 */
    selectAllLabel?: string
    /** 取消按钮文案 */
    cancelText?: string
    /** 确认按钮文案 */
    confirmText?: string
    /** 确认按钮类型（默认 danger） */
    confirmType?: 'primary' | 'danger'
    /** 确认加载中 */
    confirmLoading?: boolean
    /** 确认禁用 */
    confirmDisabled?: boolean
  }>(),
  {
    title: '批量操作',
    selectAll: false,
    selectAllIndeterminate: false,
    selectAllLabel: '全选',
    cancelText: '取消',
    confirmText: '确认删除',
    confirmType: 'danger',
    confirmLoading: false,
    confirmDisabled: false,
  },
)

const emit = defineEmits<{
  /** 全选切换 */
  'update:selectAll': [value: boolean]
  /** 取消 */
  cancel: []
  /** 确认 */
  confirm: []
}>()

const slots = useSlots()
/** 自定义操作区有内容时才展示竖线分隔 */
const hasActions = computed(() => Boolean(slots.actions?.().length))
/** 标题区：prop 或 #title 插槽任一即可展示 */
const hasTitle = computed(() => Boolean(slots.title || props.title))
const toolbarLabel = computed(() => props.title || '批量操作')

function handleSelectAll(value: boolean | string[]) {
  emit('update:selectAll', value === true)
}
</script>

<template>
  <Teleport to="body">
    <div class="senro-action-bar" role="toolbar" :aria-label="toolbarLabel">
      <!-- 左侧：全选 + 标题区（#title 可自定义）+ 附加 #left -->
      <div class="senro-action-bar__left">
        <SeedCheckbox
          :model-value="selectAll"
          :indeterminate="selectAllIndeterminate"
          :label="selectAllLabel"
          name="senro-action-bar-select-all"
          @update:model-value="handleSelectAll"
        />
        <span v-if="hasTitle" class="senro-action-bar__title">
          <slot name="title">{{ title }}</slot>
        </span>
        <slot name="left" />
      </div>
      <!-- 右侧：#actions 自定义功能 + 竖线 + 取消 / 确认 -->
      <div class="senro-action-bar__right">
        <div v-if="hasActions" class="senro-action-bar__actions">
          <slot name="actions" />
        </div>
        <span
          v-if="hasActions"
          class="senro-action-bar__divider"
          aria-hidden="true"
        />
        <SeedButton type="secondary" variant="pearl" size="small" @click="emit('cancel')">{{ cancelText }}</SeedButton>
        <SeedButton
          :type="confirmType"
          size="small"
          variant="pearl"
          :loading="confirmLoading"
          :disabled="confirmDisabled"
          @click="emit('confirm')"
        >
          {{ confirmText }}
        </SeedButton>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
