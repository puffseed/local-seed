<!--
  业务说明：coding-ui · 全局【数据懒加载】组件（分批渲染 + 滚动触底续载）
  - 用途：全局卡片、列表类业务的大数据量分批展示（本页数据 / 筛选结果均可）
  - 交互（参考必应壁纸库下载器的懒加载业务）：
    · 首屏渲染 batchSize 条（建议约一屏数量，如 5 列网格传 15），滚动接近底部
      （loadAhead 预载距离）自动追加下一批
    · 每批追加前经 delay 延时过渡（本地数据瞬时渲染会让分批过程不可感知，
      延时既让懒加载效果肉眼可见，也避免快速滚动时链式一次性渲染全部）
    · 滚动监听带 cooldown 冷却节流，追加后 nextTick 复测，仍在底部则定时续载
      （保证首批不满一屏 / 长列表快速滑到底时能连续加载）
    · 底部恒显【加载更多】按钮兜底（未到底时，含「正在加载…」过渡态），
      到底显示「已经到底啦（N 项）」
  - 数据源切换 / 筛选变化（source 引用变更）自动重置回首屏批次
  - 约定：业务方经作用域插槽渲染自己的卡片/列表（拿到分批后的 items），
    本组件不关心卡片样式，只负责「分批 + 触底续载 + 到底反馈」

  ========== 使用示例 ==========
  <SeedLazyLoad :source="filteredItems" :batch-size="24" unit="项">
    <template #default="{ items }">
      <div class="my-grid">
        <MyCard v-for="(item, index) in items" :key="index" :data="item" />
      </div>
    </template>
  </SeedLazyLoad>
-->
<script setup lang="ts" generic="T">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedLazyLoad' })

const props = withDefaults(
  defineProps<{
    /** 完整数据源（本页数据 / 筛选结果均可；引用变更自动重置分批进度） */
    source: T[]
    /** 每批渲染条数（也是首屏条数） */
    batchSize?: number
    /** 触底预载距离（距底部小于该值即续载） */
    loadAhead?: number
    /** 滚动触发冷却时长（ms） */
    cooldown?: number
    /** 每批追加前的过渡延时（ms），让分批加载过程可见且平滑 */
    delay?: number
    /** 到底提示文案（缺省「已经到底啦（N 单位）」） */
    endText?: string
    /** 到底提示数量单位 */
    unit?: string
  }>(),
  {
    batchSize: 24,
    loadAhead: 560,
    cooldown: 600,
    delay: 400,
    endText: '',
    unit: '项',
  },
)

defineSlots<{
  default: (slotProps: { items: T[]; visibleCount: number }) => any
}>()

/** 当前已渲染条数（从 0 起步按批次递增） */
const visibleCount = ref(props.batchSize)

/** 分批后的可见数据（作用域插槽交给业务方渲染） */
const visibleItems = computed(() => props.source.slice(0, visibleCount.value))

/** 是否还有更多可加载 */
const hasMore = computed(() => props.source.length > 0 && visibleCount.value < props.source.length)

/** 到底提示文案 */
const endTextDisplay = computed(
  () => props.endText || `已经到底啦（${props.source.length} ${props.unit}）`,
)

// puffseed：滚动续载沿用必应壁纸库的「冷却节流 + nextTick 复测 + 定时续载」模式；
// 本地数据瞬时渲染会让分批过程不可感知，故每批追加前做一次短暂延时（loading 过渡态），
// 既让懒加载效果肉眼可见，也避免快速滚动时批次连续追加造成一次性渲染全部
let lastAttempt = 0
let delayTimer: ReturnType<typeof setTimeout> | undefined
let continueTimer: ReturnType<typeof setTimeout> | undefined

/** 加载更多进行中（延时过渡态，按钮与触底续载共用） */
const loadingMore = ref(false)

/** 距页面底部是否已进入预载距离 */
function nearBottom(): boolean {
  if (typeof document === 'undefined') return false
  const doc = document.documentElement
  return doc.scrollHeight - window.innerHeight - window.scrollY <= props.loadAhead
}

function onScroll() {
  const now = Date.now()
  if (loadingMore.value) return
  if (now - lastAttempt < props.cooldown) return
  if (!nearBottom()) return
  void loadMore()
}

/** 追加一批数据：延时过渡 → 渲染 → nextTick 复测仍在底部则定时自动续载 */
async function loadMore() {
  if (!hasMore.value || loadingMore.value) return
  lastAttempt = Date.now()
  loadingMore.value = true
  await new Promise<void>((resolve) => {
    delayTimer = setTimeout(resolve, props.delay)
  })
  delayTimer = undefined
  visibleCount.value = Math.min(visibleCount.value + props.batchSize, props.source.length)
  loadingMore.value = false
  await nextTick()
  if (!hasMore.value) return
  if (continueTimer) clearTimeout(continueTimer)
  continueTimer = setTimeout(() => {
    continueTimer = undefined
    if (nearBottom()) void loadMore()
  }, props.cooldown)
}

/** 数据源切换 / 筛选变化：重置回首屏批次 */
watch(
  () => props.source,
  () => {
    visibleCount.value = props.batchSize
  },
)

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  // 首屏内容不足一屏时不会触发 scroll，挂载后主动探测一次
  void nextTick(() => {
    if (nearBottom()) void loadMore()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (delayTimer) {
    clearTimeout(delayTimer)
    delayTimer = undefined
  }
  if (continueTimer) {
    clearTimeout(continueTimer)
    continueTimer = undefined
  }
})
</script>

<template>
  <div class="senro-lazy-load">
    <!-- 分批后的数据经作用域插槽交业务方渲染 -->
    <slot :items="visibleItems" :visible-count="visibleCount" />

    <!-- 底部状态区：加载更多兜底按钮 / 到底提示 -->
    <div v-if="source.length" class="senro-lazy-load__more" aria-live="polite">
 <SeedButton v-if="hasMore" variant="pearl" :loading="loadingMore" @click="loadMore">
        {{ loadingMore ? '正在加载…' : '加载更多' }}
      </SeedButton>
      <span v-else class="senro-lazy-load__end">{{ endTextDisplay }}</span>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
