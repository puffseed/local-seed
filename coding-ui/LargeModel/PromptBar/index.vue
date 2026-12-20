<!--
  业务说明：coding-ui · 问答输入框（AI 提问输入条，WorkMate 创作空间 · im 对话框形态）
  - 大圆角容器：上方多行输入（自动增高），下方动作行——左侧生效模型徽章（桌面端展开当前模式对应的模型列表：
    密钥模式列密钥模型、离线模式列本机离线模型，模式经输入条旁开关切换；模型管理入口仅右上角设置；
    网页端点击徽章直达模型管理）、
    右侧联网搜索（可选）+ 附件（Button secondary + category=circle）+ 发送（Button primary + category=rounded + variant=pearl）
  - 模型徽章由当前模式 + 本机数据源同步推导（密钥=激活密钥模型名；离线=激活离线模型名），切换模式即时更新（未接入时展示引导态）
  - 监听 AI_ACTIVE_CHANGED_EVENT：密钥保存 / 清除后即时刷新徽章（避免仍显示旧厂商）
  - 图片附件：仅登记 File 由业务上传（组件不持有云存储逻辑）；Enter 发送 / Shift+Enter 换行
  - 联网搜索：v-model:webSearch 开关；开启时图标主色高亮；离线模式下检索经已配置的 API Key 服务商完成（正文仍由本机模型生成）
  - 悬停提示统一 Tooltip（禁原生 title）
-->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Button from '../../Basics/Button/index.vue'
import Switch from '../../Forms/Switch/index.vue'
import Dropdown from '../../Navigations/Dropdown/index.vue'
import Tooltip from '../../Notices/Tooltip/index.vue'
import { useLocalApiKey } from '~/composables/useLocalApiKey'
import {
  OFFLINE_MODELS,
  getActiveOfflineModelId,
  isLocalModelActive,
  readOfflineModelPath,
  setActiveOfflineModel,
} from '~/config/offlineModels'
import { findVendor } from '~/config/vendors'
import { AI_ACTIVE_CHANGED_EVENT } from '~/config/pendingSignals'

defineOptions({ name: 'SeedPromptBar' })

const isDesktop = Boolean(window.desktop)

