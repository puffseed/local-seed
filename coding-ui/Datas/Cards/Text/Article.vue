<!--
  业务说明：Cards · Text · article（标题 / 摘要 / 日期 / 箭头）
-->
<script setup lang="ts">
defineOptions({ name: 'CardsTextArticle' })

withDefaults(
  defineProps<{
    title?: string
    description?: string
    date?: string
  }>(),
  { title: '', description: '', date: '' },
)

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div class="senro-cards-text-article">
    <h3 class="senro-cards-text-article__title">
      <slot name="title">{{ title }}</slot>
    </h3>
    <p class="senro-cards-text-article__content">
      <slot>{{ description }}</slot>
    </p>
    <div v-if="date || $slots.date" class="senro-cards-text-article__date">
      <slot name="date">{{ date }}</slot>
    </div>
    <button
      type="button"
      class="senro-cards-text-article__arrow"
      aria-label="打开"
      @click="emit('action')"
    >
      <slot name="arrow">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path
            fill="currentColor"
            d="M13.4697 17.9697C13.1768 18.2626 13.1768 18.7374 13.4697 19.0303C13.7626 19.3232 14.2374 19.3232 14.5303 19.0303L20.3232 13.2374C21.0066 12.554 21.0066 11.446 20.3232 10.7626L14.5303 4.96967C14.2374 4.67678 13.7626 4.67678 13.4697 4.96967C13.1768 5.26256 13.1768 5.73744 13.4697 6.03033L18.6893 11.25H4C3.58579 11.25 3.25 11.5858 3.25 12C3.25 12.4142 3.58579 12.75 4 12.75H18.6893L13.4697 17.9697Z"
          />
        </svg>
      </slot>
    </button>
  </div>
</template>

<style lang="scss" scoped src="./Article.scss"></style>
