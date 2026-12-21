<!--
  业务说明：全局【日期时间】组件（coding-ui，自绘日历选择面板）
  - 展示：输入框形态触发器（同全局【输入框】视觉），面板为自绘日历：
    日格 = 公历日 + 副标签（节日 > 节气 > 农历日，农历换算内联于本组件）
  - 视图层级：日视图 ⇄ 月视图（第一次触发切换）⇄ 年视图（第二次触发切换），层级头可逐级回退
  - 悬停：日格浅色圆形底反馈；选中日为主色圆形；今日描边标识
  - 交互：面板 Teleport 到 body（fixed 定位，空间不足自动上翻、横向收拢）；
    外部点击 / Esc 关闭；底部时间以悬浮框选择时 / 分（默认展示当前系统时间），清除 / 今天快捷操作
  - 滚轮：悬停面板头部（年月行）上下滚动步进年份——上滚上一年 / 下滚下一年
    （年视图步进十年段）；日 / 月视图跨年时视图联动
  - 值格式：YYYY-MM-DDTHH:mm（datetime-local 标准值，可直接 new Date(value) 解析）
  - 年月类型（type="month"）：面板直入月视图，选中月份即提交 YYYY-MM 值并关闭；
    触发器显示 YYYY-MM；无底部时间行（简历起止年月等场景）
  - 日期类型（type="date"）：纯日期选择，选中日即提交 YYYY-MM 值（不带时间部分）；
    触发器显示 YYYY/MM/DD；底部仅保留 清除 / 今天（无时间行，封面年月日等场景）

  ========== 使用示例 ==========
  <SeedDatetime v-model="dtInput" aria-label="日期时间" />
  <SeedDatetime v-model="start" min="2020-01-01T00:00" max="2030-12-31T23:59" clearable />
  <SeedDatetime v-model="startDate" type="date" clearable aria-label="封面年月日" />
  <SeedDatetime v-model="startMonth" type="month" clearable aria-label="开始年月" />
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedDatetime' })


/* ===== 农历换算（内联）：农历月日（lunarInfo 位表 1900–2100，含闰月）+
 * 节气（寿星公式近似）+ 节日（公历 / 农历 / 除夕推算），供日格副标签使用 ===== */

/* 农历数据表（1900–2100，每年 16 bit：4 位闰月 + 12/13 位大小月） */
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2, // 1900-1909
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977, // 1910-1919
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970, // 1920-1929
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950, // 1930-1939
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557, // 1940-1949
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, // 1950-1959
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, // 1960-1969
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b5a0, 0x195a6, // 1970-1979
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570, // 1980-1989
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0, // 1990-1999
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5, // 2000-2009
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a9a8, // 2010-2019
  0x0e950, 0x06aa0, 0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, // 2020-2029
  0x05b57, 0x056a0, 0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, // 2030-2039
  0x0b5a0, 0x195a6, 0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, // 2040-2049
  0x0ab60, 0x09570, 0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, // 2050-2059
  0x096d5, 0x092e0, 0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, // 2060-2069
  0x092d0, 0x0cab5, 0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, // 2070-2079
  0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, 0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, // 2080-2089
  0x0f263, 0x0d950, 0x05b57, 0x056a0, 0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, // 2090-2099
  0x0d558, 0x0b540, 0x0b5a0, 0x195a6, 0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, // 2100-2109
]

/** 历元：1900-01-31 为正月初一 */
const LUNAR_EPOCH = Date.UTC(1900, 0, 31)

const LUNAR_MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '腊']
const DAY_DIGITS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const DAY_TENS = ['初', '十', '廿', '卅']

/** 某年闰月（0 = 无闰月，1-12 = 闰该月） */
function leapMonth(lunarYear: number): number {
  return LUNAR_INFO[lunarYear - 1900] & 0xf
}

/** 某年闰月天数 */
function leapMonthDays(lunarYear: number): number {
  if (leapMonth(lunarYear) === 0) return 0
  return (LUNAR_INFO[lunarYear - 1900] & 0x10000) !== 0 ? 30 : 29
}

