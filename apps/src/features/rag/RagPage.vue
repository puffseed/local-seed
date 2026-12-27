<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { open } from '@tauri-apps/plugin-dialog';
import { formatError, getClient } from '../../api/client';

interface Col { collection_id: string; name: string }
interface Hit { chunk_id: string; doc_name: string; page: number | null; snippet?: string; text?: string }

const cols = ref<Col[]>([]);
const current = ref<string | null>(null);
const query = ref('');
const hits = ref<Hit[]>([]);
const error = ref<string | null>(null);

async function refresh() {
  const client = await getClient();
  cols.value = (await client.get<{ items: Col[] }>('/api/v1/collections')).items;
}

async function create() {
  const client = await getClient();
  const created = await client.post<{ collection_id: string }>('/api/v1/collections', { name: '新知识库' });
  await refresh();
  current.value = created.collection_id;
}

async function ingest() {
  if (!current.value) return;
  const selected = await open({ multiple: true });
  if (!selected) return;
  const paths = Array.isArray(selected) ? selected : [selected];
  try {
    const client = await getClient();
    await client.post(`/api/v1/collections/${current.value}/documents`, { paths });
  } catch (e) {
    error.value = formatError(e);
  }
}

async function search() {
  if (!current.value || !query.value.trim()) return;
  try {
    const client = await getClient();
    const data = await client.collections.search(current.value, { query: query.value, mode: 'keyword' });
    hits.value = data.hits;
  } catch (e) {
    error.value = formatError(e);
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
      <h1>知识库</h1>
      <button class="btn" @click="create">新建</button>
    </header>
    <p class="hint">当前里程碑支持 TXT / MD / CSV / HTML / 代码文本的关键词检索。导出不含向量。</p>
    <div class="row">
      <button v-for="c in cols" :key="c.collection_id" class="btn" @click="current = c.collection_id">{{ c.name }}</button>
    </div>
    <div class="row">
      <button class="btn" :disabled="!current" @click="ingest">导入文档</button>
      <input v-model="query" placeholder="检索关键词" />
      <button class="btn" :disabled="!current" @click="search">检索</button>
    </div>
    <p v-if="error" class="err">{{ error }}</p>
    <article v-for="h in hits" :key="h.chunk_id" class="hit">
      <strong>{{ h.doc_name }} · p{{ h.page ?? '-' }}</strong>
      <p>{{ h.snippet || h.text }}</p>
    </article>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
header, .row { display: flex; gap: $space-2; align-items: center; margin-bottom: $space-3; }
h1 { margin: 0; font-size: 18px; flex: 1; }
input { flex: 1; padding: $space-2; border: 1px solid var(--ls-border); border-radius: $radius-md; user-select: text; }
.btn { padding: $space-2 $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; background: var(--ls-bg); }
.hit { padding: $space-2 0; border-top: 1px solid var(--ls-border); user-select: text; }
.hint { color: var(--ls-text-tertiary); font-size: 12px; }
.err { color: var(--ls-danger); }
</style>
