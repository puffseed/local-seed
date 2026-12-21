<!--
  业务说明：coding-ui · 【Tree 树形控件】
  - 能力：基础展开 · 可选择（复选）· defaultExpandedKeys / defaultCheckedKeys
  - 手风琴：accordion 同级仅可展开一个；展开时收起同级其它节点（各级独立）
  - 禁用：disabled 整树禁用；node.disabled 单节点禁用（不可点 / 不可勾 / 不可展）
  - 图标：node.icon 传阿里 iconfont 类名；#icon 作用域插槽传内联 SVG / 业务图标（插槽优先；缺省内置文件夹 / 文件）
  - 标签：node.tag 可选，仅一级节点有值时展示；可用 #tag 作用域插槽自定义；默认不添加
  - 交互：文件夹开合（grid 动画）· 选中高亮（点击叶子才高亮）· 左侧引导线
  - 嵌入：plain 去卡片壳（侧栏）；showIcon=false 隐藏节点图标
  - 约定：data 为树；可用 v-model:expanded / v-model:checked 受控；递归见 TreeBranch.vue

  ========== 使用示例 ==========
  <SeedTree :data="nodes" show-checkbox :default-expanded-keys="['src']" @node-click="onClick" />
  <SeedTree :data="nodes" accordion />
  <SeedTree :data="nodes" disabled />
-->
<script lang="ts">
export type { TreeNode } from './types'
</script>

<script setup lang="ts">
import type { TreeNode } from './types'
import { computed, ref, useSlots, watch } from 'vue'
import TreeBranch from './TreeBranch.vue'

defineOptions({ name: 'SeedTree' })


const props = withDefaults(
  defineProps<{
    /** 树数据 */
    data?: TreeNode[]
    /** 显示复选框 */
    showCheckbox?: boolean
    /** 是否显示节点图标（缺省 true） */
    showIcon?: boolean
    /** 嵌入态：去边框 / 阴影 / 内边距，适合侧栏导航 */
    plain?: boolean
    /** 整树禁用（所有节点不可交互） */
    disabled?: boolean
    /** 手风琴：同级仅可展开一个 */
    accordion?: boolean
    /** 默认展开 */
    defaultExpandedKeys?: (string | number)[]
    /** 默认勾选 */
    defaultCheckedKeys?: (string | number)[]
    /** 当前高亮节点 */
    currentKey?: string | number | null
  }>(),
  {
    data: () => [],
    showCheckbox: false,
    showIcon: true,
    plain: false,
    disabled: false,
    accordion: false,
    defaultExpandedKeys: () => [],
    defaultCheckedKeys: () => [],
    currentKey: null,
  },
)

const expandedKeys = defineModel<(string | number)[]>('expanded')
const checkedKeys = defineModel<(string | number)[]>('checked')

const emit = defineEmits<{
  'node-click': [node: TreeNode]
  'check-change': [keys: (string | number)[], node: TreeNode, checked: boolean]
  'expand-change': [keys: (string | number)[], node: TreeNode, expanded: boolean]
}>()

const innerExpanded = ref<(string | number)[]>([...props.defaultExpandedKeys])
const innerChecked = ref<(string | number)[]>([...props.defaultCheckedKeys])
const activeKey = ref<string | number | null>(props.currentKey)

watch(
  () => props.currentKey,
  (v) => {
    activeKey.value = v
  },
)

const expanded = computed({
  get: (): (string | number)[] =>
    expandedKeys.value != null ? expandedKeys.value : innerExpanded.value,
  set: (v: (string | number)[]) => {
    if (expandedKeys.value != null) expandedKeys.value = v
    else innerExpanded.value = v
  },
})

const checked = computed({
  get: (): (string | number)[] =>
    checkedKeys.value != null ? checkedKeys.value : innerChecked.value,
  set: (v: (string | number)[]) => {
    if (checkedKeys.value != null) checkedKeys.value = v
    else innerChecked.value = v
  },
})

function hasChildren(node: TreeNode) {
  return !!(node.children && node.children.length) && !node.isLeaf
}

function isNodeDisabled(node: TreeNode) {
  return props.disabled || !!node.disabled
}

/** 找到目标节点同级中其它可展开节点的 key（未找到返回 null） */
function findSiblingExpandableKeys(
  nodes: TreeNode[],
  targetKey: string | number,
): (string | number)[] | null {
  for (const node of nodes) {
    if (node.key === targetKey) {
      return nodes.filter((n) => n.key !== targetKey && hasChildren(n)).map((n) => n.key)
    }
    if (node.children?.length) {
      const found = findSiblingExpandableKeys(node.children, targetKey)
      if (found) return found
    }
  }
  return null
}

function toggleExpand(node: TreeNode) {
  if (!hasChildren(node) || isNodeDisabled(node)) return
  const set = new Set(expanded.value)
  const open = !set.has(node.key)
  if (open) {
    if (props.accordion) {
      const siblings = findSiblingExpandableKeys(props.data, node.key)
      siblings?.forEach((key) => set.delete(key))
    }
    set.add(node.key)
  } else {
    set.delete(node.key)
  }
  expanded.value = [...set]
  emit('expand-change', expanded.value, node, open)
}

function walkKeys(node: TreeNode, set: Set<string | number>, add: boolean) {
  if (isNodeDisabled(node)) return
  if (add) set.add(node.key)
  else set.delete(node.key)
  node.children?.forEach((c) => walkKeys(c, set, add))
}

function toggleCheck(node: TreeNode) {
  if (isNodeDisabled(node)) return
  const set = new Set(checked.value)
  const on = !set.has(node.key)
  walkKeys(node, set, on)
  checked.value = [...set]
  emit('check-change', checked.value, node, on)
}

function onNodeClick(node: TreeNode) {
  if (isNodeDisabled(node)) return
  if (hasChildren(node)) {
    toggleExpand(node)
  } else {
    activeKey.value = node.key
  }
  emit('node-click', node)
}

defineExpose({ expanded, checked, activeKey })

const slots = useSlots()
</script>

<template>
  <div
    class="senro-tree"
    :class="{ 'senro-tree--plain': plain, 'senro-tree--disabled': disabled }"
    role="tree"
    :aria-disabled="disabled || undefined"
  >
    <TreeBranch
      :nodes="data"
      :show-checkbox="showCheckbox"
      :show-icon="showIcon"
      :tree-disabled="disabled"
      :expanded="expanded"
      :checked="checked"
      :active-key="activeKey"
      @toggle-expand="toggleExpand"
      @toggle-check="toggleCheck"
      @node-click="onNodeClick"
    >
      <!-- 仅业务提供插槽时才下传，避免空插槽吞掉内置默认图标 -->
      <template v-if="slots.icon" #icon="slotProps">
        <slot name="icon" v-bind="slotProps" />
      </template>
      <template v-if="slots.tag" #tag="slotProps">
        <slot name="tag" v-bind="slotProps" />
      </template>
    </TreeBranch>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
