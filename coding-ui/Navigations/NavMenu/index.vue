<!--
  业务说明：coding-ui · 全局【导航菜单】组件（Navigations）
  - 类型：top 顶部导航（胶囊横排 / underline 上下结构）· side 侧边导航（分组手风琴，可搭配 SidebarMenu）
  - 顶部样式：topShape = pill 胶囊（默认）| underline 文字上 + 短横线下（居中，激活 / 悬停显横线）
  - 侧边能力：分组手风琴 · 收起态图标栏 + Tooltip / 首字徽标悬浮 · 激活 / 禁用
  - 顶部能力：拍平 groups / items 为横排；激活浅蓝底（pill）或主色 + 短横线（underline）
  - 图标：#icon 作用域插槽；侧边仅收起态展示

  ========== 使用示例 ==========
  <SeedNavMenu variant="top" :items="topItems" :active="active" @select="onSelect" />
  <SeedNavMenu variant="top" top-shape="underline" :items="topItems" :active="active" @select="onSelect" />
  <SeedNavMenu variant="side" :groups="groups" :active="active" :collapsed="rail" @select="onSelect">
    <template #icon="{ item }"><i class="iconfont" :class="item.icon" /></template>
  </SeedNavMenu>
-->
<script lang="ts">
export type { NavMenuItem, NavMenuGroup, NavMenuVariant } from './types'
</script>

<script setup lang="ts">
import type { NavMenuItem, NavMenuGroup, NavMenuVariant, NavMenuTopShape } from './types'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedNavMenu' })


const props = withDefaults(
  defineProps<{
    /** 形态：顶部 / 侧边 */
    variant?: NavMenuVariant
    /** 顶部导航样式：pill 胶囊横排（默认）/ underline 上下结构（文字上 + 短横线下居中） */
    topShape?: NavMenuTopShape
    /** 分组菜单数据（侧边；顶部未传 items 时拍平） */
    groups?: NavMenuGroup[]
    /** 顶部导航扁平项（优先于 groups 拍平） */
    items?: NavMenuItem[]
    /** 当前激活菜单项 key */
    active?: string
    /** 收起态（仅侧边）：隐藏分组标题与文字，仅 1:1 图标 + Tooltip */
    collapsed?: boolean
    /** 初始分组是否全部收起（false = 首个分组默认展开） */
    defaultCollapsed?: boolean
    /** 点击分组标题文字是否同样触发开合（false = 仅右侧小图标触发） */
    toggleOnHeaderClick?: boolean
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    variant: 'side',
    topShape: 'pill',
    groups: () => [],
    items: () => [],
    active: '',
    collapsed: false,
    defaultCollapsed: false,
    toggleOnHeaderClick: false,
    ariaLabel: '导航菜单',
  },
)

const emit = defineEmits<{
  /** 菜单项点击（disabled 项不派发） */
  select: [item: NavMenuItem]
}>()

/** 当前展开分组 key（null = 全部收起；手风琴：任何时刻至多展开一个分组面板） */
const openGroup = ref<string | null>(null)

// 业务逻辑：激活菜单变化（含直达 URL 进入）或分组数据后到时自动展开其所在分组——
// 命中分组则定位展开；未命中（如后台概览等未分组菜单）则全部收起
watch(
  () => [props.active, props.groups] as const,
  ([active]) => {
    if (!active) return
    const hit = props.groups.find(
      (group) => group.label && group.items.some((item) => item.key === active),
    )
    openGroup.value = hit ? hit.key : null
  },
  { immediate: true },
)

// 分组数据变化时校正展开态（避免悬挂在已不存在的分组上）
watch(
  () => props.groups,
  (groups) => {
    if (openGroup.value && !groups.some((group) => group.key === openGroup.value)) {
      openGroup.value = groups.find((group) => group.label)?.key || null
    }
  },
)

// 初始展开态兜底：激活联动未命中（无 active / 未分组区）且非默认全收起时，
// 首个带标题分组展开——不得覆盖上方 watch 已定位的分组（刷新 / 直链进入场景）
if (
  props.groups.some((group) => group.label) &&
  openGroup.value === null &&
  !props.defaultCollapsed
) {
  openGroup.value = props.groups.find((group) => group.label)?.key ?? null
}