/** 某年农历某月天数（month: 1-12） */
function lunarMonthDays(lunarYear: number, month: number): number {
  return (LUNAR_INFO[lunarYear - 1900] & (0x10000 >> month)) !== 0 ? 30 : 29
}

/** 某年农历总天数 */
function lunarYearDays(lunarYear: number): number {
  let sum = 348
  for (let bit = 0x8000; bit > 0x8; bit >>= 1) {
    sum += (LUNAR_INFO[lunarYear - 1900] & bit) !== 0 ? 1 : 0
  }
  return sum + leapMonthDays(lunarYear)
}

/** 农历月名（含闰）：十一月 / 闰四月 */
function monthName(lunarMonth: number, isLeap: boolean): string {
  return `${isLeap ? '闰' : ''}${LUNAR_MONTH_NAMES[lunarMonth - 1]}月`
}

/** 农历日名：初一 / 初十 / 二十 / 廿七 / 三十 */
function dayName(lunarDay: number): string {
  if (lunarDay === 10) return '初十'
  if (lunarDay === 20) return '二十'
  if (lunarDay === 30) return '三十'
  return `${DAY_TENS[Math.floor(lunarDay / 10)]}${DAY_DIGITS[lunarDay % 10 - 1]}`
}

/* ===== 节气（寿星公式近似） ===== */

/** 二十四节气（标准顺序：小寒 → 冬至） */
const SOLAR_TERMS = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
  '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
  '寒露', '霜降', '立冬', '小雪', '大雪', '冬至',
]

/** 节气分钟偏移（寿星公式常数表，以 1900-01-06 02:05 为历元） */
const TERM_MINUTES = [
  0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072, 240693,
  263343, 285989, 308563, 331033, 353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758,
]

const TERM_EPOCH = Date.UTC(1900, 0, 6, 2, 5)

/** 计算指定年份第 index 个节气的时刻（index：0=小寒 … 23=冬至） */
function termDate(year: number, index: number): Date {
  const minutes = 525948.76 * (year - 1900) + TERM_MINUTES[index]
  return new Date(TERM_EPOCH + minutes * 60000)
}

/** 指定公历日期恰逢的节气名（非节气日返回 null） */
function solarTermOf(date: Date): string | null {
  const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
  for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
    for (let i = 0; i < 24; i += 1) {
      const term = termDate(year, i)
      if (`${term.getFullYear()}-${term.getMonth()}-${term.getDate()}` === key) {
        return SOLAR_TERMS[i]
      }
    }
  }
  return null
}

/* ===== 节日 ===== */

/** 公历节日（月-日 → 名称） */
const SOLAR_FESTIVALS: Record<string, string> = {
  '1-1': '元旦',
  '5-1': '劳动节',
  '10-1': '国庆节',
}

/** 农历节日（月-日 → 名称，闰月不另计） */
const LUNAR_FESTIVALS: Record<string, string> = {
  '1-1': '春节',
  '1-15': '元宵节',
  '5-5': '端午节',
  '7-7': '七夕节',
  '8-15': '中秋节',
  '9-9': '重阳节',
  '12-8': '腊八节',
}

interface LunarDayInfo {
  /** 农历年 */
  lunarYear: number
  /** 农历月（1-12） */
  lunarMonth: number
  /** 是否闰月 */
  isLeapMonth: boolean
  /** 农历日（1-30） */
  lunarDay: number
  /** 农历月名（十一月 / 闰四月） */
  monthName: string
  /** 农历日名（廿七） */
  dayName: string
  /** 当日恰逢的节气名（无则 null） */
  solarTerm: string | null
  /** 当日节日名（公历 / 农历 / 除夕，无则 null） */
  festival: string | null
  /** 日格副标签：节日 > 节气 > 农历日名 */
  subLabel: string
}

/**
 * 公历 → 农历（含节气 / 节日 / 副标签）
 * 超出支持范围（1900-01-31 ~ 2100 年表末）返回 null，调用方自行回退（如仅展示空副标签）
 */
