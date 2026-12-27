<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { formatError, getClient, streamChat } from '../../api/client';

interface SessionItem { session_id: string; title: string }
interface MessageItem { message_id: string; role: string; content: string }

const sessions = ref<SessionItem[]>([]);
const current = ref<string | null>(null);
const messages = ref<MessageItem[]>([]);
const input = ref('用一句话解释 LocalSeed 是什么');
const streaming = ref(false);
const error = ref<string | null>(null);
let controller: AbortController | null = null;

async function refresh() {
  const client = await getClient();
  const page = await client.get<{ items: SessionItem[] }>('/api/v1/sessions');
  sessions.value = page.items;
}

async function createSession() {
  const client = await getClient();
  const created = await client.post<{ session_id: string }>('/api/v1/sessions', { title: '新会话' });
  await refresh();
  await openSession(created.session_id);
}

async function openSession(id: string) {
  current.value = id;
  const client = await getClient();
  const page = await client.get<{ items: MessageItem[] }>(`/api/v1/sessions/${id}/messages`);
  messages.value = page.items;
}

async function send() {
  if (!input.value.trim() || streaming.value) return;
  error.value = null;
  if (!current.value) await createSession();
  const sessionId = current.value!;
  const text = input.value;
  messages.value.push({ message_id: 'local-user', role: 'user', content: text });
  input.value = '';
  streaming.value = true;
  controller = new AbortController();
  const assistant: MessageItem = { message_id: 'local-asst', role: 'assistant', content: '' };
  messages.value.push(assistant);
  try {
    const history = messages.value
      .filter((m) => m.content)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
    await streamChat(history, (delta) => {
      assistant.content += delta;
    }, controller.signal);
    const client = await getClient();
    await client.post(`/api/v1/sessions/${sessionId}/messages`, { content: text, stream: false });
    await openSession(sessionId);
  } catch (e) {
    if ((e as Error).name !== 'AbortError') error.value = formatError(e);
  } finally {
    streaming.value = false;
    controller = null;
  }
}

onMounted(() => {
  refresh().catch((e) => {
    error.value = formatError(e);
  });
});
</script>

<template>
  <div class="chat">
    <aside class="chat__list">
      <button class="btn" @click="createSession">新建会话</button>
      <button
        v-for="s in sessions"
        :key="s.session_id"
        class="session"
        :class="{ 'session--on': s.session_id === current }"
        @click="openSession(s.session_id)"
      >
        {{ s.title }}
      </button>
    </aside>
    <section class="chat__main">
      <div class="msgs">
        <article v-for="m in messages" :key="m.message_id + m.content" class="msg">
          <strong>{{ m.role }}</strong>
          <p>{{ m.content }}</p>
        </article>
      </div>
      <textarea v-model="input" rows="3" :disabled="streaming" />
      <div class="actions">
        <button class="btn btn--primary" :disabled="streaming" @click="send">{{ streaming ? '生成中…' : '发送' }}</button>
        <button v-if="streaming" class="btn" @click="controller?.abort()">停止</button>
      </div>
      <p v-if="error" class="err">{{ error }}</p>
    </section>
  </div>
</template>

<style scoped lang="scss">
.chat { display: grid; grid-template-columns: 220px 1fr; gap: $space-4; height: calc(100vh - 48px); }
.chat__list { @include card; padding: $space-3; display: flex; flex-direction: column; gap: $space-2; overflow: auto; }
.session { text-align: left; padding: $space-2; border: 0; background: transparent; border-radius: $radius-md; }
.session--on { background: var(--ls-bg-subtle); }
.chat__main { display: flex; flex-direction: column; gap: $space-3; }
.msgs { flex: 1; overflow: auto; @include card; padding: $space-3; }
.msg p { margin: 4px 0 12px; white-space: pre-wrap; user-select: text; }
textarea { width: 100%; padding: $space-3; border: 1px solid var(--ls-border); border-radius: $radius-md; background: var(--ls-bg); user-select: text; }
.actions { display: flex; gap: $space-2; }
.btn { padding: $space-2 $space-4; border: 1px solid var(--ls-border); border-radius: $radius-md; background: var(--ls-bg); }
.btn--primary { color: #fff; background: var(--ls-brand); border-color: transparent; }
.err { color: var(--ls-danger); }
</style>