function isGroupOpen(group: NavMenuGroup): boolean {
  return !group.label || openGroup.value === group.key
}

function toggleGroup(group: NavMenuGroup) {
  if (!group.label) return
  openGroup.value = openGroup.value === group.key ? null : group.key
}

function isItemActive(item: NavMenuItem): boolean {
  return !!props.active && item.key === props.active
}

function handleSelect(item: NavMenuItem) {
  if (item.disabled) return
  emit('select', item)
}

/** 收起态下悬停气泡文案 */
function itemTip(item: NavMenuItem): string {
  return props.collapsed ? item.label : ''
}

/* ===== 收起态分组悬浮菜单列表（首字徽标悬停弹出） ===== */

/** 当前悬浮展示的分组（null = 关闭） */
const flyoutGroup = ref<NavMenuGroup | null>(null)
const flyoutStyle = ref<{ left: string; top: string }>({ left: '0px', top: '0px' })
let flyoutCloseTimer = 0

/** 打开悬浮列表：fixed 定位到徽标右侧（垂直贴徽标顶，视口内钳制） */
function openFlyout(group: NavMenuGroup, event: MouseEvent | FocusEvent) {
  window.clearTimeout(flyoutCloseTimer)
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  const top = Math.min(Math.max(rect.top, 8), Math.max(8, window.innerHeight - 8))
  flyoutStyle.value = { left: `${rect.right + 8}px`, top: `${top}px` }
  flyoutGroup.value = group
}

/** 关闭（延迟 140ms：预留徽标 → 悬浮框之间的鼠标移动间隙，悬浮框内 mouseenter 可取消） */
function scheduleFlyoutClose() {
  window.clearTimeout(flyoutCloseTimer)
  flyoutCloseTimer = window.setTimeout(() => {
    flyoutGroup.value = null
  }, 140)
}

function cancelFlyoutClose() {
  window.clearTimeout(flyoutCloseTimer)
}

function closeFlyout() {
  window.clearTimeout(flyoutCloseTimer)
  flyoutGroup.value = null
}

/** 悬浮列表菜单项点击：关闭悬浮框并派发 select */
function handleFlyoutSelect(item: NavMenuItem) {
  if (item.disabled) return
  closeFlyout()
  handleSelect(item)
}

onBeforeUnmount(() => window.clearTimeout(flyoutCloseTimer))

const resolvedAriaLabel = computed(() => props.ariaLabel || '导航菜单')

/** 顶部导航：优先 items；否则拍平 groups */
const topItems = computed<NavMenuItem[]>(() => {
  if (props.items.length) return props.items
  return props.groups.flatMap((g) => g.items)
})

const isTop = computed(() => props.variant === 'top')
</script>

