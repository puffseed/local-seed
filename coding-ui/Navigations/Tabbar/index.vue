<!--
  业务说明：coding-ui · 全局【底部标签栏】组件（Tabbar）
  - 风格：苹果玻璃风格悬浮胶囊（毛玻璃底 + 顶部高光 + 选中态玻璃药丸）
  - 结构：上图标、下文字；默认仅图标，传 item.label 即可显示文案
  - 突出项 featured：中间凸起玻璃质感圆形主操作（可同样配 label）
  - 受控：选中经 change 交业务；桌面端（≥1025px）默认隐藏
  - 图标：item.icon 或 #icon 作用域插槽

  ========== 使用示例 ==========
  默认仅图标：
  <SeedTabbar :items="[{ key: 'home' }, { key: 'me' }]" :active-key="activeKey" @change="onChange" />
  可选上图标下文字（传 label）：
  <SeedTabbar :items="[
    { key: 'home', label: '首页' },
    { key: 'scan', label: '扫码', featured: true },
    { key: 'me', label: '我的' },
  ]" />
-->
<script lang="ts">
export type { TabbarItem } from './types'
</script>

<script setup lang="ts">
import type { TabbarItem } from './types'

defineOptions({ name: 'SeedTabbar' })


const props = withDefaults(
  defineProps<{
    /** 标签项列表 */
    items: TabbarItem[]
    /** 当前选中项 key（为空则无选中高亮） */
    activeKey?: string
    /** 浮层 z-index（默认 95：高于封面幕布 90，低于页头 100 与弹窗 1000） */
    zIndex?: number
  }>(),
  {
    activeKey: '',
    zIndex: 95,
  },
)

const emit = defineEmits<{
  /** 点击标签项（含当前选中项，业务据此决定跳转或回顶） */
  change: [item: TabbarItem]
}>()

function handleSelect(item: TabbarItem) {
  emit('change', item)
}

/** 选中态匹配 */
function isActive(item: TabbarItem) {
  return item.key === props.activeKey
}

/** 是否展示文案（去空白后非空才渲染） */
function itemLabel(item: TabbarItem) {
  const text = String(item.label ?? '').trim()
  return text || ''
}
</script>

<template>
  <nav
    class="senro-tabbar"
    :class="{ 'senro-tabbar--has-featured': items.some((i) => i.featured) }"
    :style="{ zIndex }"
    aria-label="底部导航"
  >
    <button
      v-for="item in items"
      :key="item.key"
      type="button"
      class="senro-tabbar__item"
      :class="{
        'senro-tabbar__item--active': isActive(item) && !item.featured,
        'senro-tabbar__item--featured': item.featured,
        'senro-tabbar__item--has-label': Boolean(itemLabel(item)),
      }"
      :aria-current="isActive(item) ? 'page' : undefined"
      :aria-label="itemLabel(item) || item.key"
      @click="handleSelect(item)"
    >
      <span class="senro-tabbar__icon" aria-hidden="true">
        <slot name="icon" :item="item">
          <i v-if="item.icon" class="iconfont" :class="item.icon" />
        </slot>
      </span>
      <span v-if="itemLabel(item)" class="senro-tabbar__label">{{ itemLabel(item) }}</span>
    </button>
  </nav>
</template>

<style lang="scss" scoped src="./index.scss"></style>
