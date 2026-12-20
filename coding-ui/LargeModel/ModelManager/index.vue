<!--
  业务说明：coding-ui · 模型管理弹窗（原 src/components/ModelManagerDialog.vue 独立化）
  - 形态：SeedDialog 弹窗（z-index 3200，嵌套子弹层 3300 / 3400 高于父层）
  - 桌面端：SeedTabs 双页签——API Key（密钥列表 + 新增/删除/清除）+ 本机离线模型（经 #offline 插槽由宿主注入业务面板）
  - 网页端：仅 API Key 页（无本机离线能力）；本机离线模型生效时隐藏联网搜索开关的口径由输入条承担
  - 密钥：本机 localStorage 存储（useLocalApiKey），新增表单含服务商（推荐徽标 DeepSeek）/ base_url / model / api_key + 连接测试
  - 模型选择经输入条模型徽章下拉完成，本组件只负责新增 / 删除 / 清除（密钥行仅展示 + 使用中标记）
  - 下载/异步中 closeDisabled 拦截右上角关闭 / Esc / 遮罩（offline-downloading 由宿主离线面板状态传入）
  - 接入教程经 open-guide 事件交由宿主处理（组件不耦合业务帮助工具）
-->
<template>
  <!-- 独立弹窗形态（内嵌形态见下方 embedded 分支） -->
  <SeedDialog
    v-if="!embedded"
    v-model="visible"
    :width="'min(560px, 100%)'"
    :z-index="3200"
    :close-disabled="offlineDownloading"
  >
    <template #header>
      <h3 class="ai-settings__title">模型管理</h3>
      <span class="ai-settings__head-flex" aria-hidden="true" />
      <!-- 清除全部密钥：仅 API Key 模式（桌面端 API Key 页 / 网页端）显示 -->
      <SeedTooltip v-if="activeTab === 'api-key' && hasSaved" content="清除全部密钥" placement="bottom" :z-index="3300">
        <button type="button" class="ai-settings__clear" aria-label="清除全部密钥" @click="confirmVisible = true">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /><path d="M6 6v13a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /><path d="M4.5 6h11" /><path d="M18 4h4" /><path d="M18 8h4" /><path d="M18 12h4" /></svg>
        </button>
      </SeedTooltip>
    </template>

    <SeedTabs
      v-if="offlineSlotReady"
      v-model="activeTab"
      variant="basic"
      size="small"
      class="ai-settings__tabs"
      :items="tabItems"
    />

    <div v-show="!offlineSlotReady || activeTab === 'api-key'" class="ai-settings">
      <SeedMessage type="info" class="ai-settings__tip">
        密钥仅保存在本机浏览器，不会上传服务器；清理浏览器数据后需重新配置。
      </SeedMessage>

      <div class="ai-settings__list-head">
        <span class="ai-settings__section-title">密钥列表</span>
        <SeedButton type="secondary" variant="plain" size="small" @click="openKeyForm">新增密钥</SeedButton>
      </div>

      <ul v-if="items.length" class="ai-settings__key-list">
        <li v-for="item in items" :key="item.id" :class="{ 'ai-settings__key-item--active': item.id === activeId }">
          <!-- 密钥行仅展示（使用中标记 + 删除）；模型选择经输入条模型徽章下拉，模型管理只负责新增/删除 -->
          <div class="ai-settings__key-item">
            <span class="ai-settings__key-name">{{ vendorName(item.vendorId) }} · {{ item.model }}</span>
            <span class="ai-settings__key-meta">{{ maskedKey(item.apiKey) }}</span>
            <em v-if="item.id === activeId" class="ai-settings__key-active">使用中</em>
          </div>
          <SeedTooltip content="编辑密钥" placement="bottom" :z-index="3300">
            <SeedButton type="secondary" category="circle" size="small" aria-label="编辑密钥" @click="openEditForm(item)">
              <template #icon>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
              </template>
            </SeedButton>
          </SeedTooltip>
          <SeedTooltip content="删除密钥" placement="bottom" :z-index="3300">
            <SeedButton type="secondary" category="circle" size="small" aria-label="删除密钥" @click="removeConfirmId = item.id">
              <template #icon>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
              </template>
            </SeedButton>
          </SeedTooltip>
        </li>
      </ul>
      <div v-else class="ai-settings__empty">尚未保存密钥，点击「新增密钥」添加。</div>
    </div>

    <!-- 本机离线模型页：面板由宿主经 #offline 插槽注入（桌面端专属能力），组件本体不耦合下载实现 -->
    <div v-if="offlineSlotReady" v-show="activeTab === 'offline'" class="ai-settings__offline">
      <slot name="offline" />
    </div>

    <template #footer>
      <div class="ai-settings__footer ai-settings__footer--single">
        <SeedButton type="secondary" size="small" :disabled="offlineDownloading" @click="visible = false">关闭</SeedButton>
      </div>
    </template>
  </SeedDialog>

  <!-- 内嵌形态（聚合「设置」弹窗页签等宿主）：无弹窗壳，仅渲染标题行 + 页签 + 密钥区 + 离线插槽 -->
  <div v-else class="ai-settings__embedded">
    <!-- 页签省略：聚合设置左侧「接入密钥 / 离线模型」导航已承担切换（tab prop 联动）；清除全部密钥移至「密钥列表」行尾 -->

    <div v-show="!offlineSlotReady || activeTab === 'api-key'" class="ai-settings">
      <SeedMessage type="info" class="ai-settings__tip">
        密钥仅保存在本机浏览器，不会上传服务器；清理浏览器数据后需重新配置。
      </SeedMessage>

      <div class="ai-settings__list-head">
        <span class="ai-settings__section-title">密钥列表</span>
        <span class="ai-settings__head-flex" aria-hidden="true" />
        <SeedTooltip v-if="activeTab === 'api-key' && hasSaved" content="清除全部密钥" placement="bottom" :z-index="3300">
          <button type="button" class="ai-settings__clear" aria-label="清除全部密钥" @click="confirmVisible = true">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /><path d="M6 6v13a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" /><path d="M4.5 6h11" /><path d="M18 4h4" /><path d="M18 8h4" /><path d="M18 12h4" /></svg>
          </button>
        </SeedTooltip>
        <SeedButton type="secondary" variant="plain" size="small" @click="openKeyForm">新增密钥</SeedButton>
      </div>

      <ul v-if="items.length" class="ai-settings__key-list">
        <li v-for="item in items" :key="item.id" :class="{ 'ai-settings__key-item--active': item.id === activeId }">
          <div class="ai-settings__key-item">
            <span class="ai-settings__key-name">{{ vendorName(item.vendorId) }} · {{ item.model }}</span>
            <span class="ai-settings__key-meta">{{ maskedKey(item.apiKey) }}</span>
            <em v-if="item.id === activeId" class="ai-settings__key-active">使用中</em>
          </div>
          <SeedTooltip content="编辑密钥" placement="bottom" :z-index="3300">
            <SeedButton type="secondary" category="circle" size="small" aria-label="编辑密钥" @click="openEditForm(item)">
              <template #icon>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
              </template>
            </SeedButton>
          </SeedTooltip>
          <SeedTooltip content="删除密钥" placement="bottom" :z-index="3300">
            <SeedButton type="secondary" category="circle" size="small" aria-label="删除密钥" @click="removeConfirmId = item.id">
              <template #icon>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
              </template>
            </SeedButton>
          </SeedTooltip>
        </li>
      </ul>
      <div v-else class="ai-settings__empty">尚未保存密钥，点击「新增密钥」添加。</div>
    </div>

    <div v-if="offlineSlotReady" v-show="activeTab === 'offline'" class="ai-settings__offline">
      <slot name="offline" />
    </div>
  </div>

  <SeedDialog v-model="keyFormVisible" :title="editingKeyId ? '编辑密钥' : '新增密钥'" :width="'min(520px, 100%)'" :z-index="3300">
      <div class="ai-settings">
        <SeedMessage type="info" class="ai-settings__tip">
          密钥仅保存在本机浏览器，不会上传服务器；清理浏览器数据后需重新配置。
        </SeedMessage>

        <div class="ai-settings__field">
          <label class="ai-settings__label" for="ai-settings-vendor">服务商</label>
          <SeedSelect
            id="ai-settings-vendor"
            v-model="vendorId"
            :options="vendorOptions"
            placeholder="选择 AI 服务商"
            @change="handleVendorChange"
          >
            <template #option="{ option }">
              <span class="ai-settings__vendor">
                <span>{{ option.label }}</span>
                <em v-if="option.value === 'deepseek'" class="ai-settings__recommend">推荐</em>
              </span>
            </template>
          </SeedSelect>
        </div>

        <div class="ai-settings__field">
          <label class="ai-settings__label" for="ai-settings-base">模型接口-base_url (OpenAI)</label>
          <SeedInput v-model="baseUrl" placeholder="https://…（OpenAI 兼容 /chat/completions 基地址）" />
        </div>

        <div class="ai-settings__field">
          <label class="ai-settings__label" for="ai-settings-model">模型名称-model</label>
          <SeedInput v-model="model" placeholder="如 deepseek-chat / glm-4.5-air" />
        </div>

        <div class="ai-settings__field">
          <div class="ai-settings__label-row">
            <label class="ai-settings__label" for="ai-settings-key">模型密钥-api_key</label>
            <span class="ai-settings__label-flex" aria-hidden="true" />
            <SeedTooltip :content="testTip" placement="bottom" :z-index="3400">
              <button
                type="button"
                class="ai-settings__test"
                :class="`ai-settings__test--${testState}`"
                :disabled="testState === 'testing'"
                @click="handleTestConnection"
              >
                <svg v-if="testState === 'testing'" class="ai-settings__test-spinner" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" /></svg>
                <svg v-else-if="testState === 'success'" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                <svg v-else-if="testState === 'fail'" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
                <svg v-else viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22v-5" /><path d="M9 8V2" /><path d="M15 8V2" /><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" /></svg>
                <span>{{ testLabel }}</span>
              </button>
            </SeedTooltip>
          </div>
          <SeedInput v-model="apiKey" type="password" placeholder="服务商控制台签发的 API Key" />
        </div>
      </div>

      <template #footer>
        <div class="ai-settings__footer">
          <button type="button" class="ai-settings__help" @click="emit('open-guide')">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
            <span>接入教程</span>
          </button>
          <span class="ai-settings__flex" aria-hidden="true" />
          <SeedButton type="secondary" size="small" @click="keyFormVisible = false">取消</SeedButton>
          <SeedButton type="primary" size="small" :loading="saving" @click="handleSave">保存</SeedButton>
        </div>
      </template>
    </SeedDialog>

    <SeedConfirmBox
      v-model="confirmVisible"
      type="danger"
      title="清除全部密钥"
      text="将清除本机保存的全部 API Key（仅存本机）。清除后需重新配置才能继续生成，确定清除吗？"
      confirm-label="清除"
      cancel-label="取消"
      :z-index="3300"
      @confirm="handleClear"
    />

    <!-- 单条密钥删除二次确认：删除类危险操作，确认后才移除 -->
    <SeedConfirmBox
      v-model="removeConfirmVisible"
      type="danger"
      title="删除密钥"
      text="将删除该条 API Key（仅存本机）。若它正在使用中，删除后需重新选择密钥才能继续生成，确定删除吗？"
      confirm-label="删除"
      cancel-label="取消"
      :z-index="3300"
      @confirm="doRemoveKey"
    />
