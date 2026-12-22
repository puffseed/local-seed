<!--
  业务说明：首页核心能力区（参考 LocalOrator HomeFeatures 网格结构）
  - 四张能力卡：多厂商接入 / 双端同核 / 密钥安全 / 本地离线（桌面端）
-->
<script setup lang="ts">
defineOptions({ name: 'LocalSeedHomeFeatures' })

const features = [
  {
    title: '多厂商接入',
    desc: 'OpenAI 兼容协议为标准协议，DeepSeek / 通义 / 智谱 / 火山方舟等差异由适配器吸收，配置化新增厂商。',
  },
  {
    title: '双端同核',
    desc: '纯 TS 业务内核同时驱动桌面端与网页端，能力由运行时探测上报，双端行为契约测试保证一致。',
  },
  {
    title: '密钥安全',
    desc: '桌面端密钥进 OS 凭据库，前端永远拿不到明文；网页端经 Gateway 服务端加密中转。',
  },
  {
    title: '本地离线',
    desc: '桌面端集成 Ollama 本地推理与本地 RAG，断网完整可用，支持硬离线模式物理禁网。',
  },
]
</script>

<template>
  <section class="ls-features">
    <h2 class="ls-section-title">核心能力</h2>
    <div class="ls-features__grid">
      <article v-for="item in features" :key="item.title" class="ls-features__card">
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </article>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.ls-features {
  padding: var(--size-32) var(--size-20);

  &__grid {
    max-width: 960px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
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
