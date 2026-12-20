<!--
  业务说明：coding-ui · 全局【二维码弹窗】组件（可跨项目复用）
  - 通过 v-model 控制显隐；自建 Teleport 弹窗壳（不依赖业务仓 Dialog）
  - 无标题栏：关闭按钮悬浮在内容区右上角
  - 二维码图以 1:1 正方形预览（固定边长，居中裁切）
  - src / tip / ariaLabel 均由业务传入（组件不内置站点二维码配置）

  ========== 使用示例 ==========
  <SeedQrOverlay v-model="open" :src="qr.src" :tip="qr.tip" :aria-label="qr.ariaLabel" />
-->
<script setup lang="ts">
import { onUnmounted, watch } from 'vue'

defineOptions({ name: 'SeedQrOverlay' })


const props = withDefaults(
  defineProps<{
    /** 二维码图片地址（必填才有意义） */
    src?: string
    /** 图片下方提示文案（空则不展示） */
    tip?: string
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    src: '',
    tip: '',
    ariaLabel: '二维码',
  },
)

const visible = defineModel<boolean>({ default: false })

function close() {
  visible.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && visible.value) close()
}

watch(
  visible,
  (open) => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = open ? 'hidden' : ''
    if (open) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
  },
  { immediate: true },
)

onUnmounted(() => {
  if (typeof document !== 'undefined') document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="senro-qr-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="ariaLabel"
      @click.self="close"
    >
      <div class="senro-qr-overlay__panel">
        <SeedCloseIcon class="senro-qr-overlay__close" size="small" label="关闭" @click="close" />
        <div class="senro-qr-overlay__body">
          <img v-if="src" :src="src" :alt="ariaLabel" class="senro-qr-overlay__image" />
          <p v-if="tip" class="senro-qr-overlay__tip">{{ tip }}</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped src="./index.scss"></style>
