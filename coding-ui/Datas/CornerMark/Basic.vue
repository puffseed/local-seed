<script setup lang="ts">
import type { CornerMarkCorner } from './types'

defineOptions({ name: 'CornerMarkBasic' })


defineProps<{
  text: string
  corner: CornerMarkCorner
  colorStyle?: Record<string, string>
}>()
</script>

<template>
  <span
    class="senro-corner-mark senro-corner-mark--basic"
    :class="[`senro-corner-mark--${corner}`]"
    :style="colorStyle"
    aria-hidden="true"
  >
    <span class="senro-corner-mark__label">{{ text }}</span>
  </span>
</template>

<style lang="scss" scoped src="./Basic.scss"></style>
