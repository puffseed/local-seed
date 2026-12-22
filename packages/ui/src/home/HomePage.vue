<!--
  业务说明：首页编排层（参考 LocalOrator views/Home/index.vue）
  - 页头：品牌 + SeedTabs chip 锚点分类切换（滚动高亮当前模块）+ 开始体验入口
  - 主内容按模块平铺：Hero / Features / Flow / Audience / Download / About
  - SeedMarquee 站点公告 + SeedBackToTop 置顶
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import SeedLogo from 'coding-kit/coding-ui/Basics/Logo/index.vue'
import AppearanceThemeDialog from 'coding-kit/coding-ui/Others/Appearances/AppearanceThemeDialog.vue'
import { SECTION_OPTIONS, sectionDomId, type HomeSection } from './sections'
import HomeHero from './HomeHero.vue'
import HomeFeatures from './HomeFeatures.vue'
import HomeFlow from './HomeFlow.vue'
import HomeAudience from './HomeAudience.vue'
import HomeDownload from './HomeDownload.vue'
import HomeAbout from './HomeAbout.vue'

defineOptions({ name: 'LocalSeedHomePage' })

/** SeedTabs 选项形状（与 coding-kit Tabs TabItem 兼容的本地最小类型） */
interface HomeTabItem {
  value: string
  label: string
}

const router = useRouter()

/** 内滚容器引用：SeedBackToTop 回顶目标（文档级滚动已被 coding-kit Reset 禁用） */
const scrollElRef = ref<HTMLElement | null>(null)

const navTabItems = computed<HomeTabItem[]>(() =>
  SECTION_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
)

const activeSection = ref<HomeSection>('home')
const appearanceVisible = ref(false)
let observer: IntersectionObserver | null = null

function onNavTab(name: string) {
  const target = document.getElementById(sectionDomId(name as HomeSection))
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  activeSection.value = name as HomeSection
}

function goWorkspace() {
  void router.push('/workspace')
}

function goProviders() {
  void router.push('/providers')
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = entry.target.id.replace('home-section-', '') as HomeSection
          activeSection.value = id
        }
      }
    },
    { rootMargin: '-40% 0px -50% 0px' },
  )
  for (const opt of SECTION_OPTIONS) {
    const el = document.getElementById(sectionDomId(opt.value))
    if (el) observer.observe(el)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

const MARQUEE_MESSAGES = [
  'LocalSeed · 普菲森德开源 AI 应用底座，一套内核双端运行',
  '桌面端密钥进 OS 凭据库，前端永远拿不到明文',
  'M0 骨架已落地：Transport 契约 / 双端空壳 / 模拟流式对话 / SQLite 会话表',
]
</script>

<template>
  <div class="ls-home">
    <!-- 背景纹：细密方格 + 顶部径向渐隐；z-index 0 垫底，内容容器 z-index 1 置于其上 -->
    <SeedBackground class="ls-home__bg" />

    <header class="ls-home__header">
      <SeedLogo mode="fancy" text="LocalSeed" :size="26" />
      <SeedTabs
        class="ls-home__tabs"
        variant="chip"
        size="small"
        :items="navTabItems"
        :model-value="activeSection"
        aria-label="首页分类切换"
        @change="onNavTab"
      />
      <!-- 外观切换入口：主题弹窗（auto / 浅色 / 深色 + 特色主题），存储键由 bootstrap 的 codingUI 插件配置 -->
      <SeedTooltip content="切换外观" placement="bottom">
        <SeedButton
          type="secondary"
          size="small"
          category="circle"
          aria-label="切换外观"
          @click="appearanceVisible = true"
        >
          <template #icon>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M8 2a6 6 0 1 0 0 12c.9 0 1.3-.6 1.3-1.2 0-.7-.5-1-.9-1.4-.4-.4-.6-.7-.6-1.2 0-1 .8-1.7 1.9-1.7h1A3.6 3.6 0 0 0 14.3 5.3C14.3 3.4 11.6 2 8 2Z" />
              <circle cx="5.4" cy="5.6" r="0.9" fill="currentColor" stroke="none" />
              <circle cx="8" cy="4.6" r="0.9" fill="currentColor" stroke="none" />
              <circle cx="10.6" cy="5.6" r="0.9" fill="currentColor" stroke="none" />
            </svg>
          </template>
        </SeedButton>
      </SeedTooltip>
    </header>

    <!--
      内滚容器：coding-kit Reset 禁用了文档级滚动（html/body overflow:hidden），
      滚动条必须出现在本容器右缘；页头固定在容器之外，不参与滚动
    -->
    <div ref="scrollElRef" class="ls-home__scroll">
      <main class="ls-home__main">
        <SeedMarquee
          class="ls-home__marquee"
          :messages="MARQUEE_MESSAGES"
          :speed="48"
          dismiss-key="senro:local-seed:home-marquee:v1"
          aria-label="站点滚动公告"
        />
        <HomeHero :id="sectionDomId('home')" @start="goWorkspace" @providers="goProviders" />
        <HomeFeatures :id="sectionDomId('features')" />
        <HomeFlow :id="sectionDomId('flow')" />
        <HomeAudience :id="sectionDomId('audience')" />
        <HomeDownload :id="sectionDomId('download')" />
        <HomeAbout :id="sectionDomId('about')" @start="goWorkspace" />
      </main>

      <footer class="ls-home__footer">
        <span>普菲森德开源 · senro · LocalSeed</span>
        <span>Apache-2.0 / MIT</span>
      </footer>
    </div>

    <SeedBackToTop :target="scrollElRef" />
    <AppearanceThemeDialog v-model="appearanceVisible" />
  </div>
</template>

<style lang="scss" scoped>
.ls-home {
  position: relative;
  /* 文档级滚动被 Reset 禁用：本页为 100vh 列布局，滚动由 __scroll 内滚容器承担 */
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--main-text);

  &__bg {
    z-index: 0;
  }

  &__header {
    z-index: 2;
    flex: none;
    height: 56px;
    display: flex;
    align-items: center;
    gap: var(--size-16);
    padding: 0 var(--size-20);
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    border-bottom: 1px solid var(--border);
  }

  &__scroll {
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  &__tabs {
    flex: 1;
    display: flex;
    justify-content: center;
  }

  &__main {
    position: relative;
    z-index: 1;
  }

  &__marquee {
    margin-bottom: var(--size-8);
  }

  &__footer {
    position: relative;
    z-index: 1;
    display: flex;
    justify-content: space-between;
    gap: var(--size-12);
    flex-wrap: wrap;
    padding: var(--size-16) var(--size-20);
    border-top: 1px solid var(--border);
    color: var(--secondary-text);
    font-size: var(--fs-12);
    line-height: var(--lh-20);
  }
}
</style>

<!-- 区块标题为各子模块共用 class，需跨组件生效，走非 scoped 样式块 -->
<style lang="scss">
.ls-section-title {
  max-width: 960px;
  margin: 0 auto var(--size-16);
  padding: 0 var(--size-20);
  color: var(--title);
  font-size: var(--fs-20, 20px);
  line-height: var(--lh-28);
}
</style>
