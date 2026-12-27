<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { formatError, getClient } from '../../api/client';

const agents = ref<Array<{ agent_id: string; name: string }>>([]);
const tools = ref<Array<{ name: string; title?: string; enabled: boolean }>>([]);
const error = ref<string | null>(null);
const toolOut = ref('');

async function refresh() {
  const client = await getClient();
  agents.value = (await client.get<{ items: Array<{ agent_id: string; name: string }> }>('/api/v1/agents')).items;
  tools.value = (await client.get<{ items: Array<{ name: string; title?: string; enabled: boolean }> }>('/api/v1/tools')).items;
}

async function create() {
  const client = await getClient();
  await client.post('/api/v1/agents', { name: '默认助手', tools: tools.value.map((t) => t.name) });
  await refresh();
}

async function invoke(name: string) {
  try {
    const client = await getClient();
    const data = await client.post<{ result: unknown }>(`/api/v1/tools/${name}/invoke`, {
      args: name === 'calc.eval' ? { expr: '1+2*3' } : { text: 'LocalSeed' },
    });
    toolOut.value = JSON.stringify(data.result, null, 2);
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
      <h1>Agent 与工具</h1>
      <button class="btn" @click="create">新建 Agent</button>
    </header>
    <p class="hint">高风险工具默认走审批。当前可直接调用内置工具与已启用插件工具。</p>
    <p v-if="error" class="err">{{ error }}</p>
    <h2>Agent</h2>
    <ul><li v-for="a in agents" :key="a.agent_id">{{ a.name }}</li></ul>
    <h2>工具</h2>
    <div class="row">
      <button v-for="t in tools" :key="t.name" class="btn" @click="invoke(t.name)">{{ t.title || t.name }}</button>
    </div>
    <pre v-if="toolOut">{{ toolOut }}</pre>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
header, .row { display: flex; gap: $space-2; align-items: center; flex-wrap: wrap; }
h1 { margin: 0; font-size: 18px; flex: 1; }
.btn { padding: $space-2 $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; background: var(--ls-bg); }
.hint { color: var(--ls-text-tertiary); font-size: 12px; }
.err { color: var(--ls-danger); }
pre { user-select: text; background: var(--ls-bg-subtle); padding: $space-3; }
</style>
