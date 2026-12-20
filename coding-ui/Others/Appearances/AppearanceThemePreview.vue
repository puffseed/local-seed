<!--
  业务说明：coding-ui · Others/Appearances【主题预览缩略图】（AppearanceThemePreview）
  - 各主题卡片的视觉预览（骨架块 / 主题意境 SVG），由 AppearanceThemeDialog 与「设置」聚合弹窗共用
  - 仅负责预览 visuals（底色 / 骨架 / 插画）；选中描边与角标由宿主卡片（AppearanceThemeCard）控制
-->
<template>
  <span class="senro-appearance-card__preview" :class="`senro-appearance-card__preview--${theme}`">
    <template v-if="theme === 'light'">
      <span class="sk senro-appearance-sk--light sk__side" />
      <span class="sk senro-appearance-sk--light sk__title" />
      <span class="sk senro-appearance-sk--light sk__line" />
      <span class="sk senro-appearance-sk--light sk__line sk__line--short" />
    </template>
    <template v-else-if="theme === 'dark'">
      <span class="sk senro-appearance-sk--dark sk__side" />
      <span class="sk senro-appearance-sk--dark sk__title" />
      <span class="sk senro-appearance-sk--dark sk__line" />
      <span class="sk senro-appearance-sk--dark sk__line sk__line--short" />
    </template>
    <template v-else-if="theme === 'auto'">
      <span class="sk senro-appearance-sk--light sk__side" />
      <span class="sk senro-appearance-sk--light sk__title sk__title--half" />
      <span class="sk senro-appearance-sk--dark sk__side sk__side--half" />
      <span class="sk senro-appearance-sk--dark sk__title sk__title--half-r" />
    </template>
    <template v-else-if="theme === 'forest'">
      <svg viewBox="0 0 152 96" preserveAspectRatio="none" aria-hidden="true">
        <rect width="152" height="96" fill="#e3f1e6" />
        <circle cx="124" cy="22" r="10" fill="#fdf6d8" />
        <path d="M0 62 34 40l30 22 26-16 34 20 28-14v44H0z" fill="#bfe0c6" />
        <path d="M0 76l40-20 34 18 30-14 48 20v16H0z" fill="#8fcb9b" />
        <path d="M20 96 40 58l20 38zM44 96 62 66l18 30zM76 96l14-24 14 24zM104 96l16-30 16 30z" fill="#3f8f5f" />
        <path d="M40 58l-7 10h14zM62 66l-6 9h12zM90 72l-5 8h10zM120 66l-6 9h12z" fill="#2e7a4d" />
        <rect y="90" width="152" height="6" fill="#6fb37f" />
      </svg>
    </template>
    <template v-else-if="theme === 'senro-ai'">
      <svg viewBox="0 0 152 96" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="senro-ai-cover" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#1890ff" />
            <stop offset="1" stop-color="#13c2c2" />
          </linearGradient>
        </defs>
        <rect width="152" height="96" fill="url(#senro-ai-cover)" />
        <path d="M0 72c26-14 46 8 72-6s52-18 80-4v34H0z" fill="rgba(255,255,255,0.22)" />
        <path d="M0 84c30-12 52 6 78-4s46-12 74-2v18H0z" fill="rgba(255,255,255,0.3)" />
        <g stroke="rgba(255,255,255,0.85)" stroke-width="1.6" fill="none">
          <path d="M34 34h22l10-12h24" />
          <path d="M34 34v16h34" />
        </g>
        <g fill="#ffffff">
          <circle cx="34" cy="34" r="3.4" />
          <circle cx="56" cy="34" r="2.6" />
          <circle cx="90" cy="22" r="2.6" />
          <circle cx="68" cy="50" r="2.6" />
        </g>
      </svg>
    </template>
    <template v-else-if="theme === 'cicada'">
      <svg viewBox="0 0 152 96" preserveAspectRatio="none" aria-hidden="true">
        <rect width="152" height="96" fill="#eef7dd" />
        <circle cx="126" cy="18" r="12" fill="#fbe89a" />
        <circle cx="112" cy="30" r="7" fill="rgba(251,232,154,0.55)" />
        <path d="M-4 14C30 22 58 20 88 34" stroke="#8a9a5b" stroke-width="4" fill="none" stroke-linecap="round" />
        <path d="M40 19c8-6 18-8 26-6-6 6-16 9-26 6z" fill="#5f9e3e" />
        <path d="M62 25c10-4 20-3 26 1-8 4-19 4-26-1z" fill="#74b04c" />
        <path d="M24 21c6-8 14-11 22-10-5 6-14 10-22 10z" fill="#6ca632" />
        <ellipse cx="88" cy="36" rx="7" ry="4.6" fill="#4a5d23" />
        <path d="M88 32c6-6 14-7 18-4-4 5-12 7-18 4z" fill="rgba(255,255,255,0.65)" />
        <path d="M88 36c7-3 15-2 18 1-5 3-13 2-18-1z" fill="rgba(255,255,255,0.5)" />
        <path d="M0 72c24-10 48 6 76-4s52-12 76 0v28H0z" fill="#c8e39a" />
      </svg>
    </template>
    <template v-else-if="theme === 'maple'">
      <svg viewBox="0 0 152 96" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="senro-maple-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fdf1e0" />
            <stop offset="1" stop-color="#f8dcc0" />
          </linearGradient>
        </defs>
        <rect width="152" height="96" fill="url(#senro-maple-sky)" />
        <circle cx="26" cy="20" r="10" fill="#f6c37e" />
        <g fill="#d9532b">
          <path d="M62 30l4 5 6-2-2 6 5 3-5 3 1 6-6-2-4 5-4-5-6 2 1-6-5-3 5-3-2-6 6 2z" />
          <path d="M108 44l3.4 4.2 5-1.6-1.6 5 4.2 2.6-4.2 2.4.8 5-5-1.6-3.4 4.2-3.4-4.2-5 1.6.8-5-4.2-2.4 4.2-2.6-1.6-5 5 1.6z" opacity="0.85" />
        </g>
        <path d="M62 44v8M108 60v7" stroke="#a63f1e" stroke-width="1.6" stroke-linecap="round" />
        <g fill="#e8683a">
          <path d="M36 62l3 3.6 4.4-1.4-1.4 4.4 3.6 2.2-3.6 2 .6 4.4-4.4-1.4-3 3.6-3-3.6-4.4 1.4.6-4.4-3.6-2 3.6-2.2-1.4-4.4 4.4 1.4z" opacity="0.75" />
          <path d="M124 74l3 3.6 4.4-1.4-1.4 4.4 3.6 2.2-3.6 2 .6 4.4-4.4-1.4-3 3.6-3-3.6-4.4 1.4.6-4.4-3.6-2 3.6-2.2-1.4-4.4 4.4 1.4z" opacity="0.65" />
        </g>
        <path d="M0 88c30-8 62 6 90-2s44-8 62 0v10H0z" fill="#f0c9a0" />
      </svg>
    </template>
    <template v-else-if="theme === 'ice'">
      <svg viewBox="0 0 152 96" preserveAspectRatio="none" aria-hidden="true">
        <rect width="152" height="96" fill="#e6f1f9" />
        <g fill="#ffffff" opacity="0.9">
          <circle cx="24" cy="16" r="2" />
          <circle cx="58" cy="10" r="1.6" />
          <circle cx="96" cy="18" r="2.2" />
          <circle cx="132" cy="12" r="1.6" />
          <circle cx="42" cy="30" r="1.6" />
          <circle cx="114" cy="34" r="1.8" />
        </g>
        <path d="M0 96 44 34l30 34 24-24 54 52z" fill="#b9d9ec" />
        <path d="M44 34l-12 16 10 2 8-10 8 12 10-2z" fill="#ffffff" />
        <path d="M98 44l-8 11 7 1 5-7 6 8 8-2z" fill="#f2fafd" />
        <rect y="78" width="152" height="18" fill="#d3e8f4" />
        <path d="M0 82c20-4 40 4 62 0s50-6 90 2v14H0z" fill="#e9f4fb" />
      </svg>
    </template>
    <template v-else>
      <span class="senro-appearance-card__more">敬请期待</span>
    </template>
  </span>
