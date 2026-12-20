<!--
  业务说明：coding-ui · 全局【软件技能】组件
  - 用途：首页「软件技能」图标网格（工具图标，悬浮 Tooltip 显示完整名称）
  - 能力：外链跳转、悬停浮起、可选图标下方简称（label，默认不展示）、悬浮说明（图标固定 30px）
  - 图标：icon 传阿里 iconfont 类名或 jpeg/png/webp/svg 图片地址；#icon 插槽传内联 SVG（插槽优先）
  - 约定：链接走 props.href；样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedSkillItem icon="/icons/figma.png" name="Figma 设计" href="https://figma.com" />
  <SeedSkillItem icon="icon-vue" name="Vue" label="Vue" />
  <SeedSkillItem name="自定义">
    <template #icon>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">…</svg>
    </template>
  </SeedSkillItem>
-->
<script setup lang="ts">
import { computed, useSlots } from 'vue'

defineOptions({ name: 'SeedSkillItem' })


const props = withDefaults(
  defineProps<{
    /**
     * 图标：阿里 iconfont 类名，或 jpeg / png / webp / svg 图片地址
     * 与 #icon 二选一，插槽优先
     */
    icon?: string
    /** 简称文案（图标下方，可选；不传时仅展示图标） */
    label?: string
    /** 完整名称（无障碍标签 / 悬浮说明） */
    name?: string
    /** 外链地址 */
    href?: string
    /** 链接打开方式 */
    target?: '_blank' | '_self'
    /** 是否显示悬浮说明 */
    showTip?: boolean
  }>(),
  {
    icon: '',
    label: '',
    name: '',
    href: '',
    target: '_blank',
    showTip: true,
  },
)

const slots = useSlots()

/** 无障碍标签 */
const ariaLabel = computed(() =>
  props.href ? `${props.name || props.label} 下载` : props.name || props.label,
)

/** 是否为图片地址（http(s)/data/blob/相对路径或常见图片后缀） */
const isImageIcon = computed(() => {
  const value = props.icon?.trim()
  if (!value) return false
  if (/^(https?:|data:|blob:|\/|\.\/)/i.test(value)) return true
  return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(value)
})

/** 是否按 iconfont 类名渲染 */
const isFontIcon = computed(() => Boolean(props.icon?.trim()) && !isImageIcon.value)

/** 是否有自定义图标插槽 */
const hasIconSlot = computed(() => Boolean(slots.icon))
</script>

<template>
  <li class="senro-skill-item">
    <!-- 名称悬浮提示包裹整个图标（悬停显示完整名称） -->
    <SeedTooltip :content="name" placement="bottom" :disabled="!(showTip && name)">
      <a
        v-if="href"
        :href="href"
        :target="target"
        rel="noopener noreferrer"
        class="senro-skill-item__link"
        :aria-label="ariaLabel"
      >
        <span v-if="hasIconSlot" class="senro-skill-item__icon senro-skill-item__icon--slot">
          <slot name="icon" />
        </span>
        <img
          v-else-if="isImageIcon"
          class="senro-skill-item__icon"
          :src="icon"
          :alt="name || label"
          referrerpolicy="no-referrer"
          loading="lazy"
        >
        <i
          v-else-if="isFontIcon"
          class="iconfont senro-skill-item__icon senro-skill-item__icon--font"
          :class="icon"
          aria-hidden="true"
        />
        <span v-else class="senro-skill-item__icon senro-skill-item__icon--text" aria-hidden="true">
          {{ (label || name).slice(0, 2) }}
        </span>
      </a>
      <span v-else class="senro-skill-item__link" :aria-label="ariaLabel">
        <span v-if="hasIconSlot" class="senro-skill-item__icon senro-skill-item__icon--slot">
          <slot name="icon" />
        </span>
        <img
          v-else-if="isImageIcon"
          class="senro-skill-item__icon"
          :src="icon"
          :alt="name || label"
          referrerpolicy="no-referrer"
          loading="lazy"
        >
        <i
          v-else-if="isFontIcon"
          class="iconfont senro-skill-item__icon senro-skill-item__icon--font"
          :class="icon"
          aria-hidden="true"
        />
        <span v-else class="senro-skill-item__icon senro-skill-item__icon--text" aria-hidden="true">
          {{ (label || name).slice(0, 2) }}
        </span>
      </span>
    </SeedTooltip>

    <!-- 图标下方简称（可选，默认不展示） -->
    <span v-if="label" class="senro-skill-item__label">
      {{ label }}
    </span>
  </li>
</template>

<style lang="scss" scoped src="./index.scss"></style>
