<!--
  业务说明：coding-ui · 【Breadcrumb 面包屑】
  - 类型：基础 · 带图标 · 带下拉菜单 · 自定义分隔符（/ 或 > 等）
  - items：层级列表；末项为当前页（不可点，主色文案）；前序可链接 / 下拉
  - icon：item.icon 为 Vue 组件，或 #icon 作用域插槽；
    仅图标（无 label）项用 SeedButton 圆形按钮（category=circle · size=small · secondary）
  - dropdown：项右侧小三角展开菜单；@dropdown-select 回传
  - separator：分隔符字符，默认 '/'
  - divided：前置竖线（页头 Logo 后场景）
  - 兼容：仍支持 module / current 简写（内部转 items）

  ========== 使用示例 ==========
  <SeedBreadcrumb :items="[
    { label: '首页', href: '/' },
    { label: '其他层级标题', href: '/other' },
    { label: '当前页标题' },
  ]" />
  <SeedBreadcrumb separator=">" :items="items" />
  <SeedBreadcrumb :items="itemsWithIcon" />
  <SeedBreadcrumb :items="itemsWithDropdown" @dropdown-select="onPick" />
-->
<script lang="ts">
export type { BreadcrumbDropdownOption, BreadcrumbItem } from './types'
</script>

<script setup lang="ts">
import type { BreadcrumbDropdownOption, BreadcrumbItem } from './types'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  useSlots,
  type CSSProperties,
} from 'vue'

defineOptions({ name: 'SeedBreadcrumb' })







const props = withDefaults(
  defineProps<{
    /** 层级列表（优先） */
    items?: BreadcrumbItem[]
    /** 分隔符，默认 '/'；可设 '>' 等 */
    separator?: string
    /** 前置竖线（页头品牌名后） */
    divided?: boolean
    /** 兼容简写：模块名 */
    module?: string
    /** 兼容简写：当前页 */
    current?: string
  }>(),
  {
    items: () => [],
    separator: '/',
    divided: false,
    module: undefined,
    current: undefined,
  },
)

const emit = defineEmits<{
  /** 点击可导航项（非末项、非下拉） */
  click: [item: BreadcrumbItem, index: number]
  /** 下拉项选中 */
  'dropdown-select': [option: BreadcrumbDropdownOption, item: BreadcrumbItem, index: number]
}>()

const slots = useSlots()

/** 归一化列表：items 优先；否则 module/current 简写 */
const resolvedItems = computed<BreadcrumbItem[]>(() => {
  if (props.items.length) return props.items
  const list: BreadcrumbItem[] = []
  if (props.module) list.push({ label: props.module })
  if (props.current) list.push({ label: props.current })
  return list
})

function itemKey(item: BreadcrumbItem, index: number): string {
  return item.key ?? `bc-${index}`
}

function isLast(index: number): boolean {
  return index === resolvedItems.value.length - 1
}

function canNavigate(item: BreadcrumbItem, index: number): boolean {
  if (isLast(index) || item.disabled) return false
  return Boolean(item.href) || !item.dropdown?.length
}

/** 仅图标（无文案）：走圆形按钮 */
function isIconOnly(item: BreadcrumbItem): boolean {
  return !item.label && Boolean(item.icon || slots.icon)
}

function onItemClick(item: BreadcrumbItem, index: number, event: MouseEvent) {
  if (isLast(index) || item.disabled) {
    event.preventDefault()
    return
  }
  if (item.dropdown?.length) return
  emit('click', item, index)
}

/** 圆形按钮点击：派发 click；有 href 时同步跳转 */
function onIconButtonClick(item: BreadcrumbItem, index: number, event: MouseEvent) {
  if (isLast(index) || item.disabled) {
    event.preventDefault()
    return
  }
  emit('click', item, index)
  if (item.href && typeof window !== 'undefined') {
    window.location.assign(item.href)
  }
}

/* ===== 下拉浮层 ===== */

const openKey = ref<string | null>(null)
const triggerRefs = new Map<string, HTMLElement>()
const menuRef = ref<HTMLElement | null>(null)
const menuStyle = ref<CSSProperties>({})

function setTriggerRef(key: string, el: unknown) {
  if (el instanceof HTMLElement) triggerRefs.set(key, el)
  else triggerRefs.delete(key)
}

