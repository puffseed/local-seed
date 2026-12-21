<!--
  业务说明：coding-ui · 概念元素【时间】（可选装饰件）
  - ⚠️ 可选模块：时间云卡（悬停展开 + 旋转云朵 + 天气图标放大）；跨项目可按需引入
  - 不承载表单 / 列表语义；纯展示与点击回调
  - 字段：day=星期；date=日期；time=时刻
  - 图标：icon 传阿里 iconfont 类名；#icon 插槽传内联 SVG（插槽优先）；皆无时内置太阳 SVG
  - 外观接入：强调色 / 天空底 / 前景板全部经组件 Token 取自主题 Token
    （--primary / --surface / --fill / --title / --dur-*），浅色 / 深色 / 特色主题自动换肤
  - 动效：云朵旋转尊重 prefers-reduced-motion

  ========== 使用示例 ==========
  <SeedTime day="星期一" date="2026-12-14" time="20:54" @action="go" />
  <SeedTime day="星期一" date="2026-12-14" time="20:54" icon="icon-taiyang" />
  <SeedTime day="星期一" date="2026-12-14" time="20:54">
    <template #icon>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.44" aria-hidden="true">…</svg>
    </template>
  </SeedTime>
-->
<script setup lang="ts">
defineOptions({ name: 'SeedTime' })

withDefaults(
  defineProps<{
    /** 星期文案 */
    day?: string
    /** 日期文案 */
    date?: string
    /** 时刻文案（如 20:54） */
    time?: string
    /**
     * 天气图标 · 阿里 iconfont 类名
     * 与 #icon 二选一，插槽优先；业务仓须已引入对应 iconfont 样式
     */
    icon?: string
  }>(),
  {
    day: '',
    date: '',
    time: '',
    icon: '',
  },
)

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div class="senro-time" role="button" tabindex="0" @click="emit('action')" @keydown.enter.prevent="emit('action')">
    <div class="senro-time__front" aria-hidden="true" />
    <div class="senro-time__back" aria-hidden="true">
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <path
          fill="currentColor"
          d="M39.1,-11.5C46.9,11.5,47,38.1,34.9,46.6C22.8,55.1,-1.6,45.4,-16.5,32.3C-31.3,19.2,-36.8,2.8,-32.4,-15.3C-28.1,-33.4,-14.1,-53,0.8,-53.3C15.6,-53.5,31.2,-34.4,39.1,-11.5Z"
          transform="translate(100 100)"
        />
      </svg>
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <path
          fill="currentColor"
          d="M39.1,-11.5C46.9,11.5,47,38.1,34.9,46.6C22.8,55.1,-1.6,45.4,-16.5,32.3C-31.3,19.2,-36.8,2.8,-32.4,-15.3C-28.1,-33.4,-14.1,-53,0.8,-53.3C15.6,-53.5,31.2,-34.4,39.1,-11.5Z"
          transform="translate(100 100)"
        />
      </svg>
    </div>

    <p class="senro-time__day">
      <slot name="day">{{ day }}</slot>
    </p>
    <p v-if="date || $slots.date" class="senro-time__date">
      <slot name="date">{{ date }}</slot>
    </p>
    <p v-if="time || $slots.time" class="senro-time__hour">
      <slot name="time">{{ time }}</slot>
    </p>

    <div class="senro-time__icon" aria-hidden="true">
      <slot name="icon">
        <i v-if="icon" class="iconfont" :class="icon" />
        <svg v-else viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M8 22H16" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M5 19H19" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M2 16H22" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" stroke-linejoin="round" />
          <path
            d="M12 6C8.68629 6 6 8.68629 6 12C6 13.5217 6.56645 14.911 7.5 15.9687H16.5C17.4335 14.911 18 13.5217 18 12C18 8.68629 15.3137 6 12 6Z"
            stroke="currentColor"
            stroke-width="1.44"
          />
          <path d="M12 2V3" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" />
          <path d="M22 12L21 12" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" />
          <path d="M3 12L2 12" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" />
          <path d="M19.0708 4.92969L18.678 5.32252" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" />
          <path d="M5.32178 5.32227L4.92894 4.92943" stroke="currentColor" stroke-width="1.44" stroke-linecap="round" />
        </svg>
      </slot>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
