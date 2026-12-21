<!--
  业务说明：coding-ui · 通用弹窗（模态对话框，全局弹窗统一基座）
  - 结构：页头（左侧标题 / header 插槽 + 可选居中 center 插槽 + 右侧关闭小图标）+ 主要内容区（默认插槽，
    默认四边 padding 16px；超出弹窗最大高度时内部滚动，页头 / 页脚固定）+ 页脚（功能操作区）
  - 页脚：传入 footer 插槽时完全由业务接管；未传插槽且 showFooter 开启时渲染
    缺省【取消（次要）/ 确定（主要）】按钮——确定只派发 confirm 不自动关闭
    （表单类弹窗需校验 / 异步保存后自行关闭，失败保持弹窗打开）
  - 交互：默认仅右上角关闭 / 页脚取消可关；点遮罩关闭需显式 maskClosable；Esc 关闭、打开时锁定页面滚动（lockScroll）
  - 外观接入：遮罩 / 卡片 / 文字 / 边框全部走站点 Token（--overlay / --surface-raised / --title 等），
    浅 / 深色与五特色主题自动联动
  - 层级约定（zIndex prop，与全站弹层档位对齐）：
    · 前台普通弹窗缺省 1000；后台业务弹窗传 3100（后台遮罩基线）
    · 弹窗之上再叠弹窗传 3200；叠层之上的确认框（ConfirmBox 3300）由业务显式传
    · 弹窗内浮层（Tooltip 3200 / Select·ColorPicker 3600）档位不受本组件影响
  - 用法：
    <SeedDialog v-model="visible" title="标题" :z-index="3100">
      内容…
      <template #footer>自定义操作按钮</template>
    </SeedDialog>
    <SeedDialog v-model="visible" title="新增" :z-index="3100" show-footer @confirm="save" />
  - 定位：Teleport 到 body + fixed 遮罩居中（弹窗内浮层规范）
-->
<script lang="ts">
export type { DialogMask } from './types'
</script>

<script setup lang="ts">
import type { DialogMask } from './types'
import { computed, onUnmounted, useSlots, watch } from 'vue'

defineOptions({ name: 'SeedDialog' })




const props = withDefaults(
  defineProps<{
    /** 对话框标题（未提供 header 插槽时展示） */
    title?: string
    /** 对话框宽度（CSS 宽度值），默认 min(480px, 100%) */
    width?: string
    /** 最大高度（CSS 高度值），超出后主体内部滚动 */
    maxHeight?: string
    /** 是否展示右上角关闭按钮 */
    showClose?: boolean
    /** 禁用关闭：关闭图标 / Esc / 遮罩点击 / 缺省页脚取消全部拦截（上传 / 保存进行中防中断） */
    closeDisabled?: boolean
    /** 点击遮罩是否关闭（默认 false，避免误触空白遮罩关掉表单） */
    maskClosable?: boolean
    /** 遮罩风格：dim 半透明黑 / blur 毛玻璃 */
    mask?: DialogMask
    /** 是否启用毛玻璃卡片背景 */
    glass?: boolean
    /** 打开时是否锁定页面滚动 */
    lockScroll?: boolean
    /** 遮罩层级（缺省 1000 前台基线；后台业务弹窗传 3100，叠层弹窗传 3200） */
    zIndex?: number
    /** 未提供 footer 插槽时是否渲染缺省页脚（取消 / 确定） */
    showFooter?: boolean
    /** 缺省页脚取消按钮文案 */
    cancelLabel?: string
    /** 缺省页脚确定按钮文案 */
    confirmLabel?: string
    /** 无障碍标签（缺省回退 title） */
    ariaLabel?: string
  }>(),
  {
    title: '',
    width: '',
    maxHeight: '',
    showClose: true,
    closeDisabled: false,
    maskClosable: false,
    mask: 'dim',
    glass: false,
    lockScroll: true,
    zIndex: undefined,
    showFooter: false,
    cancelLabel: '取消',
    confirmLabel: '确定',
    ariaLabel: undefined,
  },
)