function solarToLunar(date: Date): LunarDayInfo | null {
  // 以当日 00:00（本地时区当日零点的 UTC 值）参与天数偏移，避免时区边界抖动
  const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  let offset = Math.floor((base - LUNAR_EPOCH) / 86400000)
  if (offset < 0) return null

  let lunarYear = 1900
  const maxYear = 1900 + LUNAR_INFO.length - 1
  for (; lunarYear <= maxYear && offset > 0; lunarYear += 1) {
    const days = lunarYearDays(lunarYear)
    if (offset < days) break
    offset -= days
  }
  if (lunarYear > maxYear) return null

  // 逐月推进：闰月紧跟在同序号平月之后
  const leap = leapMonth(lunarYear)
  let isLeapMonth = false
  let lunarMonth = 1
  for (;;) {
    if (leap > 0 && !isLeapMonth && lunarMonth === leap) {
      // 先判平月，再判紧随其后的闰月
      const mainDays = lunarMonthDays(lunarYear, lunarMonth)
      if (offset < mainDays) break
      offset -= mainDays
      const lDays = leapMonthDays(lunarYear)
      if (offset < lDays) {
        isLeapMonth = true
        break
      }
      offset -= lDays
      lunarMonth += 1
      continue
    }
    const days = lunarMonthDays(lunarYear, lunarMonth)
    if (offset < days) break
    offset -= days
    lunarMonth += 1
    if (lunarMonth > 12) return null
  }

  const lunarDay = offset + 1
  const mName = monthName(lunarMonth, isLeapMonth)
  const dName = dayName(lunarDay)

  // 节日：农历节日 → 除夕 → 公历节日
  let festival: string | null = null
  if (!isLeapMonth) festival = LUNAR_FESTIVALS[`${lunarMonth}-${lunarDay}`] ?? null
  // 除夕：腊月最后一天（春节前一天）
  if (!festival && !isLeapMonth && lunarMonth === 12 && lunarDay === lunarMonthDays(lunarYear, 12)) {
    festival = '除夕'
  }
  if (!festival) {
    festival = SOLAR_FESTIVALS[`${date.getMonth() + 1}-${date.getDate()}`] ?? null
  }

  const solarTerm = solarTermOf(date)
  const subLabel = festival ?? solarTerm ?? dName

  return {
    lunarYear,
    lunarMonth,
    isLeapMonth,
    lunarDay,
    monthName: mName,
    dayName: dName,
    solarTerm,
    festival,
    subLabel,
  }
}

const props = withDefaults(
  defineProps<{
    /** 绑定值（datetime 类型：YYYY-MM-DDTHH:mm；date 类型：YYYY-MM-DD；month 类型：YYYY-MM） */
    modelValue?: string
    /** 选择类型：datetime 日期时间（默认）/ date 纯日期 / month 年月 */
    type?: 'datetime' | 'date' | 'month'
    /** 最小可选日期时间 */
    min?: string
    /** 最大可选日期时间 */
    max?: string
    /** 禁用 */
    disabled?: boolean
    /** 是否显示清空按钮（有值时展示） */
    clearable?: boolean
    /** 无障碍标签 */
    ariaLabel?: string
  }>(),
  {
    modelValue: '',
    type: 'datetime',
    min: undefined,
    max: undefined,
    disabled: false,
    clearable: false,
    ariaLabel: '选择日期时间',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'change', value: string): void
}>()

/* ===== 面板状态 ===== */

type PanelMode = 'day' | 'month' | 'year'

const open = ref(false)
const mode = ref<PanelMode>('day')
/** 时间悬浮框开合（仅 datetime） */
const timeOpen = ref(false)
/** 日 / 月视图锚点年月（月：0-11） */
const viewYear = ref(2000)
const viewMonth = ref(0)
/** 年视图十年段起点（如 2020 表示 2020 - 2029） */
const decadeStart = ref(2020)
/** 无绑定时的草稿时 / 分（默认跟系统时刻） */
const draftHour = ref<number | null>(null)
const draftMinute = ref<number | null>(null)

const rootRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const timeTriggerRef = ref<HTMLElement | null>(null)
const timePopoverRef = ref<HTMLElement | null>(null)
const panelStyle = ref<Record<string, string>>({})

/* ===== 触发器展示 ===== */

