<!--
  业务说明：coding-ui · 全局【验证弹窗】组件（CaptchaDialog）
  - 用途：轻量人机校验场景（防刷 / 敏感入口验证）的独立弹窗封装
  - 结构：自建弹窗壳（Teleport + 毛玻璃遮罩 + 白色卡片 + 右上角 CloseIcon 关闭）
    + 标题 + SlideCaptcha 拼图验证；不依赖全局 Dialog，与通用弹窗相互独立
  - 交互：点击遮罩 / Esc / 关闭按钮关闭并 emit('close')；验证通过 emit('success')
  - 打开期间锁定页面滚动，关闭后恢复
  - 业务侧（解锁标识写入、页面跳转等）由使用方在 success / close 回调中自行处理

  ========== 使用示例 ==========
  <SeedCaptchaDialog v-model="visible" @success="onVerified" @close="onClosed" />
  <SeedCaptchaDialog
    v-model="visible"
    title="拖动下方滑块完成拼图"
    help-text="验证通过后 5 分钟内可直接查看简历。"
    @success="onVerified"
  />
-->
<script setup lang="ts">
import { onUnmounted, watch } from 'vue'

defineOptions({ name: 'SeedCaptchaDialog' })


const visible = defineModel<boolean>({ default: false })

withDefaults(
  defineProps<{
    /** 弹窗标题 */
    title?: string
    /** 拼图操作说明文案（业务可传入场景化提示） */
    helpText?: string
    /** 弹窗宽度（CSS 宽度值） */
    width?: string
    /** 无障碍标签（缺省回退 title） */
    ariaLabel?: string
  }>(),
  {
    title: '拖动下方滑块完成拼图',
    helpText: '按住绿色滑块向右拖动，让拼图块与缺口完全对齐后松开即可通过。',
    width: 'min(360px, calc(100vw - var(--size-32)))',
    ariaLabel: undefined,
  },
)

const emit = defineEmits<{
  /** 拼图验证通过 */
  success: []
  /** 弹窗关闭（关闭按钮 / 遮罩 / Esc） */
  close: []
}>()

/** 关闭弹窗 */
function close() {
  visible.value = false
  emit('close')
}

/** Esc 关闭（仅打开态响应） */
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && visible.value) close()
}

/** 显隐同步：打开期间锁定页面滚动并注册 Esc 监听，关闭后恢复 */
watch(
  visible,
  (open) => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = open ? 'hidden' : ''
    if (open) {
      window.addEventListener('keydown', onKeydown)
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="senro-captcha-dialog-fade">
      <div
        v-if="visible"
        class="senro-captcha-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="ariaLabel ?? title"
        @click.self="close"
      >
        <div class="senro-captcha-dialog__modal" :style="{ width }">
          <!-- 右上角关闭：CloseIcon small（白色卡片场景） -->
          <SeedCloseIcon
            class="senro-captcha-dialog__close"
            size="small"
            label="关闭对话框"
            @click="close"
          />

          <!-- 主体：标题 + 拼图验证 -->
          <div class="senro-captcha-dialog__body">
            <h2 class="senro-captcha-dialog__title">{{ title }}</h2>
            <SeedSlideCaptcha :help-text="helpText" @success="emit('success')" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