</template>

<script setup lang="ts">
import { computed, ref, watch, useSlots } from 'vue'
import ConfirmBox from '../../Notices/ConfirmBox/index.vue'
import { AI_VENDORS, findVendor } from '~/config/vendors'
import { setActiveOfflineModel } from '~/config/offlineModels'
import { useLocalApiKey } from '~/composables/useLocalApiKey'
import { useToast } from '../../Notices/Toast/index.vue'

defineOptions({ name: 'SeedModelManager' })

const visible = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    /** 宿主离线面板下载中（禁用关闭 / Esc / 遮罩，防止下载被弹窗关闭打断） */
    offlineDownloading?: boolean
    /** 内嵌形态（聚合「设置」弹窗页签等宿主）：无弹窗壳，仅渲染标题行 + 页签 + 密钥区 + 离线插槽 */
    embedded?: boolean
    /** 宿主指定激活页签（聚合设置左侧「接入密钥 / 离线模型」导航联动） */
    tab?: 'api-key' | 'offline'
  }>(),
  {
    offlineDownloading: false,
    embedded: false,
  },
)

const emit = defineEmits<{
  /** 打开接入教程（帮助工具由宿主承接） */
  'open-guide': []
}>()

const isDesktop = Boolean(window.desktop)
const slots = useSlots()
/** 双页签启用条件：宿主注入 #offline 插槽即启用（离线推理现已支持桌面端与网页端，不再以运行端形态做门控） */
const offlineSlotReady = computed(() => Boolean(slots.offline))
const activeTab = ref<'api-key' | 'offline'>('api-key')
/* 宿主页签联动（聚合设置左侧「接入密钥 / 离线模型」导航） */
watch(
  () => props.tab,
  (tab) => {
    if (tab === 'api-key' || tab === 'offline') activeTab.value = tab
  },
)
const tabItems = computed(() => [
  { value: 'api-key', label: 'API Key' },
  ...(offlineSlotReady.value ? [{ value: 'offline', label: '本机离线模型' }] : []),
])