function placeMenu(key: string) {
  const trigger = triggerRefs.get(key)
  if (!trigger) return
  const rect = trigger.getBoundingClientRect()
  const width = Math.max(rect.width, 120)
  let left = rect.left
  if (left + width > window.innerWidth - 8) left = window.innerWidth - 8 - width
  if (left < 8) left = 8
  menuStyle.value = {
    position: 'fixed',
    top: `${Math.round(rect.bottom + 4)}px`,
    left: `${Math.round(left)}px`,
    minWidth: `${Math.round(width)}px`,
    zIndex: 1700,
  }
}

function toggleDropdown(key: string, item: BreadcrumbItem, index: number) {
  if (item.disabled || isLast(index) || !item.dropdown?.length) return
  if (openKey.value === key) {
    openKey.value = null
    return
  }
  openKey.value = key
  void nextTick(() => placeMenu(key))
}

function closeDropdown() {
  openKey.value = null
}

function onDropdownPick(
  option: BreadcrumbDropdownOption,
  item: BreadcrumbItem,
  index: number,
) {
  if (option.disabled) return
  emit('dropdown-select', option, item, index)
  closeDropdown()
}

function onDocPointerDown(event: PointerEvent) {
  if (!openKey.value) return
  const target = event.target as Node | null
  const trigger = triggerRefs.get(openKey.value)
  if (trigger?.contains(target)) return
  if (menuRef.value?.contains(target)) return
  closeDropdown()
}

function onDocKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeDropdown()
}

function onWinResize() {
  if (openKey.value) placeMenu(openKey.value)
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', onDocPointerDown, true)
  document.addEventListener('keydown', onDocKeydown)
  window.addEventListener('resize', onWinResize)
}

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('keydown', onDocKeydown)
  window.removeEventListener('resize', onWinResize)
})

const openItem = computed(() => {
  if (!openKey.value) return null
  const index = resolvedItems.value.findIndex((item, i) => itemKey(item, i) === openKey.value)
  if (index < 0) return null
  return { item: resolvedItems.value[index], index }
})
</script>

