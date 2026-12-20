<!--
  业务说明：coding-ui · 【SectionTitle 章节标题】目录入口
  - 经典族（本文件）：classic 左竖线 / ears 居中双耳 / underline 居中横线
  - 精美套件：Exquisite.vue（后续新增套件同目录增文件，在此按 type 挂载）
  - 分类 level：1/2/3；位置 align：left/center/right；字号 20/16/14
  - spacing：默认 true 带块级底边距；行内传 false

  ========== 使用示例 ==========
  <SeedSectionTitle title="基本信息" />
  <SeedSectionTitle type="ears" title="软件技能" />
  <SeedSectionTitle type="underline" title="应用特性" subtitle="开箱即用…" />
  <SeedSectionTitle type="exquisite" :level="1" title="主要界面" subtitle="MAIN INTERFACE" index="02" />
-->
<script lang="ts">
export type { SectionTitleAlign, SectionTitleLevel, SectionTitleType } from './types'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { SectionTitleAlign, SectionTitleLevel, SectionTitleType } from './types'
import Exquisite from './Exquisite.vue'

defineOptions({ name: 'SeedSectionTitle' })


const props = withDefaults(
  defineProps<{
    /** 主标题 */
    title: string
    /** 标题类型：classic / ears / underline / exquisite */
    type?: SectionTitleType
    /** 标题分类：1 一级（缺省）/ 2 二级 / 3 三级 */
    level?: SectionTitleLevel
    /** 显示位置：left / center / right；ears/underline 强制居中 */
    align?: SectionTitleAlign
    /** 副标题 */
    subtitle?: string
    /** 精美一级序号水印 */
    index?: string | number
    /** 是否启用块级底边距 */
    spacing?: boolean
  }>(),
  {
    type: 'classic',
    level: 1,
    align: 'left',
    spacing: true,
  },
)

const isSuite = computed(() => props.type === 'exquisite')
const isEars = computed(() => props.type === 'ears')
const isUnderline = computed(() => props.type === 'underline')
</script>

<template>
  <!-- 套件：委托独立模块（仅占位外壳的 spacing） -->
  <div
    v-if="isSuite"
    class="senro-section-title senro-section-title--suite"
    :class="{ 'senro-section-title--spaced': spacing }"
  >
    <Exquisite
      v-if="type === 'exquisite'"
      :title="title"
      :level="level"
      :align="align"
      :subtitle="subtitle"
      :index="index"
    />
    <!-- 后续套件：v-else-if="type === 'xxx'" → <Xxx ... /> -->
  </div>

  <!-- 经典族：classic / ears / underline -->
  <div
    v-else
    class="senro-section-title"
    :class="[
      `senro-section-title--${type}`,
      `senro-section-title--l${level}`,
      isEars || isUnderline ? 'senro-section-title--center' : `senro-section-title--${align}`,
      { 'senro-section-title--spaced': spacing },
    ]"
  >
    <!-- ears 双耳 -->
    <template v-if="isEars">
      <span class="senro-section-title__ear senro-section-title__ear--left" aria-hidden="true">
        <span class="senro-section-title__ear-line" />
        <span class="senro-section-title__ear-jewel" />
      </span>
      <span class="senro-section-title__text">{{ title }}</span>
      <span v-if="subtitle" class="senro-section-title__subtitle">{{ subtitle }}</span>
      <span class="senro-section-title__ear senro-section-title__ear--right" aria-hidden="true">
        <span class="senro-section-title__ear-jewel" />
        <span class="senro-section-title__ear-line" />
      </span>
    </template>

    <!-- underline 居中横线 -->
    <template v-else-if="isUnderline">
      <span class="senro-section-title__text">{{ title }}</span>
      <span class="senro-section-title__rule" aria-hidden="true" />
      <span v-if="subtitle" class="senro-section-title__subtitle">{{ subtitle }}</span>
    </template>

    <!-- classic 左竖线 -->
    <template v-else>
      <span class="senro-section-title__bar" aria-hidden="true" />
      <span class="senro-section-title__text">{{ title }}</span>
      <span v-if="subtitle" class="senro-section-title__subtitle">{{ subtitle }}</span>
    </template>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
