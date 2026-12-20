<!--
  业务说明：全局【消息提示】组件（coding-ui，页内静态 Alert 条）
  - 用途：表单校验 / 操作结果 / 状态说明等就地消息提示，四类语义：成功 / 信息 / 警告 / 错误
  - 样式：左侧 4px 语义色描边 + 语义色浅底 + 语义色图标与文字，
    颜色全部走 WebVariable 功能色 Token（--primary / --success / --warning / --error
    及其 -bg / -border / -active 档位），浅 / 深色外观自动适配
  - 交互：悬浮时底色加深一档并轻微放大（对应参考样式 hover:bg-*-200 / hover:scale-105）；
    closable 开启右侧关闭区域——缺省渲染关闭 X 图标，传 close-label 渲染文字关闭按钮，
    关闭后组件淡出隐藏并派发 close（组件内部自持显隐，需要重新显示请外层 v-if 控制）

  ========== 使用示例 ==========
  （全局已注册，nuxt.config components · coding-ui pathPrefix: false，无需 import；
    示例与说明仅以文字呈现——HTML 注释不可嵌套，禁止在注释内再写注释标记）
  基础用法：
  <SeedMessage type="success" message="保存成功，everything went smoothly!" />
  <SeedMessage type="info" message="这是一条信息提示" />
  <SeedMessage type="warning" message="下一步操作请谨慎确认" />
  <SeedMessage type="error" message="操作失败，请稍后重试" />
  （自定义内容：默认插槽优先于 message）
  <SeedMessage type="error">
    提交失败：<a href="#">查看详情</a>
  </SeedMessage>
  （自定义关闭按钮——文字按钮替代 X 图标）
  <SeedMessage type="warning" message="库存不足，请及时补货" closable close-label="知道了" @close="onAlertClose" />
  （带关闭图标（X）+ 富文本内容）
  <SeedMessage type="info" closable>
    回收站内容保留 <strong>{{ retentionDays }}</strong> 天，到期自动彻底删除
  </SeedMessage>
-->
<script lang="ts">
export type { MessageType } from './types'
</script>

<script setup lang="ts">
import type { MessageType } from './types'
import { computed, ref } from 'vue'

defineOptions({ name: 'SeedMessage' })




const props = withDefaults(
  defineProps<{
    /** 语义类型：success 成功 / info 信息 / warning 警告 / error 错误 */
    type?: MessageType
    /** 提示文案（默认插槽存在时忽略） */
    message?: string
    /** 是否可关闭（显示右侧关闭区域） */
    closable?: boolean
    /** 自定义关闭按钮文案（传入后以文字按钮替代关闭 X 图标） */
    closeLabel?: string
    /** 无障碍标签（缺省回退文案） */
    ariaLabel?: string
  }>(),
  {
    type: 'info',
    message: '',
    closable: false,
    closeLabel: '',
    ariaLabel: '',
  },
)

const emit = defineEmits<{
  /** 点击关闭（组件自行隐藏） */
  close: []
}>()

defineSlots<{
  /** 自定义提示内容（覆盖 message） */
  default?: () => unknown
}>()

/** 内部自持显隐：关闭后淡出隐藏，需重新显示请外层 v-if 重建 */
const visible = ref(true)

function onClose() {
  visible.value = false
  emit('close')
}

/** 类型 → Token 色系名 + 语义图标（描边风格，viewBox 0 0 24 24） */
const TYPE_PRESETS: Record<MessageType, { tone: string; icon: string }> = {
  success: {
    tone: 'success',
    icon: 'M13 16h-1v-4h1m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9 12.5l2 2 4-4.5',
  },
  info: {
    tone: 'primary',
    icon: 'M13 16h-1v-4h1m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  warning: {
    tone: 'warning',
    icon: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  },
  error: {
    tone: 'error',
    icon: 'M13 16h-1v-4h1m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0zM10 10l4 4m0-4-4 4',
  },
}

const preset = computed(() => TYPE_PRESETS[props.type])
</script>

<template>
  <Transition name="senro-message-alert-fade">
    <!-- 区块说明：消息提示条（role=alert 供读屏播报） -->
    <div
      v-if="visible"
      class="senro-message-alert"
      :class="`senro-message-alert--${preset.tone}`"
      role="alert"
      :aria-label="ariaLabel || message || '消息提示'"
    >
      <svg
        class="senro-message-alert__icon"
        stroke="currentColor"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          :d="preset.icon"
          stroke-width="2"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
      <p class="senro-message-alert__text">
        <slot>{{ message }}</slot>
      </p>

      <!-- 关闭区域：closeLabel 文字按钮 / 缺省 X 图标 -->
      <div v-if="closable" class="senro-message-alert__close">
        <button v-if="closeLabel" type="button" class="senro-message-alert__close-text" @click="onClose">
          {{ closeLabel }}
        </button>
        <SeedCloseIcon
          v-else
          class="senro-message-alert__close-icon"
          size="small"
          label="关闭提示"
          :tooltip="false"
          @click="onClose"
        />
      </div>
    </div>
  </Transition>
</template>

<style lang="scss" scoped src="./index.scss"></style>