<template>
  <nav
    class="senro-breadcrumb"
    :class="{ 'senro-breadcrumb--divided': divided }"
    aria-label="面包屑"
  >
    <ol class="senro-breadcrumb__list">
      <li
        v-for="(item, index) in resolvedItems"
        :key="itemKey(item, index)"
        class="senro-breadcrumb__li"
      >
        <span
          v-if="index > 0"
          class="senro-breadcrumb__separator"
          aria-hidden="true"
        >{{ separator }}</span>

        <!-- 仅图标：圆形按钮（对齐 SeedButton circle） -->
        <SeedButton
          v-if="isIconOnly(item) && !item.dropdown?.length"
          class="senro-breadcrumb__icon-btn"
          category="circle"
          size="small"
          type="secondary"
          :disabled="item.disabled || isLast(index)"
          :aria-label="item.label || item.key || '首页'"
          :aria-current="isLast(index) ? 'page' : undefined"
          @click="onIconButtonClick(item, index, $event)"
        >
          <template #icon>
            <slot name="icon" :item="item" :index="index">
              <component :is="item.icon" v-if="item.icon" />
            </slot>
          </template>
        </SeedButton>

        <!-- 末项：当前页 -->
        <span
          v-else-if="isLast(index)"
          class="senro-breadcrumb__item senro-breadcrumb__item--current"
          aria-current="page"
        >
          <span v-if="item.icon || $slots.icon" class="senro-breadcrumb__icon" aria-hidden="true">
            <slot name="icon" :item="item" :index="index">
              <component :is="item.icon" v-if="item.icon" />
            </slot>
          </span>
          <span v-if="item.label" class="senro-breadcrumb__label">{{ item.label }}</span>
        </span>

        <!-- 带下拉 -->
        <span
          v-else-if="item.dropdown?.length"
          :ref="(el) => setTriggerRef(itemKey(item, index), el)"
          class="senro-breadcrumb__item senro-breadcrumb__item--dropdown"
          :class="{ 'senro-breadcrumb__item--open': openKey === itemKey(item, index) }"
        >
          <a
            v-if="item.href"
            class="senro-breadcrumb__link"
            :href="item.href"
            :aria-disabled="item.disabled || undefined"
            @click="onItemClick(item, index, $event)"
          >
            <span v-if="item.icon || $slots.icon" class="senro-breadcrumb__icon" aria-hidden="true">
              <slot name="icon" :item="item" :index="index">
                <component :is="item.icon" v-if="item.icon" />
              </slot>
            </span>
            <span v-if="item.label" class="senro-breadcrumb__label">{{ item.label }}</span>
          </a>
          <span
            v-else
            class="senro-breadcrumb__link"
            :class="{ 'senro-breadcrumb__link--disabled': item.disabled }"
          >
            <span v-if="item.icon || $slots.icon" class="senro-breadcrumb__icon" aria-hidden="true">
              <slot name="icon" :item="item" :index="index">
                <component :is="item.icon" v-if="item.icon" />
              </slot>
            </span>
            <span v-if="item.label" class="senro-breadcrumb__label">{{ item.label }}</span>
          </span>
          <button
            type="button"
            class="senro-breadcrumb__caret"
            :disabled="item.disabled"
            :aria-expanded="openKey === itemKey(item, index)"
            aria-label="展开下级"
            @click.stop="toggleDropdown(itemKey(item, index), item, index)"
          >
            <svg viewBox="0 0 12 12" width="10" height="10" fill="none" aria-hidden="true">
              <path
                d="m3 4.5 3 3 3-3"
                stroke="currentColor"
                stroke-width="1.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </span>

        <!-- 普通可导航 / 纯文案 -->
        <a
          v-else-if="item.href && canNavigate(item, index)"
          class="senro-breadcrumb__item senro-breadcrumb__link"
          :href="item.href"
          @click="onItemClick(item, index, $event)"
        >
          <span v-if="item.icon || $slots.icon" class="senro-breadcrumb__icon" aria-hidden="true">
            <slot name="icon" :item="item" :index="index">
              <component :is="item.icon" v-if="item.icon" />
            </slot>
          </span>
          <span v-if="item.label" class="senro-breadcrumb__label">{{ item.label }}</span>
        </a>
        <button
          v-else-if="canNavigate(item, index)"
          type="button"
          class="senro-breadcrumb__item senro-breadcrumb__link"
          :disabled="item.disabled"
          @click="emit('click', item, index)"
        >
          <span v-if="item.icon || $slots.icon" class="senro-breadcrumb__icon" aria-hidden="true">
            <slot name="icon" :item="item" :index="index">
              <component :is="item.icon" v-if="item.icon" />
            </slot>
          </span>
          <span v-if="item.label" class="senro-breadcrumb__label">{{ item.label }}</span>
        </button>
        <span
          v-else
          class="senro-breadcrumb__item senro-breadcrumb__link senro-breadcrumb__link--plain"
        >
          <span v-if="item.icon || $slots.icon" class="senro-breadcrumb__icon" aria-hidden="true">
            <slot name="icon" :item="item" :index="index">
              <component :is="item.icon" v-if="item.icon" />
            </slot>
          </span>
          <span v-if="item.label" class="senro-breadcrumb__label">{{ item.label }}</span>
        </span>
      </li>
    </ol>

    <slot />

    <Teleport to="body">
      <ul
        v-if="openKey && openItem"
        ref="menuRef"
        class="senro-breadcrumb__menu"
        :style="menuStyle"
        role="menu"
      >
        <li
          v-for="opt in openItem.item.dropdown"
          :key="opt.key"
          role="none"
        >
          <a
            v-if="opt.href && !opt.disabled"
            class="senro-breadcrumb__menu-item"
            role="menuitem"
            :href="opt.href"
            @click.prevent="onDropdownPick(opt, openItem.item, openItem.index)"
          >
            {{ opt.label }}
          </a>
          <button
            v-else
            type="button"
            class="senro-breadcrumb__menu-item"
            role="menuitem"
            :disabled="opt.disabled"
            @click="onDropdownPick(opt, openItem.item, openItem.index)"
          >
            {{ opt.label }}
          </button>
        </li>
      </ul>
    </Teleport>
  </nav>
</template>

<style lang="scss" scoped src="./index-1.scss"></style>
<style lang="scss" src="./index-2.scss"></style>
