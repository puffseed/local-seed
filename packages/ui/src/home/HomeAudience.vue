<!--
  业务说明：首页适用人群区（参考 LocalOrator HomeAudience 结构）
  - 三类人群：生态应用开发者 / 终端用户 / 二次开发者
-->
<script setup lang="ts">
defineOptions({ name: 'LocalSeedHomeAudience' })

const groups = [
  {
    title: '生态应用开发者',
    desc: '拿到 SDK 后一天内跑通多厂商对话 + 本地模型 + RAG，只写业务 UI，底座能力开箱即用。',
  },
  {
    title: '终端用户',
    desc: '装完即用：密钥安全托管、多厂商自由切换、离线也能干活。',
  },
  {
    title: '二次开发者',
    desc: '结构清晰、可插拔：前端按 npm 包复用，Rust 侧按 crate 复用，单模块可独立使用。',
  },
]
</script>

<template>
  <section class="ls-audience">
    <h2 class="ls-section-title">适用人群</h2>
    <div class="ls-audience__grid">
      <article v-for="item in groups" :key="item.title" class="ls-audience__card">
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </article>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.ls-audience {
  padding: var(--size-32) var(--size-20);

  &__grid {
    max-width: 960px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: var(--size-16);
  }

  &__card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
    padding: var(--size-20);

    h3 {
      margin: 0 0 var(--size-8);
      color: var(--title);
      font-size: var(--fs-16);
      line-height: var(--lh-24);
    }

    p {
      margin: 0;
      color: var(--secondary-text);
      font-size: var(--fs-13, 13px);
      line-height: var(--lh-22);
    }
  }
}
</style>
