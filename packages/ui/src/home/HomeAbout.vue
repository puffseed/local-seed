<!--
  业务说明：首页关于区（参考 LocalOrator HomeAbout 结构）
  - 底座定位说明 + 生态理念 + 文档入口
-->
<script setup lang="ts">
defineOptions({ name: 'LocalSeedHomeAbout' })

const emit = defineEmits<{
  start: []
}>()
</script>

<template>
  <section class="ls-about">
    <h2 class="ls-section-title">关于 LocalSeed</h2>
    <div class="ls-about__panel">
      <p>
        LocalSeed 是普菲森德开源（senro）生态的 AI 应用底座：底座本身不长成一个完整产品，
        它被播在每一台机器上，长出后续的一个个 AI 应用。模型、密钥、文档、对话都在本机，
        出网只在用户明确选择的厂商请求上发生。
      </p>
      <p>
        前端以 npm 包发布、Rust 侧以独立 crate 发布，上层应用「只引用、不复制」——
        这是底座价值的核心。
      </p>
      <SeedButton type="primary" @click="emit('start')">进入工作台</SeedButton>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.ls-about {
  padding: var(--size-32) var(--size-20) var(--size-48);

  &__panel {
    max-width: 720px;
    margin: 0 auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
    padding: var(--size-24);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--size-12);

    p {
      margin: 0;
      color: var(--secondary-text);
      font-size: var(--fs-14);
      line-height: var(--lh-24);
    }
  }
}
</style>