const props = withDefaults(
  defineProps<{
    /** 输入内容 */
    modelValue?: string
    /** 占位文案 */
    placeholder?: string
    /** 发送中（禁用发送与附件） */
    loading?: boolean
    /** 附件按钮悬停提示（按业务语义定制，如上传文档时展示支持格式） */
    attachTip?: string
    /** 附件按钮悬停提示标题行（加粗大字，与正文构成两段式气泡；缺省仅正文） */
    attachTitle?: string
    /** 附件文件选择器 accept 过滤（图片识图 / 文档上传等业务自定） */
    attachAccept?: string
    /** 单次最多选择的附件数 */
    attachMax?: number
    /** 业务侧已登记附件（参与发送可用性判定：有附件时允许空文本发送） */
    hasAttachment?: boolean
    /** 是否显示附件按钮（业务自建参考文档入口时可关闭，回显卡片经插槽自绘） */
    showAttach?: boolean
    /** 是否显示联网搜索按钮 */
    showWebSearch?: boolean
    /** 联网搜索是否开启 */
    webSearch?: boolean
    /** 联网搜索悬停提示 */
    webSearchTip?: string
    /** 业务侧发送前置未就绪（如必选字段未选择）：发送按钮禁用置灰，悬停/Enter 均不触发 send */
    sendDisabled?: boolean
    /** 空输入也视为可发送（业务必选校验在组件外完成、输入域本身可选的场景，如专家模式其他补充） */
    sendOnEmpty?: boolean
  }>(),
  {
    modelValue: '',
    placeholder: '输入问题，AI 为你创作…',
    loading: false,
    attachTip: '附加图片（AI 识图）',
    attachTitle: '',
    attachAccept: '.png,.jpg,.jpeg,.webp',
    attachMax: 3,
    hasAttachment: false,
    showAttach: true,
    showWebSearch: true,
    webSearch: false,
    webSearchTip: '联网搜索',
    sendDisabled: false,
    sendOnEmpty: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:webSearch': [value: boolean]
  /** 发送（Enter 或点击发送按钮） */
  send: []
  /** 停止回答（生成中点击发送位按钮） */
  stop: []
  /** 追加图片附件（业务负责上传与清空登记） */
  attach: [files: File[]]
  /** 前往模型管理（模型徽章点击） */
  'manage-key': []
}>()

const { items: keyItems, activeId: activeKeyId, select: selectKey } = useLocalApiKey()
const modelMenuItems = ref<Array<{ key: string; label: string }>>([])

function availableOfflineIds() {
  /* 按已登记的本机路径过滤（离线模型仅客户端可用） */
  return OFFLINE_MODELS.filter((item) => readOfflineModelPath(item.id)).map((item) => item.id)
}

function refreshModelMenu() {
  /* 列表按当前模式过滤：离线模式只列已登记路径的本机离线模型，密钥模式只列密钥模型（模式切换经输入条旁开关） */
  if (isLocalModelActive()) {
    const activeOfflineId = getActiveOfflineModelId()
    modelMenuItems.value = availableOfflineIds().map((id) => ({
      key: `offline:${id}`,
      label: `本机离线 · ${id}${id === activeOfflineId ? '（当前）' : ''}`,
    }))
    return
  }
  modelMenuItems.value = keyItems.value.map((item) => ({
    key: `key:${item.id}`,
    label: `${findVendor(item.vendorId)?.name || '自定义'} · ${item.model}${item.id === activeKeyId.value ? '（当前）' : ''}`,
  }))
}

function handleModelCommand(key: string) {
  if (key.startsWith('key:')) {
    selectKey(key.slice(4))
    setActiveOfflineModel('')
  } else if (key.startsWith('offline:')) {
    setActiveOfflineModel(key.slice(8))
  }
  window.dispatchEvent(new CustomEvent(AI_ACTIVE_CHANGED_EVENT))
}

/* ===== 输入（自动增高） ===== */
const textareaRef = ref<HTMLTextAreaElement | null>(null)

/** 聚焦输入域（外部快捷入口用，如「去 AI 生成」跳转首页后自动聚焦进入输入态） */
function focus() {
  textareaRef.value?.focus()
}

defineExpose({ focus })

const value = computed({
  get: () => props.modelValue,
  set: (next: string) => emit('update:modelValue', next),
})

/** 输入框自动增高（随行数，上限 3 行后内部滚动） */
const INPUT_MAX_LINES = 3
const INPUT_LINE_HEIGHT = 22

function resizeTextarea() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, INPUT_MAX_LINES * INPUT_LINE_HEIGHT)}px`
}

watch(
  () => props.modelValue,
  () => {
    resizeTextarea()
  },
  { immediate: true },
)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    trySend()
  }
}

/** 发送可用性：（有内容或附件，或业务声明空输入可发送）+ 非生成中 + 业务前置就绪（sendDisabled=false） */
const canSend = computed(
  () => (props.sendOnEmpty || !!props.modelValue.trim() || props.hasAttachment) && !props.loading && !props.sendDisabled,
)

function trySend() {
  if (!canSend.value) return
  emit('send')
}

/** 发送位按钮点击：生成中 = 停止回答；否则发送 */
function onSendClick() {
  if (props.loading) {
    emit('stop')
    return
  }
  trySend()
}

/* ===== 生效模型探测（徽章展示；同步计算，切换模式即时更新） ===== */
const localModelActive = ref(isDesktop && isLocalModelActive())
/* 生效离线模型 ID：响应式镜像（localStorage 非响应式，直接读会导致徽章切换后不刷新）；桌面端与网页端同源 */
const activeOfflineId = ref(getActiveOfflineModelId())

function syncActiveState() {
  localModelActive.value = isDesktop && isLocalModelActive()
  activeOfflineId.value = getActiveOfflineModelId()
}
const showWebSearchButton = computed(() => props.showWebSearch)
const offlineSwitch = computed({
  get: () => localModelActive.value,
  set: (enabled: boolean) => {
    if (enabled) {
      const ids = availableOfflineIds()
      if (!ids.length) {
        emit('manage-key')
        return
      }
      setActiveOfflineModel(ids[0])
    } else {
      if (!keyItems.value.length) {
        emit('manage-key')
        return
      }
      selectKey(keyItems.value[0].id)
      setActiveOfflineModel('')
    }
    /* 同步更新模式态：徽章 / 标签 / 列表随切换即时刷新，不等待异步探测 */
    syncActiveState()
    window.dispatchEvent(new CustomEvent(AI_ACTIVE_CHANGED_EVENT))
  },
})

/** 模型名展示：过长截短（对齐 im「DS 快速」紧凑形态） */
function shortModelName(raw: string): string {
  const name = (raw.split('/').pop() || raw).trim()
  return name.length > 14 ? `${name.slice(0, 14)}…` : name
}

/** 徽章文案：由当前模式 + 本机数据源同步推导（离线=激活离线模型名；密钥=激活密钥的模型名；未配置展示「未接入模型」） */
const modelBadge = computed(() => {
  if (localModelActive.value) {
    return activeOfflineId.value ? shortModelName(activeOfflineId.value) : '未接入模型'
  }
  const item = keyItems.value.find((i) => i.id === activeKeyId.value)
  return item ? shortModelName(item.model) : '未接入模型'
})
const aiReady = computed(() => modelBadge.value !== '未接入模型')

function onAiActiveChanged() {
  syncActiveState()
  refreshModelMenu()
}

onMounted(() => {
  refreshModelMenu()
  if (typeof window !== 'undefined') {
    window.addEventListener(AI_ACTIVE_CHANGED_EVENT, onAiActiveChanged)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener(AI_ACTIVE_CHANGED_EVENT, onAiActiveChanged)
  }
})

/* ===== 图片附件 ===== */
const imageInput = ref<HTMLInputElement | null>(null)

function pickImage() {
  if (props.loading) return
  imageInput.value?.click()
}

function onImageChange(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || []).slice(0, props.attachMax)
  input.value = ''
  if (files.length) emit('attach', files)
}

/** 切换联网搜索（离线模式下检索经已配置的 API Key 服务商完成，正文仍由本机模型生成） */
function toggleWebSearch() {
  if (props.loading) return
  emit('update:webSearch', !props.webSearch)
}
</script>

<template>
  <div class="ai-prompt-bar">
    <textarea
      ref="textareaRef"
      v-model="value"
      class="ai-prompt-bar__input"
      rows="1"
      :placeholder="placeholder"
      :aria-label="`问题输入`"
      @keydown="onKeydown"
    />
    <div class="ai-prompt-bar__actions">
      <!-- 左侧：生效模型徽章（展开当前模式的模型列表：密钥 / 离线；网页端 / 客户端均可用，无可用模型时点击直达模型管理） -->
      <SeedDropdown
        trigger="click"
        placement="top-start"
        :items="modelMenuItems"
        aria-label="模型接入方式"
        @command="handleModelCommand"
      >
        <button
          type="button"
          class="ai-prompt-bar__model"
          :class="{ 'ai-prompt-bar__model--empty': !aiReady }"
          :aria-label="`当前生效模型 ${modelBadge}`"
          @click="!modelMenuItems.length && emit('manage-key')"
        >
          <span class="ai-prompt-bar__model-text">{{ modelBadge }}</span>
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </SeedDropdown>

      <!-- 模式开关：离线模型仅客户端可用，网页端仅密钥模型，隐藏切换 -->
      <div v-if="isDesktop" class="ai-prompt-bar__mode">
        <SeedTooltip
          :content="localModelActive ? '当前离线模型，点击切换密钥模型' : '当前密钥模型，点击切换离线模型'"
          placement="top"
        >
          <SeedSwitch v-model="offlineSwitch" size="small" aria-label="切换密钥模型与离线模型" />
        </SeedTooltip>
        <span class="ai-prompt-bar__mode-label">{{ localModelActive ? '离线' : '密钥' }}</span>
      </div>

      <!-- 回复风格入口插槽（业务自绘：图标按钮 + 选择弹窗） -->
      <slot name="style-entry" />

      <span class="ai-prompt-bar__flex" aria-hidden="true" />

      <!-- 附件回显卡片插槽（业务自绘：文件名 / 大小 / 删除等） -->
      <slot name="attach-card" />

      <!-- 右侧：联网搜索 + 附件 + 发送 -->
      <SeedTooltip v-if="showWebSearchButton" :content="webSearchTip" placement="top">
        <SeedButton
          :type="webSearch ? 'primary' : 'secondary'"
          :variant="webSearch ? 'plain' : 'basic'"
          category="circle"
          size="small"
          :aria-label="webSearchTip"
          :aria-pressed="webSearch"
          :disabled="loading"
          @click="toggleWebSearch"
        >
          <template #icon>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18" />
              <path d="M12 3a14 14 0 0 1 0 18" />
              <path d="M12 3a14 14 0 0 0 0 18" />
            </svg>
          </template>
        </SeedButton>
      </SeedTooltip>
      <SeedTooltip v-if="showAttach" :title="attachTitle" :content="attachTip" placement="top">
        <!-- 附件：Button 圆形按钮（category=circle） -->
        <SeedButton
          type="secondary"
          category="circle"
          size="small"
          :aria-label="attachTitle || '添加附件'"
          :disabled="loading"
          @click="pickImage"
        >
          <template #icon>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
          </template>
        </SeedButton>
      </SeedTooltip>
      <SeedTooltip :content="loading ? '停止问答' : '发送'" placement="top">
        <!-- 发送：Button 圆角 + pearl；生成中切停止符，不走 loading 转圈 -->
        <SeedButton
          type="primary"
          category="rounded"
          variant="pearl"
          size="small"
          :disabled="!canSend && !loading"
          :aria-label="loading ? '停止问答' : '发送'"
          @click="onSendClick"
        >
          <template #icon>
            <svg v-if="!loading" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></svg>
            <svg v-else viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" /></svg>
          </template>
        </SeedButton>
      </SeedTooltip>
    </div>

    <input ref="imageInput" type="file" :accept="attachAccept" multiple class="ai-prompt-bar__file" @change="onImageChange" />

  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