const hasValue = computed(() => Boolean(props.modelValue))
const displayText = computed(() => {
  if (!props.modelValue) return ''
  // 年月类型：原值直显（YYYY-MM）；日期时间类型：YYYY/MM/DD HH:mm
  if (props.type === 'month') return props.modelValue
  return props.modelValue.replace('T', ' ').replace(/-/g, '/')
})

/** 清空 */
function onClear() {
  emit('update:modelValue', '')
  emit('change', '')
}

/* ===== 打开 / 关闭与定位 ===== */

/** 面板估算高度（日视图最高，含农历两行日格） */
const PANEL_H = 480
const PANEL_W = 348

function placePanel() {
  const root = rootRef.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  const width = Math.max(rect.width, PANEL_W)
  const spaceBelow = window.innerHeight - rect.bottom
  const flipUp = spaceBelow < PANEL_H && rect.top > PANEL_H
  const top = flipUp ? Math.max(8, rect.top - PANEL_H - 6) : rect.bottom + 6
  let left = rect.left
  if (left + width > window.innerWidth - 8) left = window.innerWidth - 8 - width
  if (left < 8) left = 8
  panelStyle.value = {
    position: 'fixed',
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
    width: `${Math.round(width)}px`,
  }
}

function syncViewFromValue() {
  const base = props.modelValue ? new Date(props.modelValue) : new Date()
  const d = Number.isNaN(base.getTime()) ? new Date() : base
  viewYear.value = d.getFullYear()
  viewMonth.value = d.getMonth()
  decadeStart.value = Math.floor(viewYear.value / 10) * 10
}

function syncDraftTimeFromNow() {
  const now = new Date()
  draftHour.value = now.getHours()
  draftMinute.value = now.getMinutes()
}

async function openPanel() {
  if (props.disabled || open.value) return
  syncViewFromValue()
  if (props.type === 'datetime' && !(props.modelValue && props.modelValue.includes('T'))) {
    syncDraftTimeFromNow()
  }
  // 年月类型：直入月视图（选中即提交）
  mode.value = props.type === 'month' ? 'month' : 'day'
  timeOpen.value = false
  open.value = true
  await nextTick()
  placePanel()
}

function closePanel() {
  open.value = false
  timeOpen.value = false
}

function togglePanel() {
  if (open.value) closePanel()
  else void openPanel()
}

/** 外部点击 / Esc 关闭 */
function onDocPointerDown(event: PointerEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (rootRef.value?.contains(target)) return
  if (panelRef.value?.contains(target)) return
  closePanel()
}

/** 点在时间触发器 / 悬浮框外时收起时间框 */
function onPanelPointerDown(event: PointerEvent) {
  if (!timeOpen.value) return
  const target = event.target as Node | null
  if (timeTriggerRef.value?.contains(target)) return
  if (timePopoverRef.value?.contains(target)) return
  timeOpen.value = false
}

function onDocKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    event.stopPropagation()
    closePanel()
  }
}

function onWinResize() {
  if (open.value) placePanel()
}

