<!--
  业务说明：coding-ui · 通用抽屉（侧滑 / 底滑面板，全局抽屉统一基座）
  - 方向（placement）：
    · left  从左往右开（左缘滑入）
    · right 从右往左开（右缘滑入，默认）
    · top   从上往下开（顶缘滑入）
    · bottom 从下往上开（底缘滑入）
  - 结构：遮罩 + 面板（页头标题 / header 插槽 + 关闭小图标 + 默认插槽内容 + 可选 footer）
  - 交互：点遮罩关闭（maskClosable）、Esc 关闭、打开时锁定页面滚动（lockScroll）
  - 层级：zIndex 对齐全站弹层档位（前台 1000 / 后台 3100 / 叠层 3200）
  - 约定：Teleport 到 body + fixed；样式走站点 Token；不写死业务

  ========== 使用示例 ==========
  <SeedDrawer v-model="open" title="管理类型" placement="right" :z-index="3300">
    内容…
    <template #footer>
      <SeedButton @click="open = false">完成</SeedButton>
    </template>
  </SeedDrawer>
-->
<script lang="ts">
export type { DrawerPlacement, DrawerMask } from './types'
</script>

<script setup lang="ts">
import type { DrawerPlacement, DrawerMask } from './types'
import { computed, onUnmounted, useSlots, watch } from 'vue'

defineOptions({ name: 'SeedDrawer' })




const props = withDefaults(
  defineProps<{
    /** 标题（未提供 header 插槽时展示） */
    title?: string
    /** 滑入方向 */
    placement?: DrawerPlacement
    /** 面板尺寸：左右为宽度、上下为高度（CSS 值） */
    size?: string
    /** 是否展示右上角关闭按钮 */
    showClose?: boolean
    /** 点击遮罩是否关闭 */
    maskClosable?: boolean
    /** 遮罩风格 */
    mask?: DrawerMask
    /** 打开时是否锁定页面滚动 */
    lockScroll?: boolean
    /** 遮罩层级 */
    zIndex?: number
    /** 无障碍标签（缺省回退 title） */
    ariaLabel?: string
  }>(),
  {
    title: '',
    placement: 'right',
    size: '',
    showClose: true,
    maskClosable: true,
    mask: 'dim',
    lockScroll: true,
    zIndex: undefined,
    ariaLabel: undefined,
  },
)

const visible = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  close: []
}>()

const slots = useSlots()

const hasHeader = computed(() => Boolean(props.title || slots.header))
const hasFooter = computed(() => Boolean(slots.footer))

const overlayStyle = computed(() => (props.zIndex ? { zIndex: props.zIndex } : undefined))

/** 默认尺寸：左右 360px / 上下 40vh */
const resolvedSize = computed(() => {
  if (props.size) return props.size
  return props.placement === 'top' || props.placement === 'bottom' ? 'min(40vh, 420px)' : 'min(360px, 100%)'
})

const panelStyle = computed(() => {
  if (props.placement === 'left' || props.placement === 'right') {
    return { width: resolvedSize.value }
  }
  return { height: resolvedSize.value }
})

const resolvedAriaLabel = computed(() => props.ariaLabel || props.title || '抽屉')

const transitionName = computed(() => `senro-drawer-${props.placement}`)

function close() {
  visible.value = false
  emit('close')
}

function onMaskClick() {
  if (props.maskClosable) close()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && visible.value) close()
}

watch(
  visible,
  (open) => {
    if (typeof document === 'undefined') return
    if (props.lockScroll) {
      document.body.style.overflow = open ? 'hidden' : ''
    }
    if (open) {
      window.addEventListener('keydown', onKeydown)
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (typeof document !== 'undefined' && props.lockScroll) {
    document.body.style.overflow = ''
  }
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="senro-drawer-fade">
      <div
        v-if="visible"
        class="senro-drawer-overlay"
        :class="[
          `senro-drawer-overlay--${placement}`,
          mask === 'blur' && 'senro-drawer-overlay--blur',
        ]"
        role="dialog"
        aria-modal="true"
        :aria-label="resolvedAriaLabel"
        :style="overlayStyle"
        @click.self="onMaskClick"
      >
        <Transition :name="transitionName" appear>
          <aside
            v-if="visible"
            class="senro-drawer"
            :class="`senro-drawer--${placement}`"
            :style="panelStyle"
            @click.stop
          >
            <header v-if="hasHeader" class="senro-drawer__head">
              <div class="senro-drawer__head-main">
                <slot name="header">
                  <h3 v-if="title" class="senro-drawer__title">{{ title }}</h3>
                </slot>
              </div>
              <SeedCloseIcon
                v-if="showClose"
                class="senro-drawer__close"
                size="small"
                label="关闭抽屉"
                :tooltip="false"
                @click="close"
              />
            </header>
            <div class="senro-drawer__body">
              <slot />
            </div>
            <footer v-if="hasFooter" class="senro-drawer__foot">
              <slot name="footer" />
            </footer>
            <SeedCloseIcon
              v-if="!hasHeader && showClose"
              class="senro-drawer__close senro-drawer__close--floating"
              size="small"
              label="关闭抽屉"
              :tooltip="false"
              @click="close"
            />
          </aside>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
