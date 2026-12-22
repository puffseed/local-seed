<!--
  业务说明：首页 Hero 区（参考 LocalOrator HomeHero 信息架构，内容按 LocalSeed 底座定位改写）
  - 主标题 + 定位副标 + 双 CTA：开始体验（进工作台）/ 查看厂商配置（进厂商管理）
  - 三枚特性徽章：一套内核双端运行 / 密钥不出本机 / 本地离线可用
-->
<script setup lang="ts">
defineOptions({ name: 'LocalSeedHomeHero' })

const emit = defineEmits<{
  start: []
  providers: []
}>()
</script>

<template>
  <section class="ls-hero">
    <div class="ls-hero__inner">
      <p class="ls-hero__eyebrow">普菲森德开源 · LocalSeed</p>
      <h1 class="ls-hero__title">本机种下，长出生态</h1>
      <p class="ls-hero__subtitle">
        一套 local-first 的 AI 应用底座：多厂商大模型接入、本地离线推理、知识库 RAG、密钥安全托管，
        封装成标准化模块——上层应用只写业务界面，内核能力开箱即用。
      </p>
      <div class="ls-hero__actions">
        <SeedButton type="primary" size="large" @click="emit('start')">开始体验</SeedButton>
        <SeedButton type="secondary" size="large" @click="emit('providers')">前往厂商配置</SeedButton>
      </div>
      <ul class="ls-hero__badges">
        <li>一套内核 · 双端运行</li>
        <li>密钥不出本机</li>
        <li>本地离线可用</li>
      </ul>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.ls-hero {
  padding: var(--size-48) var(--size-20) var(--size-40);
  text-align: center;

  &__inner {
    max-width: 760px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--size-16);
  }

  &__eyebrow {
    color: var(--primary);
    font-size: var(--fs-12);
    line-height: var(--lh-20);
    letter-spacing: 0.08em;
  }

  &__title {
    color: var(--title);
    font-size: var(--fs-36, 36px);
    line-height: 1.2;
    margin: 0;
  }

  &__subtitle {
    color: var(--secondary-text);
    font-size: var(--fs-14);
    line-height: var(--lh-24);
    margin: 0;
    max-width: 640px;
  }

  &__actions {
    display: flex;
    gap: var(--size-12);
    flex-wrap: wrap;
    justify-content: center;
  }

  &__badges {
    display: flex;
    gap: var(--size-12);
    flex-wrap: wrap;
    justify-content: center;
    padding: 0;
    margin: var(--size-8) 0 0;
    list-style: none;

    li {
      padding: var(--size-6) var(--size-12);
      border-radius: var(--size-999, 999px);
      background: var(--primary-bg);
      color: var(--primary);
      font-size: var(--fs-12);
      line-height: var(--lh-20);
    }
  }
}
</style>
