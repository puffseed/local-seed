<!--
  业务说明：coding-ui · Others/Appearances【主题选择卡片】（AppearanceThemeCard）
  - 主题预览（AppearanceThemePreview）+ 底部居中名称；选中主色描边 + 右上角标；悬停强调
  - 由 AppearanceThemeDialog 与「设置」聚合弹窗共用
-->
<template>
  <button
    type="button"
    class="senro-appearance-card"
    role="option"
    :aria-selected="selected"
    @click="emit('select')"
  >
    <span class="senro-appearance-card__frame" :class="{ 'senro-appearance-card__frame--selected': selected }">
      <AppearanceThemePreview :theme="theme" />
      <span v-if="selected" class="senro-appearance-card__corner" aria-hidden="true" />
    </span>
    <span class="senro-appearance-card__name" :class="{ 'senro-appearance-card__name--selected': selected }">{{ label }}</span>
  </button>
</template>

<script setup lang="ts">
import AppearanceThemePreview from './AppearanceThemePreview.vue'
import type { AppearanceMode } from './appearance'

defineOptions({ name: 'SeedAppearanceThemeCard' })

defineProps<{
  /** 卡片对应的外观模式 */
  theme: AppearanceMode
  /** 卡片名称 */
  label: string
  /** 是否选中（主色描边 + 右上角标 + 名称强调） */
  selected?: boolean
}>()

const emit = defineEmits<{
  select: []
}>()
</script>

<style lang="scss" scoped>
.senro-appearance-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  font-family: inherit;

  &:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
    border-radius: var(--radius-md);
  }
}

/* 预览外框：选中描边 / 悬停强调收敛在卡片层 */
.senro-appearance-card__frame {
  position: relative;
  display: block;
  width: 100%;
  border-radius: var(--radius-lg);
  transition: border-color var(--dur-fast) ease, box-shadow var(--dur-fast) ease;

  :deep(.senro-appearance-card__preview) {
    border-radius: var(--radius-lg);
  }

  &--selected {
    :deep(.senro-appearance-card__preview) {
      border-color: color-mix(in srgb, var(--primary) 55%, var(--border));
      box-shadow:
        0 0 0 2px var(--surface),
        0 0 0 4px var(--primary);
    }
  }
}

/* 选中态右上角标（对齐参考 .go-corner） */
.senro-appearance-card__corner {
  position: absolute;
  z-index: 3;
  top: 0;
  right: 0;
  width: 1.75em;
  height: 1.75em;
  background: var(--primary);
  border-radius: 0 var(--radius-lg) 0 32px;
  pointer-events: none;
}

.senro-appearance-card:hover {
  .senro-appearance-card__frame {
    :deep(.senro-appearance-card__preview) {
      border-color: color-mix(in srgb, var(--primary) 35%, var(--border));
      box-shadow: var(--shadow-sm, var(--shadow-md));
    }
  }

  .senro-appearance-card__name {
    color: var(--primary);
    transition: color var(--dur-fast) ease;
  }
}

.senro-appearance-card__name {
  margin-top: var(--size-8);
  color: var(--main-text);
  font-size: var(--fs-14);
  line-height: var(--lh-22);
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &--selected {
    color: var(--title);
    font-weight: 600;
  }
}
</style>