<template>
  <!-- 顶部导航：胶囊横排（pill）/ 上下结构（underline：文字上 + 短横线下居中） -->
  <nav
    v-if="isTop"
    class="senro-nav-menu senro-nav-menu--top"
    :aria-label="resolvedAriaLabel"
  >
    <template v-if="topShape === 'underline'">
      <button
        v-for="item in topItems"
        :key="item.key"
        type="button"
        class="senro-nav-menu__underline"
        :class="{ 'is-active': isItemActive(item), 'is-disabled': item.disabled }"
        :aria-current="isItemActive(item) ? 'page' : undefined"
        :disabled="item.disabled || undefined"
        @click="handleSelect(item)"
      >
        {{ item.label }}
      </button>
    </template>
    <template v-else>
      <button
        v-for="item in topItems"
        :key="item.key"
        type="button"
        class="senro-nav-menu__pill"
        :class="{ 'is-active': isItemActive(item), 'is-disabled': item.disabled }"
        :aria-current="isItemActive(item) ? 'page' : undefined"
        :disabled="item.disabled || undefined"
        @click="handleSelect(item)"
      >
        {{ item.label }}
      </button>
    </template>
  </nav>

  <!-- 侧边导航：分组手风琴 -->
  <nav
    v-else
    class="senro-nav-menu senro-nav-menu--side"
    :class="{ 'senro-nav-menu--collapsed': collapsed }"
    :aria-label="resolvedAriaLabel"
  >
    <div v-for="group in groups" :key="group.key" class="senro-nav-menu__section">
      <!-- 分组标题（收起态整行隐藏；未分组区无标题） -->
      <p v-if="group.label && !collapsed" class="senro-nav-menu__group" role="presentation">
        <span class="senro-nav-menu__group-label">{{ group.label }}</span>
        <span class="senro-nav-menu__group-rule" aria-hidden="true" />
        <button
          type="button"
          class="senro-nav-menu__group-toggle"
          :aria-expanded="isGroupOpen(group)"
          :aria-label="`${isGroupOpen(group) ? '收起' : '展开'}「${group.label}」分组菜单`"
          @click="toggleGroup(group)"
        >
          <svg
            viewBox="0 0 24 24"
            :class="{ 'is-open': isGroupOpen(group) }"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </p>
      <!-- 收起态分组标记：名称前缀首字徽标，悬停 / 聚焦弹出本组菜单列表悬浮框 -->
      <span
        v-else-if="group.label && collapsed"
        class="senro-nav-menu__group-rail"
        role="presentation"
      >
        <button
          type="button"
          class="senro-nav-menu__group-rail-btn"
          :aria-label="group.label"
          :aria-expanded="flyoutGroup?.key === group.key"
          @mouseenter="openFlyout(group, $event)"
          @focus="openFlyout(group, $event)"
          @mouseleave="scheduleFlyoutClose"
          @blur="scheduleFlyoutClose"
          @keydown.esc="closeFlyout"
        >
          {{ group.label.slice(0, 1) }}
        </button>
      </span>

      <template v-if="isGroupOpen(group)">
        <SeedTooltip
          v-for="item in group.items"
          :key="item.key"
          :content="itemTip(item)"
          placement="right"
        >
          <button
            type="button"
            class="senro-nav-menu__item"
            :class="{ 'is-active': isItemActive(item), 'is-disabled': item.disabled }"
            :aria-current="isItemActive(item) ? 'page' : undefined"
            :aria-label="item.label"
            @click="handleSelect(item)"
          >
            <!-- 图标仅收起态展示（展开态只留文案，避免首字占位与标题叠字） -->
            <span v-if="collapsed" class="senro-nav-menu__item-icon" aria-hidden="true">
              <slot name="icon" :item="item" :active="isItemActive(item)" />
            </span>
            <span class="senro-nav-menu__item-label">{{ item.label }}</span>
          </button>
        </SeedTooltip>
      </template>
    </div>
  </nav>

  <!-- 收起态分组悬浮菜单列表（Teleport 到 body：宿主侧栏 overflow hidden 会裁剪内嵌浮层） -->
  <Teleport to="body">
    <div
      v-if="!isTop && flyoutGroup"
      class="senro-nav-menu__flyout"
      :style="flyoutStyle"
      role="menu"
      :aria-label="flyoutGroup.label"
      @mouseenter="cancelFlyoutClose"
      @mouseleave="scheduleFlyoutClose"
      @keydown.esc="closeFlyout"
    >
      <p class="senro-nav-menu__flyout-title">
        <span class="senro-nav-menu__flyout-title-label">{{ flyoutGroup.label }}</span>
        <!-- 发丝分隔线 + 圆点：对齐展开态分组标题视觉语言 -->
        <span class="senro-nav-menu__flyout-rule" aria-hidden="true" />
      </p>
      <button
        v-for="item in flyoutGroup.items"
        :key="item.key"
        type="button"
        class="senro-nav-menu__flyout-item"
        :class="{ 'is-active': isItemActive(item), 'is-disabled': item.disabled }"
        role="menuitem"
        :aria-label="item.label"
        @click="handleFlyoutSelect(item)"
      >
        <!-- 收起悬停浮层仅展示完整文案，不重复首字/图标 -->
        <span class="senro-nav-menu__flyout-item-label">{{ item.label }}</span>
      </button>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
