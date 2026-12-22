<!--
  业务说明：首页编排层（参考 LocalOrator views/Home/index.vue）
  - 页头：品牌 + SeedTabs chip 锚点分类切换（滚动高亮当前模块）+ 开始体验入口
  - 主内容按模块平铺：Hero / Features / Flow / Audience / Download / About
  - SeedMarquee 站点公告 + SeedBackToTop 置顶
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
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

const navTabItems = computed<HomeTabItem[]>(() =>
  SECTION_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
)

const activeSection = ref<HomeSection>('home')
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
    <header class="ls-home__header">
      <strong class="ls-home__brand">LocalSeed</strong>
      <SeedTabs
        class="ls-home__tabs"
        variant="chip"
        size="small"
        :items="navTabItems"
        :model-value="activeSection"
        aria-label="首页分类切换"
        @change="onNavTab"
      />
      <SeedButton type="primary" size="small" variant="pearl" @click="goWorkspace">开始体验</SeedButton>
    </header>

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

    <SeedBackToTop />
    <SeedBackground />
  </div>
</template>

<style lang="scss" scoped>
.ls-home {
  position: relative;
  min-height: 100vh;
  background: var(--bg);
  color: var(--main-text);

  &__header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: var(--size-16);
    padding: var(--size-10) var(--size-20);
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
  }

  &__brand {
    color: var(--title);
    font-size: var(--fs-16);
    line-height: var(--lh-24);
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
