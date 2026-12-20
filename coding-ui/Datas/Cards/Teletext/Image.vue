<!--
  业务说明：Cards · Teletext · image（竖版图片卡）
  - 结构：上图区（64%，传入 coverImage 铺满封面图，缺省占位图标；#media 插槽可换）+
    单行标题 + 三行摘要
  - 悬停：整体上浮 + 阴影加重；点击派发 @action（业务接管跳转 / 弹窗）
-->
<script setup lang="ts">
defineOptions({ name: 'CardsTeletextImage' })


withDefaults(
  defineProps<{
    title?: string
    description?: string
    /** 封面地址（传入时上图区铺满封面图；缺省为占位图标） */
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
  <div class="senro-cards-teletext-image" @click="emit('action')">
    <div class="senro-cards-teletext-image__media">
      <slot name="media">
        <img
          v-if="coverImage"
          :src="coverImage"
          :alt="title ? `${title}封面` : '卡片封面'"
          class="senro-cards-teletext-image__img"
          referrerpolicy="no-referrer"
        />
        <svg
          v-else
          xmlns="http://www.w3.org/2000/svg"
          width="1em"
          height="1em"
          viewBox="0 0 1024 1024"
          class="senro-cards-teletext-image__icon"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M928 160H96c-17.7 0-32 14.3-32 32v640c0 17.7 14.3 32 32 32h832c17.7 0 32-14.3 32-32V192c0-17.7-14.3-32-32-32zM338 304c35.3 0 64 28.7 64 64s-28.7 64-64 64-64-28.7-64-64 28.7-64 64-64zm513.9 437.1a8.11 8.11 0 0 1-5.2 1.9H177.2c-4.4 0-8-3.6-8-8 0-1.9.7-3.7 1.9-5.2l170.3-202c2.8-3.4 7.9-3.8 11.3-1 .3.3.7.6 1 1l99.4 118 158.1-187.5c2.8-3.4 7.9-3.8 11.3-1 .3.3.7.6 1 1l229.6 271.6c2.6 3.3 2.2 8.4-1.2 11.2z"
          />
        </svg>
      </slot>
    </div>
    <p class="senro-cards-teletext-image__title">
      <slot name="title">{{ title }}</slot>
    </p>
    <p class="senro-cards-teletext-image__desc">
      <slot>{{ description }}</slot>
    </p>
  </div>
</template>

<style lang="scss" scoped src="./Image.scss"></style>
