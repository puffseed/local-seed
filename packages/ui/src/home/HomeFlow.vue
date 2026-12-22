<!--
  业务说明：首页使用流程区（参考 LocalOrator HomeFlow 步骤结构）
  - 四步：安装底座 → 配置厂商 → 选择模型 → 开始对话
-->
<script setup lang="ts">
defineOptions({ name: 'LocalSeedHomeFlow' })

const steps = [
  { step: '01', title: '安装底座', desc: '下载桌面客户端，或直接使用网页端——同一套内核，能力自动裁剪。' },
  { step: '02', title: '配置厂商', desc: '在工作台「厂商管理」填入 API Key，连通性检测一键完成。' },
  { step: '03', title: '选择模型', desc: '在线厂商模型与本地 Ollama 模型分区展示，会话可绑定默认模型。' },
  { step: '04', title: '开始对话', desc: '流式渲染、多会话管理、上下文自动裁剪，日常与工作分开推进。' },
]
</script>

<template>
  <section class="ls-flow">
    <h2 class="ls-section-title">使用流程</h2>
    <ol class="ls-flow__steps">
      <li v-for="item in steps" :key="item.step" class="ls-flow__step">
        <span class="ls-flow__num">{{ item.step }}</span>
        <h3>{{ item.title }}</h3>
        <p>{{ item.desc }}</p>
      </li>
    </ol>
  </section>
</template>

<style lang="scss" scoped>
.ls-flow {
  padding: var(--size-32) var(--size-20);

  &__steps {
    max-width: 960px;
    margin: 0 auto;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: var(--size-16);
  }

  &__step {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
    padding: var(--size-20);

    h3 {
      margin: var(--size-8) 0;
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

  &__num {
    display: inline-block;
    padding: var(--size-4) var(--size-10);
    border-radius: var(--size-8);
    background: var(--primary-bg);
    color: var(--primary);
    font-size: var(--fs-12);
    line-height: var(--lh-20);
  }
}
</style>
