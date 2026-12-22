<!--
  业务说明：工作台（参考 LocalOrator 工作台壳层的「模式划分」思路，本仓划分为【日常】【工作】两个 tabs）
  - 页头：标题 + SeedTabs 切换日常 / 工作；SeedBlurWipe 过渡
  - 日常：对话入口（新会话 / 继续最近会话 → 对话页）+ 知识库速查入口
  - 工作：厂商管理 / 本地模型（桌面端） / 设置中心 等配置与维护入口
  - 能力由 useCapabilities 运行时探测裁剪：Web 端不渲染本地模型入口
-->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCapabilities, useChat } from '@local-seed/composables'

defineOptions({ name: 'LocalSeedWorkspacePage' })

type WorkspaceTab = 'daily' | 'work'

/** SeedTabs 选项形状（与 coding-kit Tabs TabItem 兼容的本地最小类型） */
interface WorkspaceTabItem {
  value: string
  label: string
}

const router = useRouter()
const { showLocalInference, showLocalFs } = useCapabilities()
const { store } = useChat()

const activeTab = ref<WorkspaceTab>('daily')
const wipeRef = ref<{ play: (direction?: 'ltr' | 'rtl') => Promise<void> } | null>(null)

const tabItems = computed<WorkspaceTabItem[]>(() => [
  { value: 'daily', label: '日常' },
  { value: 'work', label: '工作' },
])

async function onTabChange(name: string) {
  const next = name as WorkspaceTab
  if (next === activeTab.value) return
  await wipeRef.value?.play('ltr')
  activeTab.value = next
}

function go(path: string) {
  void router.push(path)
}

const latestSession = computed(() => store.value.sessions[0])

/* ===== 日常：面向「用」——对话与信息获取 ===== */
const dailyEntries = computed(() => [
  {
    key: 'chat-new',
    title: latestSession.value ? `继续会话：${latestSession.value.title}` : '开始新对话',
    desc: '进入对话页，流式渲染、多会话管理、上下文自动裁剪。',
    path: '/chat',
    cta: latestSession.value ? '继续对话' : '开始对话',
  },
  {
    key: 'knowledge',
    title: '知识库',
    desc: '文档导入、切片检索与引用溯源（RAG 全链路 v0.5 接入，当前保留入口）。',
    path: '/knowledge',
    cta: '进入知识库',
  },
])

/* ===== 工作：面向「配」——厂商、模型与系统设置 ===== */
const workEntries = computed(() => {
  const items = [
    {
      key: 'providers',
      title: '厂商管理',
      desc: '新增 / 编辑厂商与 API Key（密钥只写不读），连通性一键检测，模型目录维护。',
      path: '/providers',
      cta: '管理厂商',
    },
  ]
  if (showLocalInference.value) {
    items.push({
      key: 'models',
      title: '本地模型',
      desc: '扫描本机 Ollama 模型、查看运行态与推理速度，仅桌面端可用。',
      path: '/models',
      cta: '管理模型',
    })
  }
  items.push({
    key: 'settings',
    title: '设置中心',
    desc: '外观主题、密钥保管方式、本地推理能力等运行时设置。',
    path: '/settings',
    cta: '打开设置',
  })
  return items
})
</script>

<template>
  <div class="ls-workspace">
    <SeedBlurWipe ref="wipeRef" :duration="1200" :blur="14" />

    <header class="ls-workspace__header">
      <div class="ls-workspace__heading">
        <h1>工作台</h1>
        <p>{{ showLocalFs ? '桌面端 · 全能力' : '网页端 · 在线能力' }}</p>
      </div>
      <SeedTabs
        variant="slider"
        size="default"
        :items="tabItems"
        :model-value="activeTab"
        aria-label="工作台分区切换"
        @change="onTabChange"
      />
    </header>

    <main class="ls-workspace__body">
      <template v-if="activeTab === 'daily'">
        <section class="ls-workspace__grid">
          <article v-for="entry in dailyEntries" :key="entry.key" class="ls-workspace__card">
            <h2>{{ entry.title }}</h2>
            <p>{{ entry.desc }}</p>
            <SeedButton type="primary" @click="go(entry.path)">{{ entry.cta }}</SeedButton>
          </article>
        </section>
      </template>

      <template v-else>
        <section class="ls-workspace__grid">
          <article v-for="entry in workEntries" :key="entry.key" class="ls-workspace__card">
            <h2>{{ entry.title }}</h2>
            <p>{{ entry.desc }}</p>
            <SeedButton type="secondary" @click="go(entry.path)">{{ entry.cta }}</SeedButton>
          </article>
        </section>
      </template>
    </main>
  </div>
</template>

<style lang="scss" scoped>
.ls-workspace {
  position: relative;
  /* 文档级滚动被 Reset 禁用：100vh 列布局，滚动由 __body 内滚承担 */
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--main-text);

  &__header {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--size-16);
    flex-wrap: wrap;
    padding: var(--size-12) var(--size-24);
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    border-bottom: 1px solid var(--border);
  }

  &__heading {
    h1 {
      margin: 0;
      color: var(--title);
      font-size: var(--fs-20, 20px);
      line-height: var(--lh-28);
    }

    p {
      margin: 0;
      color: var(--secondary-text);
      font-size: var(--fs-12);
      line-height: var(--lh-20);
    }
  }

  &__body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: var(--size-24);
  }

  &__grid {
    max-width: 960px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: var(--size-16);
  }

  &__card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
    padding: var(--size-20);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--size-12);

    h2 {
      margin: 0;
      color: var(--title);
      font-size: var(--fs-16);
      line-height: var(--lh-24);
      word-break: break-all;
    }

    p {
      flex: 1;
      margin: 0;
      color: var(--secondary-text);
      font-size: var(--fs-13, 13px);
      line-height: var(--lh-22);
    }
  }
}
</style>
