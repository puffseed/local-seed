<script setup lang="ts">
import { useSlots } from 'vue'

defineOptions({ name: 'StatisticBasic' })


withDefaults(
  defineProps<{
    label?: string
    value?: string | number
    hint?: string
    icon?: string
    showIcon?: boolean
  }>(),
  {
    label: '',
    value: '',
    hint: '',
    icon: '',
    showIcon: false,
  },
)

const slots = useSlots()
</script>

<template>
  <span v-if="showIcon" class="senro-statistic__icon" aria-hidden="true">
    <slot name="icon">
      <i v-if="icon" class="iconfont" :class="icon" />
    </slot>
  </span>

  <div class="senro-statistic__main">
    <p v-if="label || slots.label" class="senro-statistic__label">
      <slot name="label">{{ label }}</slot>
    </p>
    <p class="senro-statistic__value">
      <slot name="value">{{ value }}</slot>
    </p>
    <p v-if="hint || slots.hint" class="senro-statistic__hint">
      <slot name="hint">{{ hint }}</slot>
    </p>
  </div>
</template>