<script setup lang="ts">
defineOptions({ name: 'LocalSeedPlaceholderPane' })

defineProps<{
  title: string
  description: string
}>()
</script>

<template>
  <section class="ls-placeholder">
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
  </section>
</template>

<style lang="scss" scoped>
.ls-placeholder {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--size-12);
  padding: var(--size-24);

  h1 {
    margin: 0 0 var(--size-8);
    color: var(--title);
    font-size: var(--fs-24);
    line-height: var(--lh-32);
  }

  p {
    margin: 0;
    color: var(--secondary-text);
    font-size: var(--fs-14);
    line-height: var(--lh-22);
  }
}
</style>
