<!--
  业务说明：coding-ui · 【PageHeader 页头】
  - 结构：返回 + 分隔 + 标题
  - 返回形态：默认「图标 + 文字」；backShape="icon" 切换为仅图标（SeedButton 圆形按钮，文案转 aria-label）
  - 交互：返回区派发 @back；业务自行 router.back / 跳转

  ========== 使用示例 ==========
  <SeedPageHeader title="详情页面" @back="router.back()" />
  <SeedPageHeader title="详情页面" back-text="返回" :show-back="true" @back="onBack" />
  <SeedPageHeader title="详情页面" back-shape="icon" @back="router.back()" />
-->
<script setup lang="ts">
defineOptions({ name: 'SeedPageHeader' })

withDefaults(
  defineProps<{
    /** 页面标题 */
    title?: string
    /** 返回文案 */
    backText?: string
    /** 返回形态：icon-text 图标+文字（默认） / icon 仅图标 */
    backShape?: 'icon-text' | 'icon'
    /** 是否显示返回 */
    showBack?: boolean
  }>(),
  {
    title: '',
    backText: '返回',
    backShape: 'icon-text',
    showBack: true,
  },
)

const emit = defineEmits<{
  back: []
}>()

function onBack() {
  emit('back')
}
</script>

<template>
  <header class="senro-page-header">
    <!-- 仅图标：SeedButton 圆形按钮（对齐 Breadcrumb 仅图标项用法） -->
    <SeedButton
      v-if="showBack && backShape === 'icon'"
      category="circle"
      size="small"
      type="secondary"
      :aria-label="backText"
      @click="onBack"
    >
      <template #icon>
        <svg class="senro-page-header__back-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15 6 9 12l6 6"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </template>
    </SeedButton>
    <button
      v-else-if="showBack"
      type="button"
      class="senro-page-header__back"
      @click="onBack"
    >
      <svg class="senro-page-header__back-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M15 6 9 12l6 6"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ backText }}</span>
    </button>
    <span v-if="showBack" class="senro-page-header__divider" aria-hidden="true" />
    <div class="senro-page-header__main">
      <h1 class="senro-page-header__title">
        <slot>{{ title }}</slot>
      </h1>
    </div>
  </header>
</template>

<style lang="scss" scoped src="./index.scss"></style>
