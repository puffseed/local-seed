<script setup lang="ts">
import { computed, ref } from 'vue'
import { useChat } from '@local-seed/composables'

defineOptions({ name: 'LocalSeedChatPane' })

const { store, handleSend, handleAbort, handleNewSession, handleOpenSession } = useChat()
const draft = ref('')

const visibleMessages = computed(() => {
  const items = [...store.value.messages]
  if (store.value.streaming && store.value.streamingText) {
    items.push({
      id: 'streaming',
      sessionId: store.value.activeSessionId ?? '',
      role: 'assistant',
      content: store.value.streamingText,
      status: 'streaming',
      createdAt: Date.now(),
    })
  }
  return items
})

async function handleSubmit() {
  const text = draft.value
  draft.value = ''
  await handleSend(text)
}
</script>

<template>
  <section class="ls-chat">
    <aside class="ls-chat__sessions">
      <button type="button" class="ls-chat__new" @click="handleNewSession">新会话</button>
      <button
        v-for="session in store.sessions"
        :key="session.id"
        type="button"
        class="ls-chat__session"
        :class="{ 'ls-chat__session--active': session.id === store.activeSessionId }"
        @click="handleOpenSession(session.id)"
      >
        {{ session.title }}
      </button>
    </aside>
    <div class="ls-chat__main">
      <div class="ls-chat__list">
        <article v-for="msg in visibleMessages" :key="msg.id" class="ls-chat__bubble" :data-role="msg.role">
          <header>{{ msg.role === 'user' ? '我' : '助手' }}</header>
          <p>{{ msg.content }}</p>
        </article>
        <p v-if="!visibleMessages.length" class="ls-chat__empty">从下方输入开始一段对话。当前骨架默认走模拟传输，不读取明文密钥。</p>
      </div>
      <p v-if="store.error" class="ls-chat__error">{{ store.error }}</p>
      <form class="ls-chat__composer" @submit.prevent="handleSubmit">
        <textarea v-model="draft" rows="3" placeholder="输入消息，Enter 发送请点发送按钮" />
        <div class="ls-chat__actions">
          <button v-if="store.streaming" type="button" @click="handleAbort">停止生成</button>
          <button type="submit" :disabled="store.streaming">发送</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.ls-chat {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: var(--size-16);
  min-height: calc(100vh - 40px);

  &__sessions,
  &__main,
  &__composer {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
  }

  &__sessions {
    padding: var(--size-12);
    display: flex;
    flex-direction: column;
    gap: var(--size-8);
  }

  &__new,
  &__session,
  &__actions button {
    border: 1px solid var(--border);
    background: var(--surface-secondary);
    color: var(--title);
    border-radius: var(--size-8);
    padding: var(--size-8) var(--size-10);
    cursor: pointer;
    text-align: left;
  }

  &__session--active {
    border-color: var(--primary-border);
    background: var(--primary-bg);
    color: var(--primary);
  }

  &__main {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  &__list {
    flex: 1;
    overflow: auto;
    padding: var(--size-16);
    display: flex;
    flex-direction: column;
    gap: var(--size-12);
  }

  &__bubble {
    max-width: 80%;
    padding: var(--size-10) var(--size-12);
    border-radius: var(--size-12);
    background: var(--surface-secondary);

    header {
      color: var(--secondary-text);
      font-size: var(--fs-12);
      line-height: var(--lh-20);
      margin-bottom: var(--size-4);
    }

    p {
      margin: 0;
      color: var(--title);
      font-size: var(--fs-14);
      line-height: var(--lh-22);
      white-space: pre-wrap;
    }

    &[data-role='user'] {
      align-self: flex-end;
      background: var(--primary-bg);
    }
  }

  &__empty,
  &__error {
    color: var(--secondary-text);
    font-size: var(--fs-14);
    line-height: var(--lh-22);
  }

  &__error {
    color: var(--error);
    padding: 0 var(--size-16);
  }

  &__composer {
    margin: var(--size-12);
    padding: var(--size-12);
    display: flex;
    flex-direction: column;
    gap: var(--size-8);

    textarea {
      width: 100%;
      resize: vertical;
      border: 1px solid var(--border);
      border-radius: var(--size-8);
      padding: var(--size-8);
      background: var(--bg);
      color: var(--title);
      font-size: var(--fs-14);
      line-height: var(--lh-22);
    }
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--size-8);
  }
}
</style>
