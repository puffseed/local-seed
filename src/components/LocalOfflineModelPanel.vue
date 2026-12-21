<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from '@/coding-ui/Notices/Toast/index.vue'
import {
  OFFLINE_VENDORS,
  DEFAULT_OFFLINE_VENDOR_ID,
  getOfflineModelsByVendor,
  getOfflineModel,
  recommendOfflineModel,
  type OfflineModel,
} from '@/config/offlineModels'
import { useLocalOfflineModel, type LocalModelEntry } from '@/composables/useLocalOfflineModel'
import ProgressBar from '@/coding-ui/Datas/ProgressBar/index.vue'
import AppIcon from '@/components/AppIcon.vue'

defineOptions({ name: 'LocalOfflineModelPanel' })

const emit = defineEmits<{ 'downloading-change': [value: boolean] }>()

const { notify } = useToast()
const {
  modelId,
  model,
  systemInfo,
  localModels,
  progress,
  downloading,
  error,
  refresh,
  selectModel,
  savedPath,
  download,
} = useLocalOfflineModel()

watch(downloading, (value) => emit('downloading-change', value))

/* 当前厂商（厂商行触发后，模型列表联动显示该厂商模型） */
const activeVendorId = ref(DEFAULT_OFFLINE_VENDOR_ID)
const vendorModels = computed(() => getOfflineModelsByVendor(activeVendorId.value))

/* 按当前厂商 + 本机内存推荐模型（厂商未取到系统信息时回退其首个模型） */
const vendorRecommended = computed(() => {
  if (!systemInfo.value) return getOfflineModelsByVendor(activeVendorId.value)[0] ?? model.value
  return recommendOfflineModel(systemInfo.value.totalMemoryGB, activeVendorId.value)
})

function selectVendor(id: string) {
  activeVendorId.value = id
  /* 厂商默认选中该厂商首个模型，状态区与列表联动 */
  const first = getOfflineModelsByVendor(id)[0]
  if (first) selectModel(first.id)
}

/** 系统信息悬停文案：桌面端回显本机软硬件；探测失败时显式说明 */
const systemText = computed(() => {
  const info = systemInfo.value
  if (!info) return '未获取到本机系统信息'
  const osName = info.platform === 'win32' ? 'Windows' : info.platform === 'darwin' ? 'macOS' : info.platform
  return `${osName} ${info.arch} · 内存 ${info.totalMemoryGB} GB · ${info.cpuCount} 核`
})

/** 模型行的本机状态：未下载显示「下载模型」，已下载回显模型位置（悬停提示） */
function entryOf(id: string): LocalModelEntry | undefined {
  return localModels.value.find((entry) => entry.id === id)
}

/** 已下载模型的位置提示：回显本机路径 */
function modelLocationText(id: string): string {
  const entry = entryOf(id)
  if (!entry?.exists) return ''
  return entry.path || ''
}

/** 当前行触发的下载（下载中在对应行回显进度条，其余行禁用） */
const downloadingId = ref('')

/** 下载完成提示音（Web Audio 短促上行双音，无外部资源） */
function playDownloadDoneSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    ;[660, 880].forEach((freq, index) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + index * 0.15)
      gain.gain.exponentialRampToValueAtTime(0.18, now + index * 0.15 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.15 + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + index * 0.15)
      osc.stop(now + index * 0.15 + 0.25)
    })
    window.setTimeout(() => void ctx.close(), 700)
  } catch {
    // 音频不可用时静默跳过
  }
}

/** 官方标称大小 → 本机实际大小展示：已下载回显真实文件大小，未下载回显标称 */
function modelSizeText(id: string): string {
  const entry = entryOf(id)
  if (entry?.exists && entry.bytes > 0) return formatSize(entry.bytes)
  return getOfflineModelsByVendor(activeVendorId.value).find((m) => m.id === id)?.size || ''
}

