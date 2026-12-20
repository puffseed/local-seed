<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'
import { copyText } from '@/utils/clipboard'

defineOptions({ name: 'QaMessage' })

const props = withDefaults(defineProps<{
  role: 'user' | 'assistant'
  content: string
  streaming?: boolean
}>(), { streaming: false })

const emit = defineEmits<{ copy: [] }>()

const html = computed(() => renderMarkdown(props.content))

async function handleCopy() {
  if (await copyText(props.content)) emit('copy')
}
</script>

<template>
  <div class="qa-message" :class="`qa-message--${role}`">
    <div class="qa-message__avatar" aria-hidden="true">
      <svg v-if="role === 'assistant'" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z" /><path d="m19 15 .8 1.8L21.6 17.6l-1.8.8L19 20.2l-.8-1.8-1.8-.8 1.8-.8z" /></svg>
      <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
    </div>
    <div class="qa-message__main">
      <div class="qa-message__role">{{ role === 'assistant' ? 'AI 助手' : '我' }}</div>
      <div v-if="role === 'user'" class="qa-message__user-text">{{ content }}</div>
      <div v-else class="qa-message__markdown" v-html="html" />
      <span v-if="streaming" class="qa-message__cursor" aria-label="生成中" />
      <button
        v-if="role === 'assistant' && content && !streaming"
        type="button"
        class="qa-message__copy"
        aria-label="复制回答"
        @click="handleCopy"
      >
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
        复制
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.qa-message {
  display: flex;
  gap: var(--size-12);
  padding: var(--size-12) 0;
}

.qa-message__avatar {
  flex: none;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background: var(--primary-bg);
  color: var(--primary);
}

.qa-message--user .qa-message__avatar {
  background: var(--surface-hover, var(--bg));
  color: var(--secondary-text);
}

.qa-message__main {
  flex: 1;
  min-width: 0;
}

.qa-message__role {
  margin-bottom: var(--size-4);
  color: var(--secondary-text);
  font-size: var(--fs-12);
  line-height: var(--lh-20);
}

.qa-message__user-text {
  color: var(--title);
  font-size: var(--fs-14);
  line-height: var(--lh-24);
  white-space: pre-wrap;
  word-break: break-word;
}

.qa-message__markdown {
  color: var(--main-text);
  font-size: var(--fs-14);
  line-height: var(--lh-24);
  word-break: break-word;

  :deep(.qa-p) { margin: 0 0 var(--size-8); }
  :deep(.qa-h) { margin: var(--size-12) 0 var(--size-6); color: var(--title); font-weight: 600; }
  :deep(.qa-list) { margin: 0 0 var(--size-8); padding-left: var(--size-24); }
  :deep(.qa-quote) { margin: 0 0 var(--size-8); padding-left: var(--size-12); border-left: 3px solid var(--primary-border); color: var(--secondary-text); }
  :deep(.qa-code) { padding: 1px 5px; border-radius: 4px; background: var(--surface-hover, var(--bg)); font-family: ui-monospace, Consolas, monospace; font-size: 0.92em; }
  :deep(.qa-pre) { margin: 0 0 var(--size-8); padding: var(--size-12); overflow-x: auto; border-radius: var(--radius-sm); background: var(--surface-hover, var(--bg)); }
  :deep(.qa-pre code) { font-family: ui-monospace, Consolas, monospace; font-size: 0.92em; }
}

.qa-message__cursor {
  display: inline-block;
  width: 6px;
  height: 14px;
  margin-left: 3px;
  vertical-align: -2px;
  background: var(--primary);
  animation: qa-blink 1s step-end infinite;
}

@keyframes qa-blink { 50% { opacity: 0; } }

.qa-message__copy {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: var(--size-4);
  padding: 2px 6px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--secondary-text);
  font-size: var(--fs-12);
  cursor: pointer;

  &:hover { color: var(--primary); background: var(--primary-bg); }
}
</style>