</template>

<script setup lang="ts">
import type { AppearanceMode } from './appearance'

defineOptions({ name: 'SeedAppearanceThemePreview' })

defineProps<{
  /** 预览的外观模式 */
  theme: AppearanceMode | 'pending'
}>()
</script>

<style lang="scss" scoped>
.senro-appearance-card__preview {
  --appearance-card-radius: var(--radius-lg);
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 152 / 96;
  border-radius: var(--appearance-card-radius);
  overflow: hidden;
  border: var(--border-1) solid var(--border);
  z-index: 0;

  .sk {
    z-index: 2;
  }

  svg {
    position: absolute;
    inset: 0;
    z-index: 2;
    width: 100%;
    height: 100%;
  }
}

.sk {
  position: absolute;
  display: block;
  border-radius: 3px;
}

.sk__side {
  left: var(--size-10);
  top: var(--size-12);
  width: 22px;
  height: 52px;
  border-radius: 5px;
}

.sk__title {
  left: var(--size-40);
  top: var(--size-14);
  width: 56px;
  height: 9px;
}

.sk__line {
  left: var(--size-40);
  top: var(--size-32);
  width: 92px;
  height: var(--size-6);
}

.sk__line--short {
  top: 44px;
  width: 64px;
}

.senro-appearance-card__preview--light {
  background: #ffffff;
  border-color: var(--border);
}

.senro-appearance-sk--light {
  background: #e7e7ea;
}

.senro-appearance-card__preview--dark {
  background: #3a3a3c;
  border-color: #2c2c2e;
}

.senro-appearance-sk--dark {
  background: #55555a;
}

.senro-appearance-card__preview--auto {
  background: linear-gradient(90deg, #ffffff 0 50%, #3a3a3c 50% 100%);
}

/* 敬请期待占位预览 */
.senro-appearance-card__preview--pending {
  background: var(--fill);
  border-style: dashed;
}

.sk__title--half {
  width: 26px;
}

.sk__side--half {
  left: calc(50% + var(--size-10));
}

.sk__title--half-r {
  left: calc(50% + var(--size-40));
  background: #55555a;
}

.senro-appearance-card__more {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--disabled-text);
  font-size: var(--fs-14);
}
</style>
