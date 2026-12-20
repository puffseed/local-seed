<!--
  业务说明：coding-ui · 【SocialMedia 社交媒体】
  - 默认四项：微信 · CNB · UUMit · 小红书；经 items 自定义数量与链接
  - 图标（优先级）：#icon 作用域插槽 → item.svg（Vue SVG 组件）→ item.icon（阿里 iconfont）→ item.path（SVG path）→ 内置 path
  - 交互：圆形图标 + hover 品牌色升起填充 + Tooltip 标签

  ========== 使用示例 ==========
  <SeedSocialMedia />
  <SeedSocialMedia :items="[{ key: 'gh', label: 'GitHub', href: '…', icon: 'icon-github', color: '#333' }]" />
  <SeedSocialMedia :items="[{ key: 'x', label: 'X', href: '…', svg: IconX, color: '#000' }]" />
  <SeedSocialMedia :items="list">
    <template #icon="{ item }">
      <svg v-if="item.key === 'custom'" viewBox="0 0 24 24"><path d="…" /></svg>
    </template>
  </SeedSocialMedia>
-->
<script lang="ts">
export type { SocialMediaItem } from './types'
export { DEFAULT_SOCIAL_ITEMS } from './presets'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { DEFAULT_SOCIAL_ITEMS } from './presets'
import type { SocialMediaItem } from './types'

defineOptions({ name: 'SeedSocialMedia' })

const props = withDefaults(
  defineProps<{
    /** 社交项列表；不传则用默认四项 */
    items?: SocialMediaItem[]
  }>(),
  {
    items: undefined,
  },
)

const list = computed(() => (props.items?.length ? props.items : DEFAULT_SOCIAL_ITEMS))

function itemStyle(item: SocialMediaItem) {
  return { '--social-color': item.color || 'var(--primary)' }
}

function fallbackPath(item: SocialMediaItem): string {
  if (item.path) return item.path
  const hit = DEFAULT_SOCIAL_ITEMS.find((d) => d.key === item.key)
  return hit?.path || DEFAULT_SOCIAL_ITEMS[0].path || ''
}

</script>

<template>
  <ul class="senro-social" role="list">
    <li
      v-for="item in list"
      :key="item.key"
      class="senro-social__item"
      :style="itemStyle(item)"
    >
      <a
        class="senro-social__link"
        :href="item.href"
        :aria-label="item.label"
        :data-social="item.key"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span class="senro-social__filled" aria-hidden="true" />
        <!-- 图标：#icon → svg 组件 → iconfont → path -->
        <span class="senro-social__glyph" aria-hidden="true">
          <slot name="icon" :item="item">
            <component
              :is="item.svg"
              v-if="item.svg"
              class="senro-social__icon senro-social__icon--svg"
            />
            <i
              v-else-if="item.icon"
              class="iconfont senro-social__icon senro-social__icon--font"
              :class="item.icon"
            />
            <svg
              v-else
              class="senro-social__icon senro-social__icon--path"
              viewBox="0 0 24 24"
            >
              <path :d="fallbackPath(item)" />
            </svg>
          </slot>
        </span>
      </a>
      <div class="senro-social__tip">{{ item.label }}</div>
    </li>
  </ul>
</template>

<style lang="scss" scoped src="./index.scss"></style>
