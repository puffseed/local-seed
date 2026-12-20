<!--
  业务说明：coding-ui · 【Calendar 日历】
  - 能力：月视图 · 今日高亮 · 事件标记/悬停文案 · 默认折叠，点击标题区展开月网格 · 底部事件摘要
  - 交互：对齐参考卡——header 全幅 checkbox 控制展开；默认收起（grid 中间行 0fr）
  - 外观：厚描边 + 右上年份 notch + 凹角；全部艺术色经组件 Token 取自主题 Token
    （--primary / --surface-secondary / --title / --secondary-text / --white / --overlay /
    --shadow-md 等），浅色 / 深色 / 特色主题切换自动联动换肤，无恒定硬编码色
  - 约定：v-model 绑定选中日期（YYYY-MM-DD）；events 为日期→文案映射

  ========== 使用示例 ==========
  <SeedCalendar v-model="day" :events="{ '2026-10-20': 'Meeting' }" />
  <SeedCalendar month="2026-10" :default-expanded="true" />
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'SeedCalendar' })


const model = defineModel<string>({ default: '' })

const props = withDefaults(
  defineProps<{
    /** 初始展示年月（YYYY-MM）；默认当天所在月 */
    month?: string
    /** 事件：日期键 YYYY-MM-DD → 文案 */
    events?: Record<string, string>
    /** 默认是否展开月网格（缺省 false = 折叠） */
    defaultExpanded?: boolean
  }>(),
  {
    month: '',
    events: () => ({}),
    defaultExpanded: false,
  },
)

const emit = defineEmits<{
  change: [date: string]
  'panel-change': [month: string]
  'expand-change': [expanded: boolean]
}>()

const expanded = ref(props.defaultExpanded)

watch(
  () => props.defaultExpanded,
  (v) => {
    expanded.value = v
  },
)

watch(
  () => props.month,
  (v) => {
    if (v) viewMonth.value = v
  },
)

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const viewMonth = ref(
  props.month || (model.value ? model.value.slice(0, 7) : todayStr().slice(0, 7)),
)

const year = computed(() => Number(viewMonth.value.slice(0, 4)))
const monthNum = computed(() => Number(viewMonth.value.slice(5, 7)))

/** 中文月份名 */
const monthLabel = computed(() => {
  const names = [
    '一月',
    '二月',
    '三月',
    '四月',
    '五月',
    '六月',
    '七月',
    '八月',
    '九月',
    '十月',
    '十一月',
    '十二月',
  ]
  return names[monthNum.value - 1] || viewMonth.value
})

/** 周起始：周一 */
const weekdays = ['一', '二', '三', '四', '五', '六', '日']

const cells = computed(() => {
  const y = year.value
  const m = monthNum.value
  const first = new Date(y, m - 1, 1)
  let start = first.getDay() - 1
  if (start < 0) start = 6
  const daysInMonth = new Date(y, m, 0).getDate()
  const list: Array<{ day: number | null; date?: string }> = []
  for (let i = 0; i < start; i += 1) list.push({ day: null })
  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    list.push({ day: d, date })
  }
  while (list.length % 7 !== 0) list.push({ day: null })
  while (list.length < 42) list.push({ day: null })
  return list
})

const footerEvents = computed(() => {
  const today = todayStr()
  const rows: Array<{ date: string; label: string; text: string }> = [
    {
      date: today,
      label: '今天',
      text: props.events[today] || '暂无日程',
    },
  ]
  for (const [date, text] of Object.entries(props.events)) {
    if (date === today) continue
    if (date.startsWith(viewMonth.value)) {
      rows.push({
        date,
        label: `${Number(date.slice(8))} / ${monthNum.value}`,
        text,
      })
    }
  }
  return rows.slice(0, 4)
})

function pick(date?: string) {
  if (!date) return
  model.value = date
  emit('change', date)
}

function onExpandChange(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  expanded.value = checked
  emit('expand-change', checked)
}
</script>

<template>
  <div
    class="senro-calendar"
    :class="{ 'is-expanded': expanded }"
    :style="{ '--senro-cal-status': `'${year}'` }"
  >
    <div class="senro-calendar__corner senro-calendar__corner--1" aria-hidden="true" />
    <div class="senro-calendar__corner senro-calendar__corner--2" aria-hidden="true" />

    <header class="senro-calendar__header">
      <input
        class="senro-calendar__expand"
        type="checkbox"
        :checked="expanded"
        :aria-expanded="expanded"
        aria-label="展开或收起月视图"
        @change="onExpandChange"
      />
      <span class="senro-calendar__month">{{ monthLabel }}</span>
    </header>

    <div class="senro-calendar__body" :aria-hidden="!expanded">
      <div v-for="(w, wi) in weekdays" :key="`w-${wi}`" class="senro-calendar__weekday">{{ w }}</div>
      <button
        v-for="(cell, i) in cells"
        :key="i"
        type="button"
        class="senro-calendar__date"
        :class="{
          'is-empty': !cell.day,
          'is-today': cell.date === todayStr(),
          'is-event': !!(cell.date && events[cell.date]),
          'is-selected': cell.date === model,
        }"
        :disabled="!cell.day || !expanded"
        :tabindex="expanded && cell.day ? 0 : -1"
        :style="
          cell.date && events[cell.date]
            ? { '--senro-cal-event': `'${events[cell.date]}'` }
            : undefined
        "
        @click="pick(cell.date)"
      >
        {{ cell.day || '' }}
      </button>
    </div>

    <footer class="senro-calendar__footer">
      <div v-for="row in footerEvents" :key="row.date" class="senro-calendar__event">
        <span class="senro-calendar__event-date">{{ row.label }}</span>
        <span class="senro-calendar__event-text">{{ row.text }}</span>
      </div>
    </footer>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