const { items, activeId, add, update, remove, clearAll, maskedKey } = useLocalApiKey()
const { notify } = useToast()

const keyFormVisible = ref(false)
/** 编辑态：正在编辑的密钥 id（空 = 新增） */
const editingKeyId = ref('')
const vendorId = ref('deepseek')
const baseUrl = ref('')
const model = ref('')
const apiKey = ref('')
const saving = ref(false)
const confirmVisible = ref(false)

/* 单条密钥删除二次确认 */
const removeConfirmId = ref('')
const removeConfirmVisible = ref(false)
const removeConfirmTarget = computed(
  () => items.value.find((item) => item.id === removeConfirmId.value),
)
watch(removeConfirmId, (id) => {
  removeConfirmVisible.value = Boolean(id)
})
watch(removeConfirmVisible, (open) => {
  if (!open) removeConfirmId.value = ''
})

type TestState = 'idle' | 'testing' | 'success' | 'fail'
const testState = ref<TestState>('idle')
const testMessage = ref('')
let testAbort: AbortController | null = null

const testLabel = computed(() => {
  switch (testState.value) {
    case 'testing': return '测试中…'
    case 'success': return '连接成功'
    case 'fail': return '连接失败'
    default: return '连接测试'
  }
})

const testTip = computed(() => {
  switch (testState.value) {
    case 'testing': return '正在请求服务商接口…'
    case 'success': return '连接成功，API Key 可用'
    case 'fail': return testMessage.value || '连接失败，请检查配置'
    default: return '发送最小对话请求，验证当前 API Key 是否可用'
  }
})

