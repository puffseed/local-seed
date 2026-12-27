<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { formatError, getClient, getRuntime, resetRuntime, type RuntimeInfo } from './api/client';
import type { Capabilities } from '@localseed/shared-types';

const route = useRoute();
const runtime = ref<RuntimeInfo | null>(null);
const caps = ref<Capabilities | null>(null);
const bootError = ref<string | null>(null);
const loading = ref(true);

const nav = [
  { to: '/home', label: '总览' },
  { to: '/chat', label: '对话' },
  { to: '/models', label: '模型' },
  { to: '/rag', label: '知识库' },
  { to: '/agent', label: 'Agent' },
  { to: '/media', label: '多模态' },
  { to: '/prompts', label: '提示词' },
  { to: '/plugins', label: '插件' },
  { to: '/developer', label: '开发者' },
  { to: '/settings', label: '设置' },
];

let unlistenReload: UnlistenFn | null = null;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectGateway() {
  loading.value = true;
  bootError.value = null;
  let lastError: unknown = null;
  for (let i = 0; i < 25; i++) {
    try {
      resetRuntime();
      runtime.value = await getRuntime();
      const client = await getClient();
      caps.value = (await client.capabilities()) as unknown as Capabilities;
      loading.value = false;
      return;
    } catch (e) {
      lastError = e;
      await sleep(200);
    }
  }
  bootError.value = formatError(lastError);
  loading.value = false;
}

onMounted(async () => {
  await connectGateway();
  try {
    unlistenReload = await listen('gateway-reloaded', () => {
      void connectGateway();
    });
  } catch {
    /* 非桌面壳或旧版本不支持事件时忽略 */
  }
});

onUnmounted(() => {
  unlistenReload?.();
});
</script>

<template>
  <div class="shell">
    <aside class="nav">
      <div class="brand">
        <span class="brand__dot" />
        <div>
          <div class="brand__name">LocalSeed</div>
          <div class="brand__tag">本机离线 AI 底座</div>
        </div>
      </div>
      <nav>
        <router-link
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="nav__item"
          :class="{ 'nav__item--active': route.path === item.to }"
        >
          {{ item.label }}
        </router-link>
      </nav>
      <div v-if="runtime" class="endpoint">
        <code>{{ runtime.base_url }}</code>
      </div>
    </aside>
    <main class="main">
      <p v-if="loading" class="state">正在连接本地网关…</p>
      <div v-else-if="bootError" class="state state--error">
        <strong>网关未就绪</strong>
        <p>{{ bootError }}</p>
        <p class="hint">请用 `pnpm dev:tauri` 或三终端开发态启动桌面端，并确认 runtime.json 已生成。</p>
      </div>
      <router-view v-else :key="runtime?.started_at" :caps="caps" :runtime="runtime" />
    </main>
  </div>
</template>

<style scoped lang="scss">
.shell {
  display: grid;
  grid-template-columns: 220px 1fr;
  height: 100%;
}

.nav {
  display: flex;
  flex-direction: column;
  gap: $space-4;
  padding: $space-4;
  border-right: 1px solid var(--ls-border);
  background: var(--ls-bg-subtle);

  nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
}

.brand {
  display: flex;
  gap: $space-2;
  align-items: center;

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: $radius-full;
    background: var(--ls-success);
  }

  &__name {
    font-weight: 600;
  }

  &__tag {
    font-size: 12px;
    color: var(--ls-text-tertiary);
  }
}

.nav__item {
  padding: $space-2 $space-3;
  border-radius: $radius-md;
  color: var(--ls-text-secondary);

  &--active,
  &:hover {
    background: var(--ls-bg-raised);
    color: var(--ls-text);
  }
}

.endpoint {
  margin-top: auto;
  code {
    color: var(--ls-text-tertiary);
    word-break: break-all;
  }
}

.main {
  overflow: auto;
  padding: $space-5;
  @include scrollbar-thin;
}

.state {
  color: var(--ls-text-secondary);

  &--error {
    color: var(--ls-danger);
  }
}

.hint {
  font-size: 12px;
  color: var(--ls-text-tertiary);
}
</style>