function formatSize(bytes: number) {
  if (!bytes) return '--'
  return bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${Math.round(bytes / 1024 ** 2)} MB`
}

/** 点选模型行：仅切换面板选中，不启用；启用走两条路——下载完成后自动启用，或离线模式下经输入条模型下拉主动选择 */
function handleSelectModel(id: string) {
  selectModel(id)
}

/** 模型自检：校验本机文件（对应 API Key 的「连接测试」） */
async function handleSelfCheck() {
  const bridge = window.desktop
  if (!bridge) return
  const path = savedPath.value
  if (!path) {
    notify('请先下载模型，再进行自检')
    return
  }
  try {
    const state = await bridge.checkModelFile(path)
    if (state.exists && state.size > 0) notify(`模型自检通过 · ${formatSize(state.size)}`)
    else notify('模型文件不可用，请重新下载')
  } catch {
    notify('模型自检失败，请检查文件路径')
  }
}

onMounted(() => {
  void refresh()
})

defineExpose({ refresh })

async function handleDownloadItem(item: OfflineModel) {
  if (downloading.value) return
  downloadingId.value = item.id
  try {
    await download(item)
    if (!error.value && entryOf(item.id)?.exists) {
      notify(`「${item.id}」已下载到本机`)
      playDownloadDoneSound()
    }
  } finally {
    downloadingId.value = ''
  }
}
</script>

<template>
  <div class="offline-model">
    <SeedMessage type="info" class="offline-model__tip">
      模型仅下载到本机，不上传服务器；国内网络优先镜像源，失败回退官方源。
    </SeedMessage>

    <!-- 离线模型：厂商选择（品牌 LOGO + 名称），触发后下方模型列表联动；推荐模型在标题右侧（系统支持小图标悬停查看） -->
    <section class="offline-model__section">
      <div class="offline-model__label-row">
        <span class="offline-model__label">离线模型</span>
        <span class="offline-model__label-flex" aria-hidden="true" />
        <SeedTooltip :content="systemText" placement="top" :z-index="3300">
          <span class="offline-model__path-mark" aria-label="当前系统信息">
            <AppIcon name="cpu" :size="14" :stroke-width="2" />
          </span>
        </SeedTooltip>
        <span class="offline-model__hint">
          推荐模型：<strong>{{ vendorRecommended.id }}</strong>（{{ vendorRecommended.size }}）
        </span>
      </div>
      <div class="offline-model__status">
        <em class="offline-model__tag">{{ model.id }}</em>
        <em class="offline-model__badge">官方可下载</em>
        <a :href="model.officialPage" target="_blank" rel="noopener noreferrer">官方模型页</a>
        <!-- 模型自检（对应 API Key 的「连接测试」）：校验本机文件可用性与大小 -->
        <SeedTooltip content="校验本机模型文件可用性" placement="top" :z-index="3300">
          <SeedButton type="secondary" variant="plain" size="small" :disabled="downloading" @click="handleSelfCheck">
            模型自检
          </SeedButton>
        </SeedTooltip>
      </div>
      <div class="offline-model__vendors" role="tablist" aria-label="模型厂商选择">
        <button
          v-for="vendor in OFFLINE_VENDORS"
          :key="vendor.id"
          type="button"
          class="offline-model__vendor"
          :class="{ 'offline-model__vendor--active': vendor.id === activeVendorId }"
          role="tab"
          :aria-selected="vendor.id === activeVendorId"
          @click="selectVendor(vendor.id)"
        >
          <img class="offline-model__vendor-logo" :src="vendor.logo" :alt="`${vendor.name} LOGO`" />
          <span>{{ vendor.name }}</span>
        </button>
      </div>
    </section>

    <!-- 模型列表（随厂商联动；含下载状态：未下载「下载模型」，已下载悬停位置图标查看路径） -->
    <section class="offline-model__section">
      <div class="offline-model__label">模型列表</div>
      <ul class="offline-model__list">
        <li v-for="item in vendorModels" :key="item.id" :class="{ 'offline-model__item--active': item.id === modelId }">
          <button type="button" class="offline-model__item" @click="handleSelectModel(item.id)">
            <span class="offline-model__item-name">{{ item.id }}</span>
            <span class="offline-model__item-meta">{{ modelSizeText(item.id) }} · {{ item.note }}</span>
            <em v-if="item.id === vendorRecommended.id" class="offline-model__badge">推荐</em>
            <em v-if="item.id === modelId" class="offline-model__badge">当前</em>
          </button>
          <SeedTooltip
            v-if="entryOf(item.id)?.exists"
            :content="modelLocationText(item.id)"
            placement="top"
            :z-index="3300"
          >
            <span class="offline-model__path-mark" aria-label="模型所在位置">
              已下载
              <AppIcon name="info" :size="14" :stroke-width="2" />
            </span>
          </SeedTooltip>
          <SeedButton
            v-else
            type="secondary"
            variant="plain"
            size="small"
            :loading="downloadingId === item.id"
            :disabled="downloading"
            @click="handleDownloadItem(item)"
          >
            {{ downloadingId === item.id ? '下载中…' : '下载模型' }}
          </SeedButton>
          <!-- 下载中：当前行下方回显进度条 -->
          <ProgressBar
            v-if="downloadingId === item.id"
            class="offline-model__row-progress"
            :model-value="progress"
            striped
          />
        </li>
      </ul>
    </section>

    <SeedMessage v-if="error" type="error" class="offline-model__tip">{{ error }}</SeedMessage>
  </div>
</template>

<style lang="scss" scoped>
.offline-model {
  display: flex;
  flex-direction: column;
  gap: var(--size-16);
}

.offline-model__tip {
  --fs-message: var(--fs-12);
}

.offline-model__section {
  display: flex;
  flex-direction: column;
  gap: var(--size-8);
}

.offline-model__label {
  color: var(--main-text);
  font-size: var(--fs-14);
  line-height: var(--lh-22);
  font-weight: 600;
}

.offline-model__status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--size-8);

  strong {
    color: var(--title);
    font-size: var(--fs-14);
    line-height: var(--lh-22);
  }

  a {
    color: var(--primary);
    font-size: var(--fs-12);
    line-height: var(--lh-20);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

/* 厂商选择行（品牌 LOGO + 名称；选中态主色描边） */
.offline-model__vendors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--size-8);
}

.offline-model__vendor {
  display: inline-flex;
  align-items: center;
  gap: var(--size-6);
  padding: var(--size-4) var(--size-10);
  border: var(--border-1) solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--main-text);
  font-family: inherit;
  font-size: var(--fs-12);
  line-height: var(--lh-20);
  cursor: pointer;
  transition: border-color var(--dur-fast) ease, color var(--dur-fast) ease;

  &:hover {
    border-color: var(--primary-border);
    color: var(--primary);
  }
}

.offline-model__vendor--active {
  border-color: var(--primary-border);
  background: var(--primary-bg);
  color: var(--primary);
  font-weight: 600;
}

.offline-model__vendor-logo {
  width: 16px;
  height: 16px;
  object-fit: contain;
}

/* 标题行（标题 + 弹性占位 + 右侧推荐模型） */
.offline-model__label-row {
  display: flex;
  align-items: center;
  gap: var(--size-8);
}

.offline-model__label-flex {
  flex: 1;
}

/* 选中模型 ID 标签 */
.offline-model__tag {
  padding: 0 var(--size-8);
  border: var(--border-1) solid var(--primary-border);
  border-radius: var(--radius-sm);
  background: var(--primary-bg);
  color: var(--primary);
  font-size: var(--fs-12);
  font-style: normal;
  font-weight: 600;
  line-height: var(--lh-20);
}

.offline-model__badge {
  padding: 0 var(--size-6);
  border: var(--border-1) solid var(--primary-border);
  border-radius: var(--radius-pill);
  background: var(--primary-bg);
  color: var(--primary);
  font-size: var(--fs-11, 11px);
  font-style: normal;
  line-height: 18px;
}

.offline-model__hint {
  color: var(--secondary-text);
  font-size: var(--fs-12);
  line-height: var(--lh-20);
}

.offline-model__list {
  display: flex;
  flex-direction: column;
  gap: var(--size-4);
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--size-8);
    padding: var(--size-8);
    border: var(--border-1) solid var(--border);
    border-radius: var(--radius-sm);
  }

  li.offline-model__item--active {
    border-color: var(--primary-border);
    background: var(--primary-bg);
  }

  a {
    color: var(--primary);
    font-size: var(--fs-12);
    line-height: var(--lh-20);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

.offline-model__item {
  display: flex;
  align-items: center;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--size-8);
  padding: 0;
  border: none;
  background: none;
  color: var(--main-text);
  font-family: inherit;
  font-size: var(--fs-12);
  line-height: var(--lh-20);
  text-align: left;
  cursor: pointer;
}

.offline-model__item-name {
  font-weight: 600;
}

.offline-model__item-meta {
  color: var(--secondary-text);
}

/* 下载行内进度条：整行宽、位于模型信息下方 */
.offline-model__row-progress {
  flex-basis: 100%;
  width: 100%;
}

/* 已下载行的「已下载 + 提示图标」：悬停查看本机路径 */
.offline-model__path-mark {
  display: inline-flex;
  align-items: center;
  gap: var(--size-4);
  color: var(--secondary-text);
  font-size: var(--fs-12);
  line-height: var(--lh-20);
  cursor: help;

  &:hover {
    color: var(--primary);
  }
}
</style>