const hasSaved = computed(() => items.value.length > 0)
const vendorOptions = AI_VENDORS.map((v) => ({ label: v.name, value: v.id }))

function vendorName(id: string) {
  return findVendor(id)?.name || '自定义'
}

function resetKeyForm() {
  if (testAbort) {
    testAbort.abort()
    testAbort = null
  }
  testState.value = 'idle'
  testMessage.value = ''
  editingKeyId.value = ''
  const vendor = findVendor('deepseek')
  vendorId.value = 'deepseek'
  baseUrl.value = vendor?.baseUrl || ''
  model.value = vendor?.defaultModel || ''
  apiKey.value = ''
}

function openKeyForm() {
  resetKeyForm()
  keyFormVisible.value = true
}

/** 编辑密钥：表单回填该条配置，保存走 update（保留 id 与激活状态） */
function openEditForm(item: { id: string; vendorId: string; baseUrl: string; model: string; apiKey: string }) {
  resetKeyForm()
  editingKeyId.value = item.id
  vendorId.value = item.vendorId
  baseUrl.value = item.baseUrl
  model.value = item.model
  apiKey.value = item.apiKey
  keyFormVisible.value = true
}

/** 二次确认通过：移除该条密钥 */
function doRemoveKey() {
  const target = removeConfirmTarget.value
  if (!target) return
  remove(target.id)
  notify(`已删除「${vendorName(target.vendorId)} · ${target.model}」密钥`)
}

