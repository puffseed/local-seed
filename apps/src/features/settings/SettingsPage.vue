<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { formatError, getClient } from '../../api/client';

const settings = ref<Record<string, unknown>>({});
const policy = ref<Record<string, unknown>>({});
const audit = ref<Array<Record<string, unknown>>>([]);
const error = ref<string | null>(null);

async function refresh() {
  const client = await getClient();
  settings.value = await client.get('/api/v1/settings');
  policy.value = await client.get('/api/v1/security/policy');
  audit.value = (await client.get<{ items: Array<Record<string, unknown>> }>('/api/v1/security/audit')).items;
}

async function toggleTheme() {
  const next = settings.value.theme === 'dark' ? 'light' : 'dark';
  const client = await getClient();
  settings.value = await client.patch('/api/v1/settings', { theme: next });
  document.documentElement.dataset.theme = next;
}

onMounted(() => {
  refresh().catch((e) => {
    error.value = formatError(e);
  });
});
</script>

<template>
  <section class="panel">
    <h1>设置与审计</h1>
    <p v-if="error" class="err">{{ error }}</p>
    <button class="btn" @click="toggleTheme">切换主题</button>
    <h2>策略</h2>
    <pre>{{ JSON.stringify(policy, null, 2) }}</pre>
    <h2>最近审计</h2>
    <ul>
      <li v-for="row in audit" :key="String(row.id)">{{ row.at }} · {{ row.event }} · {{ row.decision }}</li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
h1 { margin: 0 0 $space-3; font-size: 18px; }
.btn { padding: $space-2 $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; }
pre, li { user-select: text; }
.err { color: var(--ls-danger); }
</style>
