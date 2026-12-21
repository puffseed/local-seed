<!--
  业务说明：coding-ui · 概念元素【变形机器人】（可选 IP 装饰件）
  - ⚠️ 可选模块：森罗生态默认 IP 造型；跨项目可不用，或仅注入 moods / ariaLabel / 偏移
  - 不承载表单 / 数据语义；纯 SVG 桌面小机器人
  - 默认相对父级中心偏移（可用 --senro-robot-offset-x/y 或 props 覆盖）
  - ariaLabel / moods 由业务注入
  - 单击：弹出随机心情状态气泡（2.4s 自动消失）；双击：变形
  - 心情气泡：右侧空白区（窄屏回退上方）；触摸端不常显悬停提示
  - 悬停显示操作提示；SSR 安全：window/document 监听全部在 onMounted 建立
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

defineOptions({ name: 'SeedRobot' })


type RobotMode = 'robot' | 'ball'

const props = withDefaults(
  defineProps<{
    /** 无障碍名称前缀 */
    ariaLabel?: string
    /** 心情气泡文案池（空则用内置通用文案） */
    moods?: string[]
    /** 相对父级中心的水平偏移（px） */
    offsetX?: number
    /** 相对父级中心的垂直偏移（px） */
    offsetY?: number
  }>(),
  {
    ariaLabel: '机器人',
    moods: undefined,
    offsetX: 100,
    offsetY: 138,
  },
)

/** 当前形态：robot 人物 / ball 机器球 */
const mode = ref<RobotMode>('robot')
/** 变形动画进行中（期间禁止再触发） */
const transforming = ref(false)

const rootStyle = computed(() => ({
  '--senro-robot-offset-x': `${props.offsetX}px`,
  '--senro-robot-offset-y': `${props.offsetY}px`,
}))

/* ===== 点击交互（固定定位，不支持拖动） ===== */

/** 根节点（绝对定位容器） */
const rootRef = ref<HTMLElement | null>(null)