watch(keyFormVisible, (open) => {
  if (!open && testAbort) {
    testAbort.abort()
    testAbort = null
  }
})

watch([vendorId, baseUrl, model, apiKey], () => {
  if (testState.value !== 'idle' && testState.value !== 'testing') {
    testState.value = 'idle'
    testMessage.value = ''
  }
})

async function handleTestConnection() {
  if (testState.value === 'testing') return
  const key = apiKey.value.trim()
  if (!key) {
    notify('请先填写 API Key')
    return
  }
  if (!/^https?:\/\//.test(baseUrl.value.trim())) {
    notify('接口地址须以 http(s):// 开头')
    return
  }
  if (!model.value.trim()) {
    notify('请先填写模型名称')
    return
  }
  testState.value = 'testing'
  testMessage.value = ''
  testAbort = new AbortController()
  try {
    const { testChatCompletion } = await import('~/api/aiClient')
    await testChatCompletion({
      config: {
        vendorId: vendorId.value,
        baseUrl: baseUrl.value.trim(),
        model: model.value.trim(),
        apiKey: key,
      },
      signal: testAbort.signal,
    })
    testState.value = 'success'
    notify('连接成功，API Key 可用')
  } catch (error) {
    testState.value = 'fail'
    testMessage.value = error instanceof Error ? error.message : '连接失败，请检查配置'
    console.error('[ai-test]', error)
  } finally {
    testAbort = null
  }
}

function handleVendorChange(next: string) {
  const vendor = findVendor(next)
  if (!vendor) return
  baseUrl.value = vendor.baseUrl
  model.value = vendor.defaultModel
}

async function handleSave() {
  const key = apiKey.value.trim()
  if (!key) {
    notify('请填写 API Key')
    return
  }
  if (!/^https?:\/\//.test(baseUrl.value.trim())) {
    notify('接口地址须以 http(s):// 开头')
    return
  }
  saving.value = true
  try {
    const payload = {
      vendorId: vendorId.value,
      baseUrl: baseUrl.value.trim(),
      model: model.value.trim(),
      apiKey: key.trim(),
    }
    if (editingKeyId.value) {
      update(editingKeyId.value, payload)
      notify('密钥已更新')
    } else {
      add(payload)
      setActiveOfflineModel('')
      notify('密钥已新增并启用')
    }
    keyFormVisible.value = false
  } catch (error) {
    notify(error instanceof Error ? error.message : '保存失败')
  } finally {
    saving.value = false
  }
}

function handleClear() {
  clearAll()
  notify('本机密钥已全部清除')
}
</script>

<style lang="scss" scoped>
/* 内嵌形态（聚合设置页签）：纵向铺排，与弹窗体同距 */
.ai-settings__embedded {
  display: flex;
  flex-direction: column;
  gap: var(--size-16);
}

.ai-settings__embedded-head {
  display: flex;
  align-items: center;
  gap: var(--size-8);
}

.ai-settings__title {
  margin: 0;
  color: var(--title);
  font-size: var(--fs-16);
  line-height: var(--lh-24);
  font-weight: bold;
}

.ai-settings__head-flex {
  flex: 1;
}

.ai-settings__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--size-24);
  height: var(--size-24);
  padding: 0;
  border: var(--border-1) solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--secondary-text);
  cursor: pointer;

  &:hover {
    color: var(--error);
    border-color: var(--error-border);
    background: var(--error-bg);
  }
}

.ai-settings {
  display: flex;
  flex-direction: column;
  gap: var(--size-16);
}

.ai-settings__tabs {
  margin-bottom: var(--size-16);
}

