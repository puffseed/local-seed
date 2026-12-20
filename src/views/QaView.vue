<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import SeedTabs from '@/coding-ui/Navigations/Tabs/index.vue'
import { useToast } from '@/coding-ui/Notices/Toast/index.vue'
import QaSidebar from '@/components/QaSidebar.vue'
import QaMessage from '@/components/QaMessage.vue'
import ModelManagerDialog from '@/components/ModelManagerDialog.vue'
import { streamChatCompletion, resolveActiveModel } from '@/api/aiClient'
import { useQaSessions } from '@/composables/useQaSessions'
import { SCENARIOS, getScenario, isScenarioId, type ScenarioId } from '@/config/scenarios'
import { AI_ACTIVE_CHANGED_EVENT } from '@/config/pendingSignals'
import { useLocalOfflineModel } from '@/composables/useLocalOfflineModel'

defineOptions({ name: 'QaView' })

const { notify } = useToast()
const store = useQaSessions()
const { refresh: refreshModels } = useLocalOfflineModel()

const scenario = ref<ScenarioId>('daily')
const currentId = ref('')
const input = ref('')
const generating = ref(false)
const statusText = ref('')
const modelBadge = ref('')
const scrollRef = ref<HTMLElement | null>(null)
const modelDialogVisible = ref(false)
let abortController: AbortController | null = null

const tabItems = SCENARIOS.map((s) => ({ name: s.id, label: s.label }))
const scenarioConfig = computed(() => getScenario(scenario.value))
const messages = computed(() => (currentId.value ? store.get(currentId.value)?.messages ?? [] : []))
const sessionList = computed(() => store.listByScenario(scenario.value))
const canSend = computed(() => Boolean(input.value.trim()) && !generating.value)

function syncBadge() {
  const active = resolveActiveModel()
  modelBadge.value = active.model
    ? `${active.provider} · ${active.model}`
    : '未接入模型 · 点击模型管理'
}

