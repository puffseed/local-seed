<!--
  业务说明：全局鼠标点击彩蛋（社会主义核心价值观）
  - 参考经典前端小案例（utils coreSocialistValues）：点击页面任意位置，
    在点击处弹出一个词汇并上浮淡出（富强 / 民主 / 文明 / 和谐 …共 12 词按序循环）
  - 全局挂载（app.vue ClientOnly 内），所有页面生效；纯视觉层：
    pointer-events: none 不影响任何交互，1.2s 后自动移除
  - 与旧案例的实现差异：Vue 生命周期管理监听、CSS 动画替代 setInterval、
    词汇宽度自适应水平居中（原案例固定 -30px 长词会偏移）
  - SSR 安全：document 监听全部在 onMounted 建立
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

defineOptions({ name: 'SeedClickPop' })


const props = withDefaults(
  defineProps<{
    /** 点击弹出的文案池（按序循环）；不传则用内置 12 词 */
    words?: string[]
    /** 是否启用全局点击彩蛋 */
    enabled?: boolean
  }>(),
  {
    words: undefined,
    enabled: true,
  },
)

/** 内置默认文案池（可被 props.words 覆盖） */
const DEFAULT_WORDS = [
  '富强',
  '民主',
  '文明',
  '和谐',
  '自由',
  '平等',
  '公正',
  '法治',
  '爱国',
  '敬业',
  '诚信',
  '友善',
]

/** 生命周期内按序取词的游标 */
let valueIndex = 0

/** 上浮动画时长（ms），与 CSS 动画保持一致 */
const POP_DURATION = 1200

function onGlobalClick(event: MouseEvent) {
  if (!props.enabled) return
  // 仅响应鼠标左键（右键 / 侧键不触发）
  if (event.button !== 0) return
  const pool = props.words?.length ? props.words : DEFAULT_WORDS
  const word = pool[valueIndex % pool.length]
  valueIndex = (valueIndex + 1) % pool.length

  const el = document.createElement('span')
  el.className = 'senro-click-pop'
  el.textContent = word
  // 字号在 11–15px 间随机，增加灵动感（保持轻量不喧宾夺主）
  const fontSize = 11 + Math.round(Math.random() * 4)
  // 水平以点击点为中心（按字号近似估算词宽），垂直略高于指针
  // puffseed：fixed + clientX/clientY 视口坐标——absolute + pageY 会把词汇钉在文档深处，
  // 在点击点之后发生页面收缩（如后台模块收起）时撑住文档高度，导致滚动无法钳制、视口停在空白区
  const halfWidth = (word.length * fontSize) / 2
  el.style.left = `${event.clientX - halfWidth}px`
  el.style.top = `${event.clientY - fontSize - 6}px`
  el.style.fontSize = `${fontSize}px`
  document.body.appendChild(el)

  // 动画结束后自动清理
  setTimeout(() => el.remove(), POP_DURATION)
}

onMounted(() => {
  document.addEventListener('click', onGlobalClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onGlobalClick)
})
</script>

<template>
  <!-- 纯逻辑组件：不渲染任何节点，词汇直接挂载到 body -->
  <span v-show="false" aria-hidden="true" />
</template>

<style lang="scss" src="./index.scss"></style>
