<!--
  业务说明：Cards · Text · go（右上角标；悬停径向铺满）
-->
<script setup lang="ts">
defineOptions({ name: 'CardsTextGo' })

withDefaults(
  defineProps<{
    title?: string
    description?: string
  }>(),
  { title: '', description: '' },
)

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <a class="senro-cards-text-go" href="javascript:void(0)" @click.prevent="emit('action')">
    <p class="senro-cards-text-go__title">
      <slot name="title">{{ title }}</slot>
    </p>
    <p class="senro-cards-text-go__content">
      <slot>{{ description }}</slot>
    </p>
    <span class="senro-cards-text-go__corner" aria-hidden="true">
      <span class="senro-cards-text-go__arrow">→</span>
    </span>
  </a>
</template>

<style lang="scss" scoped src="./Go.scss"></style>
