<!--
  业务说明：coding-ui · Datas · CornerMark（卡片角标）
  - basic（默认）：贴角扁平标签 → Basic.vue
  - ribbon：Premium 斜角绶带 → Ribbon.vue
  - hang：顶挂折耳带 → Hang.vue
  - 尺寸：ribbon 以 --cm-size（缺省 68px）等比；其余随文案撑开
  - 约定：宿主 position: relative；ribbon / hang 宿主务必 overflow: visible

  ========== 使用示例 ==========
  <SeedCornerMark text="基础" />
  <SeedCornerMark type="ribbon" text="使用中" color="var(--primary)" />
  <SeedCornerMark type="hang" text="新品上市" corner="top-center" />
-->
<script lang="ts">
export type { CornerMarkCorner, CornerMarkType } from './types'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { CornerMarkCorner, CornerMarkType } from './types'
import Basic from './Basic.vue'
import Ribbon from './Ribbon.vue'
import Hang from './Hang.vue'

defineOptions({ name: 'SeedCornerMark' })


const props = withDefaults(
  defineProps<{
    /** 主文案 */
    text?: string
    /** 形态 */
    type?: CornerMarkType
    /** 角标色；缺省 basic=主色，其余=错误色 */
    color?: string
    /** 悬挂角位 */
    corner?: CornerMarkCorner
  }>(),
  {
    text: '',
    type: 'basic',
    color: '',
    corner: 'top-right',
  },
)

const colorStyle = computed<Record<string, string> | undefined>(() =>
  props.color ? { '--mark-color': props.color } : undefined,
)

const morphProps = computed(() => ({
  text: props.text,
  corner: props.corner,
  colorStyle: colorStyle.value,
}))
</script>

<template>
  <Basic v-if="type === 'basic'" v-bind="morphProps" />
  <Ribbon v-else-if="type === 'ribbon'" v-bind="morphProps" />
  <Hang v-else-if="type === 'hang'" v-bind="morphProps" />
</template>