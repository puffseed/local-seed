<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { open } from '@tauri-apps/plugin-dialog';
import { formatError, getClient } from '../../api/client';

interface ModelItem {
  model_id: string;
  name: string;
  quant?: string;
  context_length?: number;
  status: string;
  path: string;
}

const items = ref<ModelItem[]>([]);
const error = ref<string | null>(null);
const busy = ref(false);

async function refresh() {
  const client = await getClient();
  const page = await client.get<{ items: ModelItem[] }>('/api/v1/models');
  items.value = page.items;
}

async function importModel() {
  error.value = null;
  const selected = await open({ multiple: false, filters: [{ name: 'GGUF', extensions: ['gguf'] }] });
  if (!selected || Array.isArray(selected)) return;
  busy.value = true;
  try {
    const client = await getClient();
    await client.post('/api/v1/models/import', { path: selected, mode: 'link' });
    await refresh();
  } catch (e) {
    error.value = formatError(e);
  } finally {
    busy.value = false;
  }
}

async function load(id: string) {
  busy.value = true;
  error.value = null;
  try {
    const client = await getClient();
    await client.post(`/api/v1/models/${id}/load`, { gpu_layers: 'auto', context_length: 8192 });
    await refresh();
  } catch (e) {
    error.value = formatError(e);
  } finally {
    busy.value = false;
  }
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
      <h1>模型库</h1>
      <button class="btn" :disabled="busy" @click="importModel">导入 GGUF</button>
    </header>
    <p class="hint">默认登记原路径（link），不复制大文件。加载时会拉起 llama-server。</p>
    <p v-if="error" class="err">{{ error }}</p>
    <table>
      <thead><tr><th>名称</th><th>量化</th><th>上下文</th><th>状态</th><th></th></tr></thead>
      <tbody>
        <tr v-for="m in items" :key="m.model_id">
          <td>{{ m.name }}</td>
          <td>{{ m.quant ?? '—' }}</td>
          <td>{{ m.context_length ?? '—' }}</td>
          <td>{{ m.status }}</td>
          <td><button class="btn" :disabled="busy" @click="load(m.model_id)">加载</button></td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
header { display: flex; justify-content: space-between; align-items: center; }
h1 { margin: 0; font-size: 18px; }
table { width: 100%; border-collapse: collapse; margin-top: $space-3; }
th, td { text-align: left; padding: $space-2; border-bottom: 1px solid var(--ls-border); }
.btn { padding: $space-2 $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; background: var(--ls-bg); }
.hint, .err { font-size: 12px; }
.err { color: var(--ls-danger); }
.hint { color: var(--ls-text-tertiary); }
</style>
