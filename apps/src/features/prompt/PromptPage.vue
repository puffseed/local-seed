<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { formatError, getClient } from '../../api/client';

const items = ref<Array<{ prompt_id: string; name: string; content: string }>>([]);
const name = ref('会议纪要');
const content = ref('请把以下内容整理成要点：{{text}}');
const error = ref<string | null>(null);

async function refresh() {
  const client = await getClient();
  items.value = (await client.get<{ items: Array<{ prompt_id: string; name: string; content: string }> }>('/api/v1/prompts')).items;
}

async function create() {
  try {
    const client = await getClient();
    await client.post('/api/v1/prompts', { name: name.value, content: content.value });
    await refresh();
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
    <h1>提示词库</h1>
    <input v-model="name" />
    <textarea v-model="content" rows="4" />
    <button class="btn" @click="create">保存</button>
    <p v-if="error" class="err">{{ error }}</p>
    <article v-for="p in items" :key="p.prompt_id">
      <strong>{{ p.name }}</strong>
      <pre>{{ p.content }}</pre>
    </article>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; display: grid; gap: $space-2; }
h1 { margin: 0; font-size: 18px; }
input, textarea { padding: $space-2; border: 1px solid var(--ls-border); border-radius: $radius-md; user-select: text; }
.btn { justify-self: start; padding: $space-2 $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; }
pre { user-select: text; white-space: pre-wrap; }
.err { color: var(--ls-danger); }
</style>