.ai-settings__offline {
  display: flex;
  flex-direction: column;
  gap: var(--size-16);
}

.ai-settings__tip {
  --fs-message: var(--fs-12);
}

.ai-settings__section-title {
  color: var(--main-text);
  font-size: var(--fs-14);
  line-height: var(--lh-22);
  font-weight: 600;
}

.ai-settings__list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--size-10);
}

.ai-settings__key-list {
  display: flex;
  flex-direction: column;
  gap: var(--size-8);
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: var(--size-8);
    padding: var(--size-8);
    border: var(--border-1) solid var(--border);
    border-radius: var(--radius-sm);
  }

  li.ai-settings__key-item--active {
    border-color: var(--primary-border);
    background: var(--primary-bg);
  }
}

/* 密钥行仅展示（不再承担切换），默认光标 */
.ai-settings__key-item {
  display: flex;
  align-items: center;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--size-8);
  color: var(--main-text);
  font-size: var(--fs-12);
  line-height: var(--lh-20);
  text-align: left;
}

.ai-settings__key-name {
  font-weight: 600;
}

.ai-settings__key-meta {
  color: var(--secondary-text);
}

.ai-settings__key-active {
  padding: 0 var(--size-6);
  border-radius: var(--radius-pill);
  background: var(--primary-bg);
  color: var(--primary);
  font-size: var(--fs-11, 11px);
  font-style: normal;
  line-height: 18px;
}

.ai-settings__key-remove,
.ai-settings__key-edit {
  display: inline-flex;
  flex-shrink: 0;
}

.ai-settings__empty {
  color: var(--secondary-text);
  font-size: var(--fs-12);
  line-height: var(--lh-20);
}

.ai-settings__field {
  display: flex;
  flex-direction: column;
  gap: var(--size-8);
}

.ai-settings__vendor {
  display: inline-flex;
  align-items: center;
  gap: var(--size-8);
}

.ai-settings__recommend {
  padding: 0 var(--size-6);
  border: var(--border-1) solid var(--primary-border);
  border-radius: var(--radius-pill);
  background: var(--primary-bg);
  color: var(--primary);
  font-size: var(--fs-11, 11px);
  font-style: normal;
  font-weight: 500;
  line-height: 18px;
}

.ai-settings__label {
  color: var(--main-text);
  font-size: var(--fs-14);
  line-height: var(--lh-22);
}

.ai-settings__label-row {
  display: flex;
  align-items: center;
  gap: var(--size-8);
}

.ai-settings__label-flex {
  flex: 1;
}

.ai-settings__test {
  display: inline-flex;
  align-items: center;
  gap: var(--size-4, 4px);
  padding: 0 var(--size-8);
  height: var(--size-24);
  border: var(--border-1) solid var(--border);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--secondary-text);
  font-family: inherit;
  font-size: var(--fs-12);
  line-height: var(--lh-20);
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.75;
  }

  &--testing {
    color: var(--primary);
    border-color: var(--primary-border);
    background: var(--primary-bg);
  }

  &--success {
    color: var(--success);
    border-color: var(--success-border, var(--success));
    background: var(--success-bg);
  }

  &--fail {
    color: var(--error);
    border-color: var(--error-border);
    background: var(--error-bg);
  }
}

.ai-settings__test-spinner {
  animation: ai-settings-test-spin 0.8s linear infinite;
}

@keyframes ai-settings-test-spin {
  to {
    transform: rotate(360deg);
  }
}

.ai-settings__footer {
  display: flex;
  align-items: center;
  gap: var(--size-10);
  width: 100%;
}

.ai-settings__footer--single {
  justify-content: flex-end;
}

.ai-settings__help {
  display: inline-flex;
  align-items: center;
  gap: var(--size-4);
  padding: 0;
  border: none;
  background: none;
  color: var(--secondary-text);
  font-family: inherit;
  font-size: var(--fs-12);
  line-height: var(--lh-20);
  cursor: pointer;

  &:hover {
    color: var(--primary);
  }
}

.ai-settings__flex {
  flex: 1;
}
</style>