const visible = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  /** 关闭（关闭按钮 / 取消 / Esc；maskClosable 时含遮罩） */
  close: []
  /** 取消（缺省页脚取消按钮；组件已自行关闭） */
  cancel: []
  /** 确认（缺省页脚确定按钮；组件不自动关闭，保存成功后业务自行置空 v-model） */
  confirm: []
}>()

const slots = useSlots()

/** 是否渲染页头（title / header / center 插槽任一存在时） */
const hasHeader = computed(() => Boolean(props.title || slots.header || slots.center))

/** 是否渲染页脚（footer 插槽或 showFooter 缺省页脚） */
const hasFooter = computed(() => Boolean(slots.footer || props.showFooter))

const overlayStyle = computed(() => (props.zIndex ? { zIndex: props.zIndex } : undefined))

const modalStyle = computed(() => ({
  ...(props.width ? { width: props.width } : {}),
  ...(props.maxHeight ? { maxHeight: props.maxHeight } : {}),
}))

const resolvedAriaLabel = computed(() => props.ariaLabel || props.title || '对话框')

/** 统一关闭入口：closeDisabled 时拦截（上传 / 保存进行中防中断），关闭图标视觉置灰 */
function close() {
  if (props.closeDisabled) return
  visible.value = false
  emit('close')
}

function onMaskClick() {
  if (props.closeDisabled) return
  if (props.maskClosable) close()
}

/** 缺省页脚取消：先关闭再派发 cancel（与 ConfirmBox 时序一致） */
function onCancel() {
  close()
  if (!props.closeDisabled) emit('cancel')
}

/** 缺省页脚确定：只派发 confirm，是否关闭由业务决定（校验失败 / 保存中需保持打开） */
function onConfirm() {
  emit('confirm')
}

function onKeydown(event: KeyboardEvent) {
  if (props.closeDisabled) return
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
    <Transition name="senro-dialog-fade">
      <div
        v-if="visible"
        class="senro-dialog-overlay"
        :class="mask === 'blur' && 'senro-dialog-overlay--blur'"
        role="dialog"
        aria-modal="true"
        :aria-label="resolvedAriaLabel"
        :style="overlayStyle"
        @click.self="onMaskClick"
      >
        <div
          class="senro-dialog"
          :class="[
            glass && 'senro-dialog--glass',
            closeDisabled && 'senro-dialog--close-disabled',
          ]"
          :style="modalStyle"
        >
          <!-- 页头：左侧标题 + 可选居中插槽（分栏切换等）+ 右侧关闭小图标 -->
          <header v-if="hasHeader" class="senro-dialog__head">
            <div class="senro-dialog__head-main">
              <slot name="header">
                <h3 v-if="title" class="senro-dialog__title">{{ title }}</h3>
              </slot>
            </div>
            <div v-if="slots.center" class="senro-dialog__head-center">
              <slot name="center" />
            </div>
            <SeedCloseIcon
              v-if="showClose"
              class="senro-dialog__close"
              size="small"
              :label="closeDisabled ? '上传 / 保存进行中，暂不可关闭' : '关闭对话框'"
              :tooltip="false"
              @click="close"
            />
          </header>
          <!-- 主要内容区：超出最大高度时内部滚动 -->
          <div class="senro-dialog__body">
            <slot />
          </div>
          <!-- 页脚：功能操作（业务插槽或缺省 取消/确定） -->
          <footer v-if="hasFooter" class="senro-dialog__foot">
            <slot name="footer">
 <SeedButton type="secondary" size="small" variant="pearl" :disabled="closeDisabled" @click="onCancel">{{ cancelLabel }}</SeedButton>
 <SeedButton type="primary" size="small" variant="pearl" @click="onConfirm">{{ confirmLabel }}</SeedButton>
            </slot>
          </footer>
          <!-- 无页头时：关闭按钮悬浮内容区右上角（适配纯内容弹窗） -->
          <SeedCloseIcon
            v-if="!hasHeader && showClose"
            class="senro-dialog__close senro-dialog__close--floating"
            size="small"
            label="关闭对话框"
            :tooltip="false"
            @click="close"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
