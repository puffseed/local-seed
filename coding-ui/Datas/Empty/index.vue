<!--
  业务说明：coding-ui · 全局【缺省页】组件
  - 能力：暂无数据缺省态（图标插画 + 描述文案 + 附加内容插槽）；loading 加载态（同布局图标位切换为旋转图示）
  - compact 紧凑态：用于表格单元格、卡片内嵌等受限空间
  - 约定：仅展示，不承载业务跳转；附加操作经默认插槽由调用方接管
  - 约定：样式统一走站点 Token，深浅色由语义 Token 自动适配

  ========== 使用示例 ==========
  <SeedEmpty description="暂无作品" />
  <SeedEmpty loading description="回收站加载中…" />
  <SeedEmpty compact loading description="未找到匹配用户" />
  <SeedEmpty description="暂无权限">
    <SeedButton type="primary" size="small" @click="handleCreate">去创建</SeedButton>
  </SeedEmpty>
-->
<script setup lang="ts">
defineOptions({ name: 'SeedEmpty' })

withDefaults(
  defineProps<{
    /** 缺省描述文案 */
    description?: string
    /** 紧凑态（表格单元格 / 卡片内嵌） */
    compact?: boolean
    /** 加载态：图标位切换为主题色旋转图示（文字位仍走 description） */
    loading?: boolean
  }>(),
  {
    description: '暂无数据',
    compact: false,
    loading: false,
  },
)
</script>

<template>
  <div
    class="senro-empty"
    :class="{ 'senro-empty--compact': compact }"
    role="status"
  >
    <!-- 缺省态：盒体插画 -->
    <svg v-if="!loading" class="senro-empty__icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <!-- 外盒体 -->
      <path
        d="M9 19.5 15 9h18l6 10.5V37a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z"
        fill="var(--fill)"
        stroke="var(--separator)"
        stroke-width="1.5"
      />
      <!-- 盒口折线 -->
      <path
        d="M9 24h10l3.2 5h3.6L29 24h10"
        stroke="var(--separator)"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <!-- 点缀圆点 -->
      <circle cx="35" cy="11.5" r="3.5" fill="var(--primary-bg)" stroke="var(--primary-border)" stroke-width="1.5" />
      <circle cx="13" cy="11.5" r="1.5" fill="var(--primary-border)" />
    </svg>

    <!-- 加载态：主题色旋转弧线图示（prefers-reduced-motion 时静态呈现） -->
    <svg v-else class="senro-empty__spinner" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="17" stroke="var(--separator)" stroke-width="3.5" />
      <path
        d="M24 7a17 17 0 0 1 14.7 8.5"
        stroke="var(--primary)"
        stroke-width="3.5"
        stroke-linecap="round"
      />
    </svg>

    <p class="senro-empty__text">{{ description }}</p>
    <div v-if="$slots.default" class="senro-empty__extra">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
