<!--
  业务说明：首页客户端下载区（参考 LocalOrator HomeDesktopDownload；当前 M0 阶段为指引占位）
  - 未接入发版产物前展示本地构建指引；接入 CNB 发版后替换为真实下载按钮
-->
<script setup lang="ts">
import { ref } from 'vue'

defineOptions({ name: 'LocalSeedHomeDownload' })

const copied = ref(false)

async function handleCopy() {
  try {
    await navigator.clipboard.writeText('git clone https://github.com/puffseed/local-seed.git')
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <section class="ls-download">
    <h2 class="ls-section-title">客户端下载</h2>
    <div class="ls-download__panel">
      <p class="ls-download__tip">
        安装包将随 v0.1 发版开放下载。当前可从源码构建桌面端（需 Rust 1.82+ 与 Node 22+）：
      </p>
      <div class="ls-download__cmd">
        <code>git clone https://github.com/puffseed/local-seed.git</code>
        <SeedButton type="secondary" size="small" @click="handleCopy">
          {{ copied ? '已复制' : '复制' }}
        </SeedButton>
      </div>
      <p class="ls-download__hint">构建完成后执行 <code>pnpm dev:desktop</code> 即可进入桌面端开发态。</p>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.ls-download {
  padding: var(--size-32) var(--size-20);

  &__panel {
    max-width: 640px;
    margin: 0 auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
    padding: var(--size-20);
    display: flex;
    flex-direction: column;
    gap: var(--size-12);
  }

  &__tip {
    margin: 0;
    color: var(--main-text);
    font-size: var(--fs-14);
    line-height: var(--lh-22);
  }

  &__cmd {
    display: flex;
    align-items: center;
    gap: var(--size-12);
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--size-8);
    padding: var(--size-10) var(--size-12);

    code {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--primary);
      font-size: var(--fs-13, 13px);
    }
  }

  &__hint {
    margin: 0;
    color: var(--secondary-text);
    font-size: var(--fs-12);
    line-height: var(--lh-20);

    code {
      color: var(--primary);
    }
  }
}
</style>