function onPointerDown(event: PointerEvent) {
  if (transforming.value) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerUp(event: PointerEvent) {
  if (transforming.value) return
  // 双击 → 变形；单击 → 心情气泡
  if (isDoubleTap()) {
    void toggleTransform()
  } else {
    showMood()
  }
}

/** 上次触发时间（识别双击用） */
let lastPointerUpAt = 0

/** 是否为双击（320ms 内的连续两次触发） */
function isDoubleTap(): boolean {
  const now = Date.now()
  const isDouble = now - lastPointerUpAt < 320
  lastPointerUpAt = now
  return isDouble
}

/* ===== 心情状态气泡 ===== */

const DEFAULT_MOODS = [
  '哔——你好呀！',
  '充电中…请勿拔我电源',
  '我今天学会了 256 个新表情',
  '梦见自己变成了擎天柱',
  '双击我就会变身哦',
  '数据库里的字节都在跳舞',
  '加油呀，马上就写完了！',
  '滴—滴—滴（信号波）',
  '今天也是满格的一天',
  '悄悄说：我会跟着你的鼠标看',
]

const mood = ref('')
let moodTimer: ReturnType<typeof setTimeout> | undefined

function showMood() {
  const pool = props.moods?.length ? props.moods : DEFAULT_MOODS
  mood.value = pool[Math.floor(Math.random() * pool.length)]
  clearTimeout(moodTimer)
  moodTimer = setTimeout(() => {
    mood.value = ''
  }, 2400)
}

/* ===== 变形（人物 ↔ 机器球） ===== */

async function toggleTransform() {
  if (transforming.value) return
  transforming.value = true
  mood.value = ''
  // 播放变形动画（CSS 关键帧 700ms）后切换形态
  await new Promise((r) => setTimeout(r, 700))
  mode.value = mode.value === 'robot' ? 'ball' : 'robot'
  await new Promise((r) => setTimeout(r, 60))
  transforming.value = false
}

/* ===== 眼睛跟随鼠标（人物形态绿眼 + 机器球镜头高光） ===== */

/** 瞳孔相对眼窝的偏移（px），随鼠标方向变化 */
const pupil = ref({ x: 0, y: 0 })

function onWindowMousemove(event: MouseEvent) {
  const el = rootRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const dx = event.clientX - cx
  const dy = event.clientY - cy
  const dist = Math.hypot(dx, dy) || 1
  // 最大偏移 5px：目光朝鼠标方向看（人物形态使用时再按比例缩小）
  const max = 5
  pupil.value = { x: (dx / dist) * max, y: (dy / dist) * max }
}

/* ===== 生命周期 ===== */

onMounted(() => {
  window.addEventListener('mousemove', onWindowMousemove, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', onWindowMousemove)
  clearTimeout(moodTimer)
})
</script>

<template>
  <div
    ref="rootRef"
    class="bzbot"
    :class="{
      'bzbot--leaving': transforming,
      'bzbot--mood': !!mood,
    }"
    role="img"
    :style="rootStyle"
    :aria-label="`${ariaLabel}（${mode === 'robot' ? '人物' : '机器球'}形态）`"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
  >
    <!-- 心情状态气泡 -->
    <Transition name="bzbot-bubble">
      <div v-if="mood" class="bzbot__bubble" role="status">{{ mood }}</div>
    </Transition>

    <!-- 悬停操作提示（上方展开，避免压住姓名行；触摸端显示双击文案） -->
    <div class="bzbot__hint" aria-hidden="true">
      单击心情 · <span class="bzbot__hint-hover">Alt+单击</span><span class="bzbot__hint-touch">双击</span>变形
    </div>

    <div class="bzbot__stage" aria-hidden="true">
      <!-- 人物形态（与机器球同 IP 色板：奶油机身 / 铜色耳侧 / 绿色目光 / Google 四色徽环） -->
      <svg
        v-if="mode === 'robot'"
        class="bzbot__svg bzbot__svg--robot"
        width="96"
        height="118"
        viewBox="0 0 96 118"
        fill="none"
      >
        <defs>
          <linearGradient id="bzbot-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fffdf8" />
            <stop offset="0.6" stop-color="#ece4d2" />
            <stop offset="1" stop-color="#cfc5ae" />
          </linearGradient>
          <linearGradient id="bzbot-visor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#1c2a44" />
            <stop offset="1" stop-color="#0e1626" />
          </linearGradient>
          <linearGradient id="bzbot-copper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#d19a63" />
            <stop offset="0.5" stop-color="#a05e30" />
            <stop offset="1" stop-color="#7c4520" />
          </linearGradient>
          <radialGradient id="bzbot-bead" cx="0.35" cy="0.3" r="0.9">
            <stop offset="0" stop-color="#f2955a" />
            <stop offset="1" stop-color="#c2571f" />
          </radialGradient>
          <linearGradient id="bzbot-foot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#8cc152" />
            <stop offset="1" stop-color="#5f9c33" />
          </linearGradient>
        </defs>
        <!-- 天线：橙色圆球 + 绿色小珠 -->
        <line x1="48" y1="7" x2="48" y2="18" stroke="#7a7f87" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="48" cy="11.5" r="2.2" fill="#6cc24a" />
        <circle cx="48" cy="5.5" r="4" fill="url(#bzbot-bead)">
          <animate attributeName="opacity" values="1;0.55;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
        <!-- 头部 -->
        <rect x="22" y="16" width="52" height="40" rx="15" fill="url(#bzbot-body)" stroke="#b3a78f" stroke-width="1.5" />
        <!-- 面罩（绿色目光：跟随鼠标方向 + 定时眨眼） -->
        <rect x="30" y="25" width="36" height="21" rx="10" fill="url(#bzbot-visor)" />
        <g :transform="`translate(${pupil.x * 0.5}, ${pupil.y * 0.5})`">
          <ellipse cx="41" cy="35.5" rx="3.4" ry="3.4" fill="#7ee27e">
            <animate
              attributeName="ry"
              values="3.4;3.4;0.35;3.4;3.4"
              keyTimes="0;0.9;0.94;0.98;1"
              dur="4.2s"
              repeatCount="indefinite"
            />
          </ellipse>
          <ellipse cx="55" cy="35.5" rx="3.4" ry="3.4" fill="#7ee27e">
            <animate
              attributeName="ry"
              values="3.4;3.4;0.35;3.4;3.4"
              keyTimes="0;0.9;0.94;0.98;1"
              dur="4.2s"
              repeatCount="indefinite"
            />
          </ellipse>
          <!-- 眼内高光（跟随眨眼缩放） -->
          <circle cx="42.2" cy="34.2" r="1.1" fill="#d8ffe0">
            <animate
              attributeName="opacity"
              values="1;1;0;1;1"
              keyTimes="0;0.9;0.94;0.98;1"
              dur="4.2s"
              repeatCount="indefinite"
            />
          </circle>
          <circle cx="56.2" cy="34.2" r="1.1" fill="#d8ffe0">
            <animate
              attributeName="opacity"
              values="1;1;0;1;1"
              keyTimes="0;0.9;0.94;0.98;1"
              dur="4.2s"
              repeatCount="indefinite"
            />
          </circle>
        </g>
        <!-- 嘴巴：平时闭嘴呈细缝；仅当弹出心情文字（mood 有内容）时进入说话口型（CSS 循环开合） -->
        <ellipse class="bzbot__mouth" :class="{ 'bzbot__mouth--talk': !!mood }" cx="48" cy="43.2" rx="4" ry="0.5" fill="#7ee27e" />
        <!-- 耳侧（铜色） -->
        <rect x="17" y="28" width="7" height="16" rx="3" fill="url(#bzbot-copper)" />
        <rect x="72" y="28" width="7" height="16" rx="3" fill="url(#bzbot-copper)" />
        <!-- 身体 -->
        <rect x="27" y="60" width="42" height="34" rx="13" fill="url(#bzbot-body)" stroke="#b3a78f" stroke-width="1.5" />
        <!-- 胸口 Google 四色徽环 + 绿色核心 -->
        <g stroke-width="1.8" fill="none" opacity="0.9">
          <path d="M41.28 69.28 A9.5 9.5 0 0 1 54.72 69.28" stroke="#ea4335" />
          <path d="M54.72 69.28 A9.5 9.5 0 0 1 54.72 82.72" stroke="#4285f4" />
          <path d="M54.72 82.72 A9.5 9.5 0 0 1 41.28 82.72" stroke="#34a853" />
          <path d="M41.28 82.72 A9.5 9.5 0 0 1 41.28 69.28" stroke="#fbbc05" />
        </g>
        <circle cx="48" cy="76" r="5.5" fill="#34a853">
          <animate attributeName="r" values="5.5;4.8;5.5" dur="1.8s" repeatCount="indefinite" />
        </circle>
        <circle cx="48" cy="76" r="1.8" fill="#eafbe9" />
        <!-- 手臂 -->
        <rect x="13" y="63" width="11" height="24" rx="5.5" fill="#9aa0a8" />
        <rect x="72" y="63" width="11" height="24" rx="5.5" fill="#9aa0a8" />
        <!-- 脚（绿色 + 橙色描边） -->
        <rect x="31" y="96" width="14" height="12" rx="5" fill="url(#bzbot-foot)" stroke="#c96a28" stroke-width="1.2" />
        <rect x="51" y="96" width="14" height="12" rx="5" fill="url(#bzbot-foot)" stroke="#c96a28" stroke-width="1.2" />
      </svg>

      <!-- 机器球形态（高度还原 IP 图鉴：奶油球身 + Google 色环 + 铜圈镜头 + 珠关节腿） -->
      <svg
        v-else
        class="bzbot__svg bzbot__svg--ball"
        width="120"
        height="132"
        viewBox="0 0 120 132"
        fill="none"
      >
        <defs>
          <radialGradient id="bzbot-ball-body" cx="0.36" cy="0.28" r="0.95">
            <stop offset="0" stop-color="#fdfaf2" />
            <stop offset="0.55" stop-color="#efe8d9" />
            <stop offset="0.85" stop-color="#d3c9b4" />
            <stop offset="1" stop-color="#b7ab93" />
          </radialGradient>
          <linearGradient id="bzbot-ball-copper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#d19a63" />
            <stop offset="0.5" stop-color="#a05e30" />
            <stop offset="1" stop-color="#7c4520" />
          </linearGradient>
          <radialGradient id="bzbot-ball-lens" cx="0.42" cy="0.38" r="0.75">
            <stop offset="0" stop-color="#3a3a3a" />
            <stop offset="0.55" stop-color="#101010" />
            <stop offset="1" stop-color="#000000" />
          </radialGradient>
          <linearGradient id="bzbot-ball-ear" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#babec4" />
            <stop offset="0.55" stop-color="#8d9298" />
            <stop offset="1" stop-color="#606469" />
          </linearGradient>
          <linearGradient id="bzbot-ball-foot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#8cc152" />
            <stop offset="1" stop-color="#5f9c33" />
          </linearGradient>
          <radialGradient id="bzbot-ball-bead" cx="0.35" cy="0.3" r="0.9">
            <stop offset="0" stop-color="#f2955a" />
            <stop offset="1" stop-color="#c2571f" />
          </radialGradient>
          <clipPath id="bzbot-ball-clip">
            <circle cx="60" cy="58" r="46" />
          </clipPath>
        </defs>

        <!-- 电缆：右耳垂落至底部（先画，压在球体之后） -->
        <path d="M110 68 C119 92 97 112 74 115" stroke="#63666b" stroke-width="2.4" opacity="0.9" />

        <!-- 腿部：金属珠关节（球体之下、脚之上） -->
        <g>
          <path d="M46 100 L38 122" stroke="#43464b" stroke-width="4.6" stroke-linecap="round" />
          <path d="M74 100 L82 122" stroke="#43464b" stroke-width="4.6" stroke-linecap="round" />
          <circle cx="45" cy="103.5" r="3.4" fill="url(#bzbot-ball-ear)" stroke="#4a4d52" stroke-width="0.8" />
          <circle cx="42.6" cy="109.5" r="3.3" fill="url(#bzbot-ball-ear)" stroke="#4a4d52" stroke-width="0.8" />
          <circle cx="40.2" cy="115.5" r="3.1" fill="url(#bzbot-ball-ear)" stroke="#4a4d52" stroke-width="0.8" />
          <circle cx="75" cy="103.5" r="3.4" fill="url(#bzbot-ball-ear)" stroke="#4a4d52" stroke-width="0.8" />
          <circle cx="77.4" cy="109.5" r="3.3" fill="url(#bzbot-ball-ear)" stroke="#4a4d52" stroke-width="0.8" />
          <circle cx="79.8" cy="115.5" r="3.1" fill="url(#bzbot-ball-ear)" stroke="#4a4d52" stroke-width="0.8" />
        </g>

        <!-- 球体主体 -->
        <circle cx="60" cy="58" r="46" fill="url(#bzbot-ball-body)" stroke="#a99d85" stroke-width="1" />

        <!-- 球身细节（按球体裁剪）：接缝 / 底部深灰带 / 橙色侧舱 / 排气孔 -->
        <g clip-path="url(#bzbot-ball-clip)">
          <!-- 纵向接缝（中线 + 右副缝） -->
          <path d="M60 12.6 C58.8 32 58.8 84 60 103.4" stroke="#b3a78f" stroke-width="1.6" opacity="0.8" />
          <path d="M69 13.6 C71.5 24 72.5 36 72.3 43.5" stroke="#b3a78f" stroke-width="1.4" opacity="0.55" />
          <!-- 赤道向接缝（耳侧 → 色环） -->
          <path d="M14.2 52 Q26 57 34.8 57.6" stroke="#b3a78f" stroke-width="1.3" opacity="0.5" />
          <path d="M105.8 52 Q94 57 85.2 57.6" stroke="#b3a78f" stroke-width="1.3" opacity="0.5" />
          <!-- 底部深灰band + 顶部高光 -->
          <rect x="12" y="88" width="96" height="18" fill="#45484d" />
          <rect x="12" y="88" width="96" height="2" fill="rgba(255, 255, 255, 0.1)" />
          <!-- 橙色侧舱（band 两端） -->
          <circle cx="31" cy="95" r="6.5" fill="url(#bzbot-ball-bead)" />
          <circle cx="31" cy="95" r="2" fill="#26282b" />
          <circle cx="89" cy="95" r="6.5" fill="url(#bzbot-ball-bead)" />
          <circle cx="89" cy="95" r="2" fill="#26282b" />
          <!-- 排气孔 -->
          <ellipse cx="52" cy="97" rx="4.2" ry="3.4" fill="#1a1b1d" />
          <ellipse cx="68" cy="97" rx="4.2" ry="3.4" fill="#1a1b1d" />
          <!-- band 上沿的小管件 -->
          <circle cx="26" cy="87.5" r="3.6" fill="#8d9298" />
          <circle cx="26" cy="87.5" r="1.6" fill="#5a5e63" />
          <circle cx="94" cy="87.5" r="3.6" fill="#8d9298" />
          <circle cx="94" cy="87.5" r="1.6" fill="#5a5e63" />
        </g>

        <!-- 天线：左倾杆 + 橙色圆球 + 绿色小珠 -->
        <path d="M33 24 L20 7" stroke="#7a7f87" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="25.5" cy="15" r="2.2" fill="#5a5e63" />
        <circle cx="22.4" cy="11.2" r="2.6" fill="#6cc24a" />
        <circle cx="19.4" cy="6.6" r="4.4" fill="url(#bzbot-ball-bead)" />
        <circle cx="18" cy="5.2" r="1.2" fill="#ffd9b8" />

        <!-- 侧耳：左（含绿镜片） / 右（含橙色环 + 绿色指示灯） -->
        <ellipse cx="12.5" cy="56" rx="9" ry="15.5" fill="url(#bzbot-ball-ear)" />
        <ellipse cx="10" cy="56" rx="4.6" ry="10.5" fill="#565a5f" />
        <circle cx="7.6" cy="56" r="3.2" fill="#8fd14f" />
        <circle cx="6.8" cy="54.8" r="1.1" fill="#d6f5b8" />
        <ellipse cx="107.5" cy="56" rx="9" ry="15.5" fill="url(#bzbot-ball-ear)" />
        <ellipse cx="110" cy="56" rx="4.6" ry="10.5" fill="#565a5f" />
        <circle cx="111.3" cy="50" r="2.6" stroke="#d97a2e" stroke-width="1.8" fill="#b3602a" />
        <circle cx="111.3" cy="62" r="2" fill="#6fdb6f">
          <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
        <rect x="113" y="57" width="3" height="5" rx="1.5" fill="#8d9298" />

        <!-- Google 四色环：上红 / 右蓝 / 下绿 / 左黄 -->
        <g stroke-width="9" fill="none">
          <path d="M42.68 38.68 A24.5 24.5 0 0 1 77.32 38.68" stroke="#ea4335" />
          <path d="M77.32 38.68 A24.5 24.5 0 0 1 77.32 73.32" stroke="#4285f4" />
          <path d="M77.32 73.32 A24.5 24.5 0 0 1 42.68 73.32" stroke="#34a853" />
          <path d="M42.68 73.32 A24.5 24.5 0 0 1 42.68 38.68" stroke="#fbbc05" />
        </g>

        <!-- 铜圈镜头座 -->
        <circle cx="60" cy="56" r="17.5" stroke="url(#bzbot-ball-copper)" stroke-width="5" fill="none" />
        <circle cx="60" cy="56" r="15" fill="#17120e" />

        <!-- 镜头（黑色球面镜 + 绿色高光，高光组跟随鼠标） -->
        <circle cx="60" cy="56" r="13.5" fill="url(#bzbot-ball-lens)" />
        <g :transform="`translate(${pupil.x * 0.9}, ${pupil.y * 0.9})`">
          <ellipse
            cx="55.2"
            cy="50"
            rx="4"
            ry="5"
            fill="#8ce063"
            opacity="0.95"
            transform="rotate(-18 55.2 50)"
          />
          <circle cx="63.8" cy="60.8" r="2.3" fill="#3f9c46" opacity="0.85" />
          <path
            d="M49 47.5 A13.5 13.5 0 0 1 55.5 43.5"
            stroke="rgba(255, 255, 255, 0.28)"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </g>

        <!-- 脚部：绿面楔形脚 + 黄色前脸 + 橙色描边 -->
        <g>
          <path d="M23 129 L44 119 L46 128 Q46 130 43.5 130 L25 130 Q23 130 23 129 Z" fill="url(#bzbot-ball-foot)" />
          <path d="M44 119 L46 128 Q46 130 43.5 130 L38 130 L40 121 Z" fill="#d9d94b" />
          <path d="M23 129 L44 119 L46 128" stroke="#c96a28" stroke-width="1.4" fill="none" stroke-linejoin="round" />
          <path d="M97 129 L76 119 L74 128 Q74 130 76.5 130 L95 130 Q97 130 97 129 Z" fill="url(#bzbot-ball-foot)" />
          <path d="M76 119 L74 128 Q74 130 76.5 130 L82 130 L80 121 Z" fill="#d9d94b" />
          <path d="M97 129 L76 119 L74 128" stroke="#c96a28" stroke-width="1.4" fill="none" stroke-linejoin="round" />
        </g>
      </svg>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
