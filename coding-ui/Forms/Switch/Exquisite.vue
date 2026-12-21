<!--
  业务说明：Switch · 精美套件（exquisite）
  - 开 = success 绿实色胶囊 + 纯白圆点滑块（无图标）；关 = 中性灰胶囊
  - 左侧状态小圆点（与胶囊间距 12px，颜色随开 / 关联动）
  - 类名独立 senro-switch-exq*，避免入口 default 的 .switch scoped 样式落到子根节点后串味
-->
<script setup lang="ts">
import type { SwitchSize } from './types'

defineOptions({ name: 'SwitchExquisite' })


const model = defineModel<boolean>({ default: false })

withDefaults(
  defineProps<{
    size?: SwitchSize
    disabled?: boolean
    ariaLabel?: string
  }>(),
  {
    size: 'default',
    disabled: false,
    ariaLabel: '',
  },
)

function handleChange(event: Event) {
  model.value = (event.target as HTMLInputElement).checked
}
</script>

<template>
  <label
    class="senro-switch-exq"
    :class="[
      size === 'small' ? 'senro-switch-exq--small' : '',
      { 'senro-switch-exq--disabled': disabled },
    ]"
  >
    <input
      type="checkbox"
      class="senro-switch-exq__input"
      :checked="model"
      :disabled="disabled"
      :aria-label="ariaLabel || undefined"
      @change="handleChange"
    />
    <span class="senro-switch-exq__dot" aria-hidden="true" />
    <div class="senro-switch-exq__slider">
      <div class="senro-switch-exq__circle" />
    </div>
  </label>
</template>

<style scoped src="./Exquisite.css"></style>
