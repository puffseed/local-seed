<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SeedLogo from 'coding-kit/coding-ui/Basics/Logo/index.vue'
import { useCapabilities } from '@local-seed/composables'

defineOptions({ name: 'LocalSeedAppShell' })

const props = defineProps<{
  appName: string
}>()

const route = useRoute()
const router = useRouter()
const { showLocalInference, showLocalFs } = useCapabilities()

const navItems = computed(() => {
  const items = [
    { key: 'home', label: '首页', path: '/' },
    { key: 'workspace', label: '工作台', path: '/workspace' },
    { key: 'chat', label: '对话', path: '/chat' },
    { key: 'providers', label: '厂商', path: '/providers' },
    { key: 'knowledge', label: '知识库', path: '/knowledge' },
    { key: 'settings', label: '设置', path: '/settings' },
  ]
  if (showLocalInference.value) items.splice(5, 0, { key: 'models', label: '本地模型', path: '/models' })
  if (!showLocalFs.value) {
    return items.filter((item) => item.key !== 'models')
  }
  return items
})

/** 首页为全出血落地页（自带页头 / 页脚），壳层不渲染侧边栏 */
const showSide = computed(() => route.path !== '/')

function handleNav(path: string) {
  void router.push(path)
}
</script>

<template>
  <div class="ls-shell">
    <aside v-if="showSide" class="ls-shell__side">
      <div class="ls-shell__brand">
        <SeedLogo mode="fancy" :text="props.appName" :size="24" />
      </div>
      <nav class="ls-shell__nav">
        <button
          v-for="item in navItems"
          :key="item.key"
          type="button"
          class="ls-shell__nav-item"
          :class="{ 'ls-shell__nav-item--active': route.path === item.path }"
          @click="handleNav(item.path)"
        >
          {{ item.label }}
        </button>
      </nav>
    </aside>
    <main class="ls-shell__main" :class="{ 'ls-shell__main--bleed': !showSide }">
      <slot />
    </main>
  </div>
</template>

<style lang="scss" scoped>
.ls-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg);
  color: var(--main-text);

  &__side {
    width: 220px;
    padding: var(--size-16);
    background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: var(--size-16);
  }

  &__brand {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--size-4);

    span {
      color: var(--secondary-text);
      font-size: var(--fs-12);
      line-height: var(--lh-20);
    }
  }

  &__nav {
    display: flex;
    flex-direction: column;
    gap: var(--size-6);
  }

  &__nav-item {
    border: 0;
    background: transparent;
    text-align: left;
    padding: var(--size-8) var(--size-10);
    border-radius: var(--size-8);
    color: var(--main-text);
    cursor: pointer;
    font-size: var(--fs-14);
    line-height: var(--lh-22);

    &--active,
    &:hover {
      background: var(--primary-bg);
      color: var(--primary);
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
    padding: var(--size-20);

    /* 首页等全出血落地页（无侧边栏）：去掉壳层内边距，交给页面自身布局 */
    &--bleed {
      padding: 0;
    }
  }
}
</style>
