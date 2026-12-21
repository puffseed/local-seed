<!--
  业务说明：Tree 递归分支（库内私有，随 Tree 使用；亦可单独递归渲染）
  - 图标：优先 #icon 作用域插槽；其次 node.icon（阿里 iconfont 类名）；否则内置文件夹 / 文件 SVG
  - 标签：仅一级节点（depth=0）；优先 #tag 作用域插槽；其次 node.tag 文案
  - 禁用：treeDisabled 整树禁用，或 node.disabled 单节点禁用
-->
<script setup lang="ts">
import { useSlots } from 'vue'
import Checkbox from '../../Forms/Checkbox/index.vue'
import type { TreeNode } from './types'

defineOptions({ name: 'TreeBranch' })


const props = withDefaults(
  defineProps<{
    nodes: TreeNode[]
    showCheckbox?: boolean
    /** 是否渲染节点图标 */
    showIcon?: boolean
    /** 整树禁用（由 Tree.disabled 下传） */
    treeDisabled?: boolean
    expanded: (string | number)[]
    checked: (string | number)[]
    activeKey?: string | number | null
    /** 当前层级：0 为一级（仅一级可展示 tag） */
    depth?: number
  }>(),
  {
    showIcon: true,
    treeDisabled: false,
    depth: 0,
  },
)

const emit = defineEmits<{
  'toggle-expand': [node: TreeNode]
  'toggle-check': [node: TreeNode]
  'node-click': [node: TreeNode]
}>()

const slots = useSlots()

defineSlots<{
  icon?(props: { node: TreeNode; open: boolean; isLeaf: boolean }): unknown
  tag?(props: { node: TreeNode }): unknown
}>()

function hasChildren(node: TreeNode) {
  return !!(node.children && node.children.length) && !node.isLeaf
}

function isOpen(node: TreeNode, expanded: (string | number)[]) {
  return expanded.includes(node.key)
}

function isDisabled(node: TreeNode) {
  return props.treeDisabled || !!node.disabled
}
</script>

<template>
  <ul class="senro-tree__list">
    <li
      v-for="node in nodes"
      :key="node.key"
      class="senro-tree__item"
      role="treeitem"
      :aria-expanded="hasChildren(node) ? isOpen(node, expanded) : undefined"
      :aria-disabled="isDisabled(node) || undefined"
    >
      <div
        class="senro-tree__label"
        :class="{
          'is-selected': activeKey === node.key,
          'is-disabled': isDisabled(node),
          'is-open': isOpen(node, expanded),
          'is-leaf': !hasChildren(node),
        }"
        @click="emit('node-click', node)"
      >
        <!-- 复选：走库内 Checkbox（全局 reset 会抹掉原生 checkbox 外观） -->
        <span v-if="showCheckbox" class="senro-tree__check" @click.stop>
          <SeedCheckbox
            :model-value="checked.includes(node.key)"
            :disabled="isDisabled(node)"
            :aria-label="`勾选 ${node.label}`"
            @update:model-value="emit('toggle-check', node)"
          />
        </span>

        <!-- 图标：#icon 优先 → node.icon（iconfont）→ 内置文件夹 / 文件 -->
        <span v-if="showIcon" class="senro-tree__icon-slot" aria-hidden="true">
          <slot
            name="icon"
            :node="node"
            :open="isOpen(node, expanded)"
            :is-leaf="!hasChildren(node)"
          >
            <i v-if="node.icon" class="iconfont senro-tree__icon" :class="node.icon" />
            <svg
              v-else-if="hasChildren(node) && isOpen(node, expanded)"
              class="senro-tree__icon senro-tree__icon--folder"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 2H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"
              />
              <path d="M2 10h20" />
            </svg>
            <svg
              v-else-if="hasChildren(node)"
              class="senro-tree__icon senro-tree__icon--folder"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 2H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"
              />
            </svg>
            <svg
              v-else
              class="senro-tree__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </slot>
        </span>

        <span class="senro-tree__text">{{ node.label }}</span>

        <!-- 标签名称（可选）：仅一级 + node.tag 有值时展示；#tag 可自定义渲染 -->
        <span v-if="depth === 0 && node.tag" class="senro-tree__tag">
          <slot name="tag" :node="node">{{ node.tag }}</slot>
        </span>
      </div>
      <div
        v-if="hasChildren(node)"
        class="senro-tree__children-wrap"
        :class="{ 'is-open': isOpen(node, expanded) }"
      >
        <div class="senro-tree__children-inner">
          <TreeBranch
            class="senro-tree__children"
            :nodes="node.children || []"
            :show-checkbox="showCheckbox"
            :show-icon="showIcon"
            :tree-disabled="treeDisabled"
            :expanded="expanded"
            :checked="checked"
            :active-key="activeKey"
            :depth="depth + 1"
            @toggle-expand="emit('toggle-expand', $event)"
            @toggle-check="emit('toggle-check', $event)"
            @node-click="emit('node-click', $event)"
          >
            <template v-if="slots.icon" #icon="iconProps">
              <slot name="icon" v-bind="iconProps" />
            </template>
            <template v-if="slots.tag" #tag="tagProps">
              <slot name="tag" v-bind="tagProps" />
            </template>
          </TreeBranch>
        </div>
      </div>
    </li>
  </ul>
</template>