watch(open, (value) => {
  if (typeof document === 'undefined') return
  if (value) {
    document.addEventListener('pointerdown', onDocPointerDown, true)
    document.addEventListener('keydown', onDocKeydown)
    window.addEventListener('resize', onWinResize)
  } else {
    document.removeEventListener('pointerdown', onDocPointerDown, true)
    document.removeEventListener('keydown', onDocKeydown)
    window.removeEventListener('resize', onWinResize)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('keydown', onDocKeydown)
  window.removeEventListener('resize', onWinResize)
})

/* ===== 取值辅助 ===== */

const pad2 = (n: number) => String(n).padStart(2, '0')

/** 当前值的时间部分（HH:mm）；无值时用草稿或当前系统时刻 */
const timePart = computed(() => {
  if (props.modelValue && props.modelValue.includes('T')) return props.modelValue.split('T')[1]!
  const now = new Date()
  const hour = draftHour.value ?? now.getHours()
  const minute = draftMinute.value ?? now.getMinutes()
  return `${pad2(hour)}:${pad2(minute)}`
})

/** 日期键（YYYY-MM-DD），用于字符串比较 min / max 与选中态 */
const dateKey = (y: number, m: number, d: number) => `${y}-${pad2(m + 1)}-${pad2(d)}`

const minDate = computed(() => (props.min ? props.min.slice(0, 10) : ''))
const maxDate = computed(() => (props.max ? props.max.slice(0, 10) : ''))

function isDayDisabled(y: number, m: number, d: number): boolean {
  const key = dateKey(y, m, d)
  if (minDate.value && key < minDate.value) return true
  if (maxDate.value && key > maxDate.value) return true
  return false
}

function isSelectedDay(y: number, m: number, d: number): boolean {
  if (props.type === 'date') return props.modelValue === dateKey(y, m, d)
  return props.modelValue === `${dateKey(y, m, d)}T${timePart.value}`
}

function isToday(y: number, m: number, d: number): boolean {
  const now = new Date()
  return now.getFullYear() === y && now.getMonth() === m && now.getDate() === d
}

/** 日格副标签：节日 > 节气 > 农历日（超出农历支持范围返回空串） */
function subLabelOf(y: number, m: number, d: number): string {
  return solarToLunar(new Date(y, m, d))?.subLabel ?? ''
}

/** 提交日期（datetime 保留当前时间部分；date 纯日期不带时间） */
function commitDay(y: number, m: number, d: number) {
  const value = props.type === 'date'
    ? dateKey(y, m, d)
    : `${dateKey(y, m, d)}T${timePart.value}`
  emit('update:modelValue', value)
  emit('change', value)
  closePanel()
}

/* ===== 日视图 ===== */

interface DayCell {
  y: number
  m: number
  d: number
  outside: boolean
}

/** 6×7 日格（周一起始）：含前后月补位 */
const dayCells = computed<DayCell[]>(() => {
  const y = viewYear.value
  const m = viewMonth.value
  const first = new Date(y, m, 1)
  const lead = (first.getDay() + 6) % 7
  const cells: DayCell[] = []
  // 前月补位
  const prev = new Date(y, m, 0)
  for (let i = lead - 1; i >= 0; i -= 1) {
    cells.push({ y: prev.getFullYear(), m: prev.getMonth(), d: prev.getDate() - i, outside: true })
  }
  // 本月
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({ y, m, d, outside: false })
  }
  // 次月补位（补满 42 格）
  const next = new Date(y, m + 1, 1)
  let nd = 1
  while (cells.length < 42) {
    cells.push({ y: next.getFullYear(), m: next.getMonth(), d: nd, outside: true })
    nd += 1
  }
  return cells
})

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

/** 日 / 月视图步进：▲ 上一月，▼ 下一月 */
function shiftMonth(delta: number) {
  const next = new Date(viewYear.value, viewMonth.value + delta, 1)
  viewYear.value = next.getFullYear()
  viewMonth.value = next.getMonth()
}

/* ===== 月视图 ===== */

/** 月格：当年 12 月 + 次年 1-4 月补位（次年年外灰显可选） */
interface MonthCell {
  y: number
  m: number
  outside: boolean
}

const monthCells = computed<MonthCell[]>(() => {
  const cells: MonthCell[] = []
  for (let m = 0; m < 12; m += 1) cells.push({ y: viewYear.value, m, outside: false })
  for (let m = 0; m < 4; m += 1) cells.push({ y: viewYear.value + 1, m, outside: true })
  return cells
})

function isMonthDisabled(y: number, m: number): boolean {
  const key = `${y}-${pad2(m + 1)}`
  if (minDate.value && key < minDate.value.slice(0, 7)) return true
  if (maxDate.value && key > maxDate.value.slice(0, 7)) return true
  return false
}

function isSelectedMonth(y: number, m: number): boolean {
  return Boolean(props.modelValue) && props.modelValue.slice(0, 7) === `${y}-${pad2(m + 1)}`
}

function selectMonth(y: number, m: number) {
  if (isMonthDisabled(y, m)) return
  viewYear.value = y
  viewMonth.value = m
  // 年月类型：选中月份即提交 YYYY-MM 并关闭面板
  if (props.type === 'month') {
    const value = `${y}-${pad2(m + 1)}`
    emit('update:modelValue', value)
    emit('change', value)
    closePanel()
    return
  }
  mode.value = 'day'
}

