<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { open } from '@tauri-apps/plugin-dialog';
import { formatError, getClient, getRuntime } from '../../api/client';

interface PluginItem {
  plugin_id: string;
  name: string;
  version: string;
  state: string;
}

const items = ref<PluginItem[]>([]);
const error = ref<string | null>(null);
const frameSrc = ref<string | null>(null);
const active = ref<string | null>(null);

async function refresh() {
  const client = await getClient();
  items.value = (await client.get<{ items: PluginItem[] }>('/api/v1/plugins')).items;
}

async function install() {
  error.value = null;
  const selected = await open({ directory: true, multiple: false });
  if (!selected || Array.isArray(selected)) return;
  try {
    const client = await getClient();
    await client.post('/api/v1/plugins/install', { path: selected, accept_permissions: true });
    await refresh();
  } catch (e) {
    error.value = formatError(e);
  }
}

async function enable(id: string) {
  try {
    const client = await getClient();
    await client.post(`/api/v1/plugins/${id}/enable`, {});
    await refresh();
    await openUi(id);
  } catch (e) {
    error.value = formatError(e);
  }
}

async function openUi(id: string) {
  const client = await getClient();
  const rt = await getRuntime();
  const ui = await client.get<{ html: string }>(`/api/v1/plugins/${id}/ui`);
  const injected = ui.html.replace(
    '<head>',
    `<head><script>window.__LOCALSEED__=${JSON.stringify({
      pluginId: id,
      baseUrl: rt.base_url,
      token: rt.token,
      theme: 'light',
    })};<\/script>`,
  );
  frameSrc.value = URL.createObjectURL(new Blob([injected], { type: 'text/html' }));
  active.value = id;
}

onMounted(() => {
  refresh().catch((e) => {
    error.value = formatError(e);
  });
});
</script>

<template>
  <section class="panel">
    <header>
      <h1>插件</h1>
      <button class="btn" @click="install">安装目录</button>
    </header>
    <p class="hint">开发模式可直接安装 `examples/plugin-hello`。未签名插件会标记来源未验证。</p>
    <p v-if="error" class="err">{{ error }}</p>
    <article v-for="p in items" :key="p.plugin_id" class="row">
      <div>
        <strong>{{ p.name }}</strong>
        <span>{{ p.version }} · {{ p.state }}</span>
      </div>
      <button class="btn" @click="enable(p.plugin_id)">启用并打开</button>
    </article>
    <iframe v-if="frameSrc" class="frame" :src="frameSrc" title="plugin-ui" />
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
header, .row { display: flex; justify-content: space-between; align-items: center; gap: $space-3; }
h1 { margin: 0; font-size: 18px; }
.row { padding: $space-2 0; border-top: 1px solid var(--ls-border); }
.btn { padding: $space-2 $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; background: var(--ls-bg); }
.hint { color: var(--ls-text-tertiary); font-size: 12px; }
.err { color: var(--ls-danger); }
.frame { width: 100%; min-height: 360px; margin-top: $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; background: #fff; }
</style>
