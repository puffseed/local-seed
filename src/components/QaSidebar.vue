<script setup lang="ts">
import { computed, ref } from 'vue'
import type { QaSession } from '@/composables/useQaSessions'
import type { ScenarioId } from '@/config/scenarios'

defineOptions({ name: 'QaSidebar' })

const props = defineProps<{
  sessions: QaSession[]
  currentId: string
  scenario: ScenarioId
}>()

const emit = defineEmits<{
  select: [id: string]
  create: []
  remove: [id: string]
  'open-models': []
}>()

const query = ref('')
const filtered = computed(() => {
  const key = query.value.trim().toLowerCase()
  if (!key) return props.sessions
  return props.sessions.filter((s) => s.title.toLowerCase().includes(key))
})

const confirmVisible = ref(false)
const pendingRemoveId = ref('')
function requestRemove(id: string) {
  pendingRemoveId.value = id
  confirmVisible.value = true
}
function doRemove() {
  if (pendingRemoveId.value) emit('remove', pendingRemoveId.value)
  pendingRemoveId.value = ''
}
</script>

<template>
  <aside class="qa-sidebar">
    <div class="qa-sidebar__brand">
      <span class="qa-sidebar__logo" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3 7.5l9 4.5 9-4.5z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></svg>
      </span>
      <span class="qa-sidebar__name">LocalSeed</span>
    </div>

    <SeedButton type="primary" block size="small" @click="emit('create')">新建会话</SeedButton>

    <div class="qa-sidebar__search">
      <SeedInput v-model="query" size="small" placeholder="搜索会话" />
    </div>

    <div class="qa-sidebar__section-label">{{ scenario === 'daily' ? '日常会话' : '专业会话' }}</div>
    <div class="qa-sidebar__list">
      <div
        v-for="session in filtered"
        :key="session.id"
        class="qa-sidebar__item"
        :class="{ 'qa-sidebar__item--active': session.id === currentId }"
        role="button"
        tabindex="0"
        @click="emit('select', session.id)"
        @keydown.enter="emit('select', session.id)"
      >
        <svg class="qa-sidebar__item-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4c-1.3 0-2.6-.3-3.7-.8L3 20l1-5.6A8.4 8.4 0 1 1 21 11.5z" /></svg>
        <span class="qa-sidebar__item-title">{{ session.title }}</span>
        <button
          type="button"
          class="qa-sidebar__item-remove"
          aria-label="删除会话"
          @click.stop="requestRemove(session.id)"
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>
      <div v-if="!filtered.length" class="qa-sidebar__empty">暂无会话</div>
    </div>

    <div class="qa-sidebar__footer">
      <SeedButton type="secondary" variant="plain" size="small" block @click="emit('open-models')">
        <template #icon>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></svg>
        </template>
        模型管理
      </SeedButton>
    </div>

    <SeedConfirmBox
      v-model="confirmVisible"
      type="danger"
      confirm-label="删除"
      @confirm="doRemove"
    >
      确定删除该会话及其全部问答记录吗？
    </SeedConfirmBox>
  </aside>
</template>

<style lang="scss" scoped>
.qa-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--size-12);
  width: 264px;
  flex: none;
  padding: var(--size-16);
  border-right: var(--border-1) solid var(--border);
  background: var(--surface);
  overflow: hidden;
}

.qa-sidebar__brand {
  display: flex;
  align-items: center;
  gap: var(--size-8);
  margin-bottom: var(--size-4);
}
.qa-sidebar__logo {
  display: flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: var(--radius-sm);
  background: var(--primary); color: var(--surface);
}
.qa-sidebar__name { color: var(--title); font-size: var(--fs-16); font-weight: 700; letter-spacing: .02em; }
.qa-sidebar__search { margin-top: var(--size-4); }
.qa-sidebar__section-label { color: var(--secondary-text); font-size: var(--fs-12); line-height: var(--lh-20); }
.qa-sidebar__list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: var(--size-4); }
.qa-sidebar__item {
  display: flex; align-items: center; gap: var(--size-8);
  padding: var(--size-8); border-radius: var(--radius-sm); cursor: pointer;
  color: var(--main-text); font-size: var(--fs-13, 13px);
  &:hover { background: var(--surface-hover, var(--bg)); }
}
.qa-sidebar__item--active { background: var(--primary-bg); color: var(--primary); }
.qa-sidebar__item-icon { flex: none; opacity: .7; }
.qa-sidebar__item-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qa-sidebar__item-remove {
  flex: none; display: none; align-items: center; justify-content: center;
  width: 18px; height: 18px; border: none; border-radius: 4px;
  background: transparent; color: var(--secondary-text); cursor: pointer;
  &:hover { color: var(--danger); background: var(--surface); }
}
.qa-sidebar__item:hover .qa-sidebar__item-remove { display: flex; }
.qa-sidebar__empty { padding: var(--size-16) 0; text-align: center; color: var(--secondary-text); font-size: var(--fs-12); }
.qa-sidebar__footer { padding-top: var(--size-8); border-top: var(--border-1) solid var(--border); }
</style>