function isMonthActive(y: number, m: number): boolean {
  return y === viewYear.value && m === viewMonth.value
}

/** 年视图步进：▲ 上一十年段，▼ 下一十年段 */
function shiftDecade(delta: number) {
  decadeStart.value += delta * 10
}

/** 头部滚轮步进：上滚 = 上移，下滚 = 下移；日 / 月视图步进年份（±1），年视图步进十年段 */
function onHeadWheel(event: WheelEvent) {
  const delta = event.deltaY < 0 ? -1 : 1
  if (mode.value === 'year') shiftDecade(delta)
  else viewYear.value += delta
}

/** 面板滚轮步进（头部以外区域）：日视图步进月份（跨年自动联动年份）/
    月视图步进年份 / 年视图步进十年段；头部滚轮经 .stop 截流不重复触发 */
function onPanelWheel(event: WheelEvent) {
  const delta = event.deltaY < 0 ? -1 : 1
  if (mode.value === 'day') shiftMonth(delta)
  else if (mode.value === 'month') viewYear.value += delta
  else shiftDecade(delta)
}

/* ===== 年视图 ===== */

const decadeEnd = computed(() => decadeStart.value + 9)
const decadeLabel = computed(() => `${decadeStart.value} - ${decadeEnd.value}`)

interface YearCell {
  y: number
  outside: boolean
}

/** 年格：十年段前 2 年 + 段内 10 年 + 后 4 年补位（段外灰显可选） */
const yearCells = computed<YearCell[]>(() => {
  const cells: YearCell[] = []
  for (let i = -2; i <= 13; i += 1) {
    const y = decadeStart.value + i
    cells.push({ y, outside: i < 0 || i > 9 })
  }
  return cells
})

function isYearDisabled(y: number): boolean {
  if (minDate.value && y < Number(minDate.value.slice(0, 4))) return true
  if (maxDate.value && y > Number(maxDate.value.slice(0, 4))) return true
  return false
}

function selectYear(y: number) {
  if (isYearDisabled(y)) return
  viewYear.value = y
  mode.value = 'month'
}

function isSelectedYear(y: number): boolean {
  return Boolean(props.modelValue) && Number(props.modelValue.slice(0, 4)) === y
}

/* ===== 底部：自绘时 / 分列 / 清除 / 今天 ===== */

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => i)
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => i)

const selectedHour = computed(() => {
  const n = Number(timePart.value.slice(0, 2))
  return Number.isFinite(n) ? Math.min(23, Math.max(0, n)) : 0
})

const selectedMinute = computed(() => {
  const n = Number(timePart.value.slice(3, 5))
  return Number.isFinite(n) ? Math.min(59, Math.max(0, n)) : 0
})

function commitTime(hour: number, minute: number) {
  draftHour.value = hour
  draftMinute.value = minute
  if (!props.modelValue || props.type !== 'datetime') return
  const date = props.modelValue.includes('T')
    ? props.modelValue.slice(0, 10)
    : props.modelValue.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return
  const value = `${date}T${pad2(hour)}:${pad2(minute)}`
  emit('update:modelValue', value)
  emit('change', value)
}

function setHour(hour: number) {
  commitTime(hour, selectedMinute.value)
}

function setMinute(minute: number) {
  commitTime(selectedHour.value, minute)
}

async function toggleTimePopover() {
  if (props.disabled) return
  timeOpen.value = !timeOpen.value
  if (timeOpen.value) {
    if (!(props.modelValue && props.modelValue.includes('T'))) syncDraftTimeFromNow()
    await nextTick()
    scrollTimeIntoView()
  }
}

/** 时间悬浮框打开后把选中时 / 分滚入可视区 */
function scrollTimeIntoView() {
  void nextTick(() => {
    timePopoverRef.value
      ?.querySelectorAll('.senro-datetime-panel__time-col')
      .forEach((col) => {
        col
          .querySelector('.senro-datetime-panel__time-item--selected')
          ?.scrollIntoView({ block: 'nearest' })
      })
  })
}

