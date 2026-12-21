<!--
  业务说明：coding-ui · 【Switch 开关】目录入口
  - 经典 default（本文件）：Pearl 玻璃质感滑轨 + ✕ / ✓ 图标滑块
  - 精美套件：Exquisite.vue（实色胶囊 + 纯白圆点 + 左侧状态圆点）
  - 尺寸 size：default 20px / small 16px
  - 登记目录：Forms/
-->
<script lang="ts">
export type { SwitchSize, SwitchType } from './types'
</script>

<script setup lang="ts">
import type { SwitchSize, SwitchType } from './types'
import Exquisite from './Exquisite.vue'

defineOptions({ name: 'SeedSwitch' })


const model = defineModel<boolean>({ default: false })

withDefaults(
  defineProps<{
    /** 样式类型：default Pearl（缺省）/ exquisite 精美套件 */
    type?: SwitchType
    /** 尺寸：default 20px / small 16px */
    size?: SwitchSize
    /** 禁用 */
    disabled?: boolean
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    type: 'default',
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
  <!-- 精美套件：外包一层避免入口 .switch scoped 样式落到 Exquisite 根节点 -->
  <span v-if="type === 'exquisite'" class="senro-switch-suite">
    <Exquisite
      v-model="model"
      :size="size"
      :disabled="disabled"
      :aria-label="ariaLabel"
    />
  </span>

  <!-- 经典 default -->
  <label
    v-else
    class="switch"
    :class="[size === 'small' ? 'switch--small' : '', { 'switch--disabled': disabled }]"
  >
    <input
      type="checkbox"
      class="switch__input"
      :checked="model"
      :disabled="disabled"
      :aria-label="ariaLabel || undefined"
      @change="handleChange"
    />
    <div class="slider">
      <div class="circle">
        <svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="6" height="6" x="0" y="0" viewBox="0 0 365.696 365.696" class="cross" aria-hidden="true">
          <g>
            <path d="M243.188 182.86 356.32 69.726c12.5-12.5 12.5-32.766 0-45.247L341.238 9.398c-12.504-12.503-32.77-12.503-45.25 0L182.86 122.528 69.727 9.374c-12.5-12.5-32.766-12.5-45.247 0L9.375 24.457c-12.5 12.504-12.5 32.77 0 45.25l113.152 113.152L9.398 295.99c-12.503 12.503-12.503 32.769 0 45.25L24.48 356.32c12.5 12.5 32.766 12.5 45.247 0l113.132-113.132L295.99 356.32c12.503 12.5 32.769 12.5 45.25 0l15.081-15.082c12.5-12.504 12.5-32.77 0-45.25zm0 0" fill="currentColor" />
          </g>
        </svg>
        <svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="10" height="10" x="0" y="0" viewBox="0 0 24 24" class="checkmark" aria-hidden="true">
          <g>
            <path d="M9.707 19.121a.997.997 0 0 1-1.414 0l-5.646-5.647a1.5 1.5 0 0 1 0-2.121l.707-.707a1.5 1.5 0 0 1 2.121 0L9 14.171l9.525-9.525a1.5 1.5 0 0 1 2.121 0l.707.707a1.5 1.5 0 0 1 0 2.121z" fill="currentColor" />
          </g>
        </svg>
      </div>
    </div>
  </label>
</template>

<style scoped src="./index.css"></style>