function scrollToBottom() {
  void nextTick(() => {
    const el = scrollRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function ensureSession(): string {
  if (currentId.value && store.get(currentId.value)?.scenario === scenario.value) return currentId.value
  const session = store.create(scenario.value)
  currentId.value = session.id
  return session.id
}

function selectSession(id: string) {
  if (generating.value) return
  const session = store.get(id)
  if (!session) return
  currentId.value = id
  if (session.scenario !== scenario.value) scenario.value = session.scenario
  scrollToBottom()
}

function selectScenario(id: string) {
  if (generating.value || !isScenarioId(id)) return
  scenario.value = id
  currentId.value = sessionList.value[0]?.id || ''
  scrollToBottom()
}

function createSession() {
  if (generating.value) return
  const session = store.create(scenario.value)
  currentId.value = session.id
  input.value = ''
  scrollToBottom()
}

function removeSession(id: string) {
  store.remove(id)
  if (currentId.value === id) currentId.value = ''
}

async function send() {
  if (!canSend.value) return
  const question = input.value.trim()
  const sessionId = ensureSession()
  const currentScenario = scenario.value
  input.value = ''
  generating.value = true
  statusText.value = ''
  store.appendMessage(sessionId, { role: 'user', content: question })
  store.appendMessage(sessionId, { role: 'assistant', content: '' })
  scrollToBottom()

  abortController = new AbortController()
  let answer = ''
  try {
    const text = await streamChatCompletion({
      system: getScenario(currentScenario).systemPrompt,
      user: question,
      signal: abortController.signal,
      onDelta: (delta) => {
        answer += delta
        store.updateLastAssistant(sessionId, answer)
        scrollToBottom()
      },
      onStatus: (status) => {
        statusText.value = status
      },
    })
    store.updateLastAssistant(sessionId, text || answer)
  } catch (error) {
    const message = error instanceof Error ? error.message : '生成失败'
    const failure = answer
      ? `${answer}\n\n---\n\n⚠️ 生成中断：${message}`
      : `⚠️ ${message}`
    store.updateLastAssistant(sessionId, failure)
    notify(message)
  } finally {
    store.finalize(sessionId)
    generating.value = false
    statusText.value = ''
    abortController = null
    scrollToBottom()
  }
}

function stop() {
  abortController?.abort()
}

function handleEnter(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    void send()
  }
}

function applySuggestion(text: string) {
  input.value = text
}

function handleCopyNotify() {
  notify('已复制')
}

watch(scenario, () => {
  if (!store.get(currentId.value) || store.get(currentId.value)?.scenario !== scenario.value) {
    currentId.value = sessionList.value[0]?.id || ''
  }
})

onMounted(() => {
  syncBadge()
  currentId.value = sessionList.value[0]?.id || ''
  window.addEventListener(AI_ACTIVE_CHANGED_EVENT, syncBadge)
  window.addEventListener('resize', scrollToBottom)
  void refreshModels()
})
</script>

<template>
  <div class="qa-view">
    <QaSidebar
      :sessions="sessionList"
      :current-id="currentId"
      :scenario="scenario"
      @select="selectSession"
      @create="createSession"
      @remove="removeSession"
      @open-models="modelDialogVisible = true"
    />

    <main class="qa-main">
      <header class="qa-main__header">
        <div class="qa-main__head-left">
          <SeedTabs
            :model-value="scenario"
            :items="tabItems"
            variant="slider"
            size="small"
            aria-label="问答场景"
            @update:model-value="selectScenario"
          />
          <span class="qa-main__scenario-desc">{{ scenarioConfig.desc }}</span>
        </div>
        <SeedButton type="secondary" variant="plain" size="small" @click="modelDialogVisible = true">
          <template #icon>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></svg>
          </template>
          {{ modelBadge }}
        </SeedButton>
      </header>

      <div ref="scrollRef" class="qa-main__scroll">
        <div v-if="!messages.length" class="qa-welcome">
          <div class="qa-welcome__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z" /><path d="m19 15 .8 1.8L21.6 17.6l-1.8.8L19 20.2l-.8-1.8-1.8-.8 1.8-.8z" /></svg>
          </div>
          <h1 class="qa-welcome__title">{{ scenarioConfig.label }}问答</h1>
          <p class="qa-welcome__desc">{{ scenarioConfig.desc }}</p>
          <div class="qa-welcome__suggestions">
            <button
              v-for="(text, index) in scenarioConfig.suggestions"
              :key="index"
              type="button"
              class="qa-welcome__suggestion"
              @click="applySuggestion(text)"
            >
              {{ text }}
            </button>
          </div>
        </div>

        <div v-else class="qa-main__messages">
          <QaMessage
            v-for="(message, index) in messages"
            :key="index"
            :role="message.role"
            :content="message.content"
            :streaming="generating && message.role === 'assistant' && index === messages.length - 1"
            @copy="handleCopyNotify"
          />
        </div>
      </div>

      <footer class="qa-main__composer">
        <div v-if="statusText" class="qa-main__status">{{ statusText }}</div>
        <div class="qa-main__input-wrap">
          <textarea
            v-model="input"
            class="qa-main__textarea"
            :placeholder="`向${scenarioConfig.label}助手提问…（Enter 发送，Shift+Enter 换行）`"
            rows="3"
            :disabled="generating"
            @keydown="handleEnter"
          />
          <div class="qa-main__actions">
            <span class="qa-main__hint">内容在本机处理，不上传服务器</span>
            <SeedButton v-if="generating" type="danger" variant="plain" size="small" @click="stop">停止</SeedButton>
            <SeedButton type="primary" size="small" :disabled="!canSend" @click="send">发送</SeedButton>
          </div>
        </div>
      </footer>
    </main>

    <ModelManagerDialog v-model="modelDialogVisible" />
  </div>
</template>

<style lang="scss" scoped>
.qa-view { display: flex; height: 100vh; overflow: hidden; background: var(--bg); }
.qa-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.qa-main__header {
  display: flex; align-items: center; justify-content: space-between; gap: var(--size-16);
  padding: var(--size-12) var(--size-24); border-bottom: var(--border-1) solid var(--border); background: var(--surface);
}
.qa-main__head-left { display: flex; align-items: center; gap: var(--size-16); min-width: 0; }
.qa-main__scenario-desc { color: var(--secondary-text); font-size: var(--fs-12); line-height: var(--lh-20); }
.qa-main__scroll { flex: 1; min-height: 0; overflow-y: auto; padding: var(--size-24) max(var(--size-24), calc((100% - 820px) / 2)); }
.qa-main__messages { max-width: 820px; margin: 0 auto; }
.qa-welcome { max-width: 620px; margin: 12vh auto 0; text-align: center; }
.qa-welcome__mark {
  display: inline-flex; align-items: center; justify-content: center;
  width: 64px; height: 64px; margin-bottom: var(--size-16);
  border-radius: 18px; background: var(--primary-bg); color: var(--primary);
}
.qa-welcome__title { margin: 0 0 var(--size-8); color: var(--title); font-size: 24px; font-weight: 700; }
.qa-welcome__desc { margin: 0 0 var(--size-24); color: var(--secondary-text); font-size: var(--fs-14); line-height: var(--lh-24); }
.qa-welcome__suggestions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--size-8); }
.qa-welcome__suggestion {
  padding: var(--size-8) var(--size-12); border: var(--border-1) solid var(--border); border-radius: var(--radius-pill);
  background: var(--surface); color: var(--main-text); font-size: var(--fs-13, 13px); cursor: pointer;
  &:hover { border-color: var(--primary-border); color: var(--primary); background: var(--primary-bg); }
}
.qa-main__composer { padding: var(--size-12) max(var(--size-24), calc((100% - 820px) / 2)) var(--size-20); border-top: var(--border-1) solid var(--border); background: var(--surface); }
.qa-main__status { margin-bottom: var(--size-6); color: var(--secondary-text); font-size: var(--fs-12); }
.qa-main__input-wrap { border: var(--border-1) solid var(--border); border-radius: var(--radius-md); background: var(--surface); overflow: hidden; }
.qa-main__textarea {
  display: block; width: 100%; box-sizing: border-box; padding: var(--size-12);
  border: none; outline: none; resize: none; background: transparent;
  color: var(--main-text); font-family: inherit; font-size: var(--fs-14); line-height: var(--lh-24);
}
.qa-main__actions { display: flex; align-items: center; justify-content: flex-end; gap: var(--size-8); padding: 0 var(--size-8) var(--size-8); }
.qa-main__hint { flex: 1; color: var(--secondary-text); font-size: var(--fs-12); }

@media (max-width: 900px) {
  .qa-sidebar { width: 200px; }
  .qa-main__scenario-desc { display: none; }
}
</style>
