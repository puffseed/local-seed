<!--
  业务说明：全局【复制】小图标组件（coding-ui）
  - 点击图标复制目标文本；成功后图标切换为对勾并恢复
  - 尺寸两档：default 30×30（默认）/ small 24×24
  - 交互：默认边框线 + 主要文字色；悬停边框与文字接入外观色（--primary）
  - 剪贴板写入内联于本组件（clipboard 优先，失败回退 execCommand）
  - 复制结果通过 copied 事件回抛（success: boolean）
  - 复制成功可选触发全局 Toast（notify 默认 true；跨项目可关）
  - 指示器模式（indicator）：只展示图标状态、不自行复制，配合 copied 受控属性使用

  ========== 使用示例 ==========
  <SeedCopyIcon :text="currentTimestamp" />
  <SeedCopyIcon :text="url" size="small" success-label="链接已复制" :notify="false" @copied="onCopied" />
  <SeedCopyIcon indicator :copied="copied" size="small" />
-->
<script lang="ts">
export type { CopyIconSize } from './types'
</script>

<script setup lang="ts">
import type { CopyIconSize } from './types'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useToast } from '@/coding-ui/Notices/Toast/index.vue'

defineOptions({ name: 'SeedCopyIcon' })




const props = withDefaults(
  defineProps<{
    /** 待复制的文本（为空时不执行复制） */
    text?: string
    /** 尺寸：default 30×30 / small 24×24 */
    size?: CopyIconSize
    /** 默认态提示文案 */
    label?: string
    /** 成功态提示文案 */
    successLabel?: string
    /** 成功态持续时长（ms） */
    duration?: number
    /** 禁用 */
    disabled?: boolean
    /** 指示器模式：只展示图标状态，不处理点击复制 */
    indicator?: boolean
    /** 受控复制态（指示器模式使用） */
    copied?: boolean
    /** 提示浮层与图标的间距（px，默认 8；需要气泡紧贴时可传 0） */
    tooltipGap?: number
    /** 复制成功是否触发全局 Toast（需根节点已挂载 Toast） */
    notify?: boolean
    /** 提示浮层层级（透传 Tooltip zIndex；宿主浮层层级高于默认 1500 时须显式传更高值，避免气泡被压在宿主下面） */
    zIndex?: number
  }>(),
  {
    size: 'default',
    label: '复制',
    successLabel: '已复制',
    duration: 1600,
    disabled: false,
    indicator: false,
    copied: false,
    tooltipGap: 8,
    notify: true,
    zIndex: 1500,
  },
)

const emit = defineEmits<{
  (e: 'copied', success: boolean): void
}>()

/** 组件内部复制态（非指示器模式） */
const innerCopied = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

/** 当前展示的复制态 */
const isCopied = computed(() => (props.indicator ? props.copied : innerCopied.value))

/** 点击处理：指示器模式不响应 */
function onClick(event: MouseEvent) {
  if (props.indicator) return
  event.stopPropagation()
  void handleCopy()
}

/** 剪贴板写入内联于本组件（Clipboard API 优先；失败回退 execCommand） */
async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof document === 'undefined' || !text) return false

  try {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 权限被拒或浏览器限制：走降级方案 */
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  try {
    textarea.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

/** 执行复制并更新成功态 / Toast */
async function handleCopy() {
  if (props.disabled) return
  const text = props.text ?? ''
  if (!text) {
    emit('copied', false)
    return
  }
  const success = await copyToClipboard(text)
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  if (success) {
    innerCopied.value = true
    if (props.notify) useToast().notify(props.successLabel)
    timer = setTimeout(() => {
      innerCopied.value = false
      timer = null
    }, props.duration)
  }
  emit('copied', success)
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <component
    :is="indicator ? 'span' : 'button'"
    class="senro-copy-icon"
    :class="{
      'senro-copy-icon--small': size === 'small',
      'senro-copy-icon--copied': isCopied,
      'senro-copy-icon--indicator': indicator,
    }"
    :type="indicator ? undefined : 'button'"
    :disabled="indicator ? undefined : disabled"
    :aria-label="indicator ? undefined : isCopied ? successLabel : label"
    :aria-hidden="indicator ? 'true' : undefined"
    @click="onClick"
  >
    <!-- Tooltip 置于根元素内包裹图形：indicator 指示态禁用提示，复制成功切换为成功文案 -->
    <SeedTooltip
      :content="isCopied ? successLabel : label"
      placement="top"
      :disabled="indicator"
      :gap="tooltipGap"
      :z-index="zIndex"
    >
      <svg
        v-if="!isCopied"
        class="senro-copy-icon__svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="9" y="9" width="12" height="12" rx="2" ry="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      <svg
        v-else
        class="senro-copy-icon__svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </SeedTooltip>
  </component>
</template>

<style lang="scss" scoped src="./index.scss"></style>
