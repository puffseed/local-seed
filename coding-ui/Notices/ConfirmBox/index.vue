<!--
  业务说明：coding-ui · 确认消息弹框（MessageBox 形态，参考 Element 确认消息设计）
  - 用途：多业务通用二次确认（删除 / 禁用 / 角色变更等高危或需确认的操作）
  - 形态：居中模态弹框——标题「提示」+ 右上关闭按钮；正文感叹号图标 + 确认文案；
    底部右对齐【取消（次要·圆角按钮）/ 确定（随 type 变色·圆角按钮）】
  - type 形态（同时决定图标与确定按钮配色）：
    · primary（默认）：主题色——一般性确认业务（如角色变更）
    · warning：警告橙——状态变更类业务（如禁用 / 解禁）
    · danger：危险红——删除类业务
  - 用法：
    <SeedConfirmBox v-model="visible" text="此操作将永久删除该文件，是否继续？" @confirm="doDelete" />
    <SeedConfirmBox v-model="visible" type="warning" text="确定禁用该用户吗？" confirm-label="禁用" @confirm="doBan" />
    <SeedConfirmBox v-model="visible">
      确定将角色变更为 <strong>超级管理员</strong> 吗？（默认插槽承载富文本文案，缺省回退 text）
    </SeedConfirmBox>
  - 交互：确定先派发 confirm 再关闭（业务侧动作依赖弹框目标状态，须在置空前执行）；取消 / 关闭按钮 / 遮罩点击 / Esc 关闭
  - 定位：Teleport 到 body + fixed 遮罩居中（弹窗内浮层规范）
-->
<script lang="ts">
export type { ConfirmType } from './types'
</script>

<script setup lang="ts">
import type { ConfirmType } from './types'
import { computed, onBeforeUnmount, watch } from 'vue'

defineOptions({ name: 'SeedConfirmBox' })




const props = withDefaults(
  defineProps<{
    /** 是否显示（v-model） */
    modelValue?: boolean
    /** 弹框标题 */
    title?: string
    /** 确认文案 */
    text?: string
    /** 形态：primary 主题色（默认）/ warning 警告橙 / danger 危险红 */
    type?: ConfirmType
    /** 确认按钮文案 */
    confirmLabel?: string
    /** 取消按钮文案 */
    cancelLabel?: string
    /** 无障碍标签 */
    ariaLabel?: string
    /** 自定义遮罩层级（缺省 2100；自更高层级弹窗内触发时传更高值避免被遮挡） */
    zIndex?: number
  }>(),
  {
    modelValue: false,
    title: '提示',
    text: '此操作将永久删除，是否继续？',
    type: 'primary',
    confirmLabel: '确定',
    cancelLabel: '取消',
    ariaLabel: '确认消息',
    zIndex: undefined,
  },
)

const emit = defineEmits<{
  /** v-model 显隐 */
  'update:modelValue': [value: boolean]
  /** 点击确定（组件自行关闭，删除动作由业务侧执行） */
  confirm: []
  /** 取消 / 关闭 / 遮罩点击 / Esc（组件自行关闭） */
  cancel: []
}>()

/** 形态 → 确定按钮类型（图标配色同步走 class） */
const confirmButtonType = computed(() => props.type)

function close() {
  emit('update:modelValue', false)
}

/** 确定：先派发 confirm（业务侧需读取弹框目标状态，须在 v-model 置空前执行）再关闭弹框 */
function onConfirm() {
  emit('confirm')
  close()
}

/** 取消 / 关闭 / 遮罩点击 / Esc：派发 cancel 并关闭 */
function onCancel() {
  close()
  emit('cancel')
}

// puffseed：Esc 关闭跟随显隐挂载 / 卸载，弹框不显示时不占用全局监听
function onDocKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.modelValue) onCancel()
}

watch(
  () => props.modelValue,
  () => {
    if (typeof document === 'undefined') return
    if (props.modelValue) document.addEventListener('keydown', onDocKeydown)
    else document.removeEventListener('keydown', onDocKeydown)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.removeEventListener('keydown', onDocKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="senro-confirm-box__mask" :style="zIndex ? { zIndex } : undefined" @click.self="onCancel">
      <div class="senro-confirm-box" role="alertdialog" aria-modal="true" :aria-label="ariaLabel">
        <!-- 标题栏：标题 + 关闭按钮 -->
        <div class="senro-confirm-box__head">
          <h3 class="senro-confirm-box__title">{{ title }}</h3>
          <button type="button" class="senro-confirm-box__close" aria-label="关闭" @click="onCancel">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
              <path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
        </div>
        <!-- 正文：感叹号图标（配色随形态） + 确认文案 -->
        <div class="senro-confirm-box__body">
          <span class="senro-confirm-box__icon" :class="`senro-confirm-box__icon--${type}`" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none">
              <path d="M12 5v9" stroke="#fff" stroke-width="2.4" stroke-linecap="round" />
              <circle cx="12" cy="18" r="1.3" fill="#fff" />
            </svg>
          </span>
          <p class="senro-confirm-box__text"><slot>{{ text }}</slot></p>
        </div>
        <!-- 底部操作区 -->
        <div class="senro-confirm-box__actions">
 <SeedButton type="secondary" size="small" variant="pearl" @click="onCancel">{{ cancelLabel }}</SeedButton>
 <SeedButton :type="confirmButtonType" size="small" variant="pearl" @click="onConfirm">{{ confirmLabel }}</SeedButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
