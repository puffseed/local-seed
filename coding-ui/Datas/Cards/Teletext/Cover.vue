<!--
  业务说明：Cards · Teletext · cover（封面卡，参考样式完整还原）
  - 正面：传入 coverImage 铺满封面图；缺省渐变底 + 图标（#media 插槽可换），悬停图标缩没
  - 悬停：白色内容板（标题 + 摘要）淡入盖满整卡
  - 点击派发 @action（业务接管跳转 / 弹窗）
-->
<script setup lang="ts">
defineOptions({ name: 'CardsTeletextCover' })


withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** 封面地址（传入时正面铺满封面图；缺省为渐变底 + 图标） */
    coverImage?: string
  }>(),
  {
    title: '',
    description: '',
    coverImage: '',
  },
)

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div
    class="senro-cards-teletext-cover"
    :class="{ 'senro-cards-teletext-cover--has-cover': !!coverImage }"
    @click="emit('action')"
  >
    <slot name="media">
      <img
        v-if="coverImage"
        :src="coverImage"
        :alt="title ? `${title}封面` : '卡片封面'"
        class="senro-cards-teletext-cover__img"
        referrerpolicy="no-referrer"
      />
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        class="senro-cards-teletext-cover__svg"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M20 5H4V19L13.2923 9.70649C13.6828 9.31595 14.3159 9.31591 14.7065 9.70641L20 15.0104V5ZM2 3.9934C2 3.44476 2.45531 3 2.9918 3H21.0082C21.556 3 22 3.44495 22 3.9934V20.0066C22 20.5552 21.5447 21 21.0082 21H2.9918C2.44405 21 2 20.5551 2 20.0066V3.9934ZM8 11C6.89543 11 6 10.1046 6 9C6 7.89543 6.89543 7 8 7C9.10457 7 10 7.89543 10 9C10 10.1046 9.10457 11 8 11Z"
        />
      </svg>
    </slot>
    <div class="senro-cards-teletext-cover__content">
      <p class="senro-cards-teletext-cover__title">
        <slot name="title">{{ title }}</slot>
      </p>
      <p class="senro-cards-teletext-cover__description">
        <slot>{{ description }}</slot>
      </p>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./Cover.scss"></style>