/** 回到今天（保留已选时间部分） */
function goToday() {
  const now = new Date()
  commitDay(now.getFullYear(), now.getMonth(), now.getDate())
}

defineExpose({
  /** 聚焦 / 打开选择面板 */
  focus: () => {
    void openPanel()
  },
})
</script>

<template>
  <div ref="rootRef" class="senro-datetime" :class="{ 'senro-datetime--disabled': disabled }">
    <!-- 触发器（同全局输入框视觉） -->
    <button
      type="button"
      class="senro-datetime__field"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @click="togglePanel"
    >
      <span class="senro-datetime__text" :class="{ 'senro-datetime__text--empty': !hasValue }">
        {{ hasValue ? displayText : type === 'month' ? '年/月' : type === 'date' ? '年/月/日' : '年/月/日 --:--' }}
      </span>
      <svg class="senro-datetime__icon" viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" stroke-width="1.6" />
        <path d="M3.5 9.5h17" stroke="currentColor" stroke-width="1.6" />
        <path d="M8 3v3.5M16 3v3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      </svg>
    </button>

    <!-- 清空 -->
    <button
      v-if="clearable && hasValue && !disabled"
      type="button"
      class="senro-datetime__clear"
      aria-label="清空日期时间"
      @click.stop="onClear"
    >
      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </button>

    <!-- 选择面板 -->
    <Teleport to="body">
      <div
        v-if="open"
        ref="panelRef"
        class="senro-datetime-panel"
        :style="panelStyle"
        role="dialog"
        :aria-label="ariaLabel"
        @pointerdown.stop="onPanelPointerDown"
        @wheel.prevent="onPanelWheel"
      >
        <!-- 日视图 -->
        <template v-if="mode === 'day'">
          <header class="senro-datetime-panel__head" @wheel.prevent.stop="onHeadWheel">
            <button type="button" class="senro-datetime-panel__head-btn" @click="mode = 'month'">
              {{ viewYear }}年{{ viewMonth + 1 }}月
            </button>
            <span class="senro-datetime-panel__head-space" />
            <button type="button" class="senro-datetime-panel__nav" aria-label="上一月" @click="shiftMonth(-1)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="m6 15 6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <button type="button" class="senro-datetime-panel__nav" aria-label="下一月" @click="shiftMonth(1)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </header>

          <div class="senro-datetime-panel__week">
            <span v-for="w in WEEKDAYS" :key="w">{{ w }}</span>
          </div>

          <div class="senro-datetime-panel__days">
            <button
              v-for="(cell, index) in dayCells"
              :key="index"
              type="button"
              class="senro-datetime-panel__day"
              :class="{
                'senro-datetime-panel__day--outside': cell.outside,
                'senro-datetime-panel__day--selected': !cell.outside && isSelectedDay(cell.y, cell.m, cell.d),
                'senro-datetime-panel__day--today': !cell.outside && isToday(cell.y, cell.m, cell.d),
              }"
              :disabled="!cell.outside && isDayDisabled(cell.y, cell.m, cell.d)"
              @click="commitDay(cell.y, cell.m, cell.d)"
            >
              <b>{{ cell.d }}</b>
              <i>{{ cell.outside ? '' : subLabelOf(cell.y, cell.m, cell.d) }}</i>
            </button>
          </div>
        </template>

        <!-- 月视图（第一次触发切换） -->
        <template v-else-if="mode === 'month'">
          <header class="senro-datetime-panel__head" @wheel.prevent.stop="onHeadWheel">
            <button type="button" class="senro-datetime-panel__head-btn" @click="mode = 'year'">
              {{ viewYear }}年
            </button>
            <span class="senro-datetime-panel__head-space" />
            <button type="button" class="senro-datetime-panel__nav" aria-label="上一年" @click="shiftMonth(-12)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="m6 15 6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <button type="button" class="senro-datetime-panel__nav" aria-label="下一年" @click="shiftMonth(12)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </header>

          <div class="senro-datetime-panel__months">
            <button
              v-for="(cell, index) in monthCells"
              :key="index"
              type="button"
              class="senro-datetime-panel__month"
              :class="{
                'senro-datetime-panel__month--outside': cell.outside,
                'senro-datetime-panel__month--active': isMonthActive(cell.y, cell.m),
                'senro-datetime-panel__month--selected': isSelectedMonth(cell.y, cell.m),
              }"
              :disabled="isMonthDisabled(cell.y, cell.m)"
              @click="selectMonth(cell.y, cell.m)"
            >
              {{ cell.m + 1 }}月
            </button>
          </div>
        </template>

        <!-- 年视图（第二次触发切换） -->
        <template v-else>
          <header class="senro-datetime-panel__head" @wheel.prevent.stop="onHeadWheel">
            <span class="senro-datetime-panel__head-decade">{{ decadeLabel }}</span>
            <span class="senro-datetime-panel__head-space" />
            <button type="button" class="senro-datetime-panel__nav" aria-label="上一十年" @click="shiftDecade(-1)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="m6 15 6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <button type="button" class="senro-datetime-panel__nav" aria-label="下一十年" @click="shiftDecade(1)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </header>

          <div class="senro-datetime-panel__years">
            <button
              v-for="(cell, index) in yearCells"
              :key="index"
              type="button"
              class="senro-datetime-panel__year"
              :class="{
                'senro-datetime-panel__year--outside': cell.outside,
                'senro-datetime-panel__year--selected': isSelectedYear(cell.y),
              }"
              :disabled="isYearDisabled(cell.y)"
              @click="selectYear(cell.y)"
            >
              {{ cell.y }}
            </button>
          </div>
        </template>

        <!-- 底部：datetime 时间触发器（悬浮框选时/分，默认系统时刻）+ 清除 / 今天；date 仅清除 / 今天 -->
        <footer v-if="type !== 'month'" class="senro-datetime-panel__foot">
          <div v-if="type === 'datetime'" class="senro-datetime-panel__time-wrap">
            <button
              ref="timeTriggerRef"
              type="button"
              class="senro-datetime-panel__time-trigger"
              :class="{ 'is-open': timeOpen }"
              :disabled="disabled"
              aria-haspopup="dialog"
              :aria-expanded="timeOpen"
              aria-label="选择时间"
              @click="toggleTimePopover"
            >
              <span>{{ timePart }}</span>
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
                <path
                  d="M4 6.2 8 10l4-3.8"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>

            <div
              v-if="timeOpen"
              ref="timePopoverRef"
              class="senro-datetime-panel__time-pop"
              role="dialog"
              aria-label="选择时分"
              @pointerdown.stop
              @wheel.stop
            >
              <div class="senro-datetime-panel__time" role="group" aria-label="选择时间">
                <div class="senro-datetime-panel__time-col" role="listbox" aria-label="时">
                  <button
                    v-for="hour in HOUR_OPTIONS"
                    :key="`h-${hour}`"
                    type="button"
                    role="option"
                    class="senro-datetime-panel__time-item"
                    :class="{ 'senro-datetime-panel__time-item--selected': hour === selectedHour }"
                    :aria-selected="hour === selectedHour"
                    :disabled="disabled"
                    @click="setHour(hour)"
                  >
                    {{ pad2(hour) }}
                  </button>
                </div>
                <div class="senro-datetime-panel__time-col" role="listbox" aria-label="分">
                  <button
                    v-for="minute in MINUTE_OPTIONS"
                    :key="`m-${minute}`"
                    type="button"
                    role="option"
                    class="senro-datetime-panel__time-item"
                    :class="{ 'senro-datetime-panel__time-item--selected': minute === selectedMinute }"
                    :aria-selected="minute === selectedMinute"
                    :disabled="disabled"
                    @click="setMinute(minute)"
                  >
                    {{ pad2(minute) }}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <span class="senro-datetime-panel__foot-space" />
          <button type="button" class="senro-datetime-panel__foot-btn" @click="onClear(); closePanel()">清除</button>
          <button type="button" class="senro-datetime-panel__foot-btn" @click="goToday">今天</button>
        </footer>
      </div>
    </Teleport>
  </div>
</template>

<style lang="scss" scoped src="./index-1.scss"></style>
<style lang="scss" src="./index-2.scss"></style>
