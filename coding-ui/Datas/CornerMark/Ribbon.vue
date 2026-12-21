<script setup lang="ts">
import type { CornerMarkCorner } from './types'

defineOptions({ name: 'CornerMarkRibbon' })


defineProps<{
  text: string
  corner: CornerMarkCorner
  colorStyle?: Record<string, string>
}>()
</script>

<template>
  <span
    class="senro-corner-mark senro-corner-mark--ribbon"
    :class="[`senro-corner-mark--${corner}`]"
    :style="colorStyle"
    aria-hidden="true"
  >
    <span class="senro-corner-mark__band">{{ text }}</span>
  </span>
</template>

<style lang="scss" scoped src="./Ribbon.scss"></style>
