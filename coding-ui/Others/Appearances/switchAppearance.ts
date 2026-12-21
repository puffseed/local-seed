/**
 * 业务说明：外观切换动效（右上角种子圆径向放大铺满 + 温馨文案驻留）
 * - 从 AppearanceThemeDialog 抽离共享：独立主题弹窗与「设置」聚合弹窗内嵌清单共用同一动效
 * - prefers-reduced-motion 或过渡进行中：跳过动效（reduce 直接 setMode；进行中忽略重复触发）
 * - setMode 由调用方注入（useAppearance().setMode），本模块不持有状态
 */
import { ref } from 'vue'
import { resolveAppearanceByMode, type Appearance, type AppearanceMode } from './appearance'

/** 过渡进行中标记（模块级单例）：动画未结束前忽略重复触发，避免覆盖层叠加 */
const switching = ref(false)

/** 右上角圆心放大时长（对齐参考卡 :before 0.35s） */
const CORNER_EXPAND_MS = 350

/** 外观切换温馨文案池（按主题意境定制） */
const WARM_TIPS: Record<Appearance, string[]> = {
  light: [
    '晨光落进屏幕里，明亮又清醒',
    '把世界调至明亮，思路更清晰',
    '一天的好心情，从浅色开始吧',
  ],
  dark: [
    '夜幕温柔降临，喧嚣都调暗了',
    '深色护住双眼，思绪更专注了',
    '灯火调暗一些，星光就亮起来',
  ],
  forest: [
    '走进林间深处，呼吸自然绿意',
    '苔绿漫上屏幕，心静自然凉了',
    '晨雾漫过森林，送来一片清凉',
  ],
  'senro-ai': [
    '科技蓝渐变起，智慧不断生长',
    '算力点亮灵感，生态一起呼吸',
    '数据波光流转，开启智慧生态',
  ],
  cicada: [
    '绿荫筛下日光，蝉鸣渐入耳来',
    '盛夏扑面而来，在蝉声里纳凉',
    '枝头蝉鸣阵阵，夏日正好当时',
  ],
  maple: [
    '层林尽染秋色，枫红落满屏幕',
    '一叶知秋意浓，暖色恰到好处',
    '拾一枚枫叶红，装点整个秋光',
  ],
  ice: [
    '雪落无声无息，世界安静下来',
    '冰蓝澄澈如镜，心也跟着清爽',
    '雪原夜色初上，凉意伴你入梦',
  ],
}

/**
 * 带动效应用主题。
 * @param theme 目标外观模式
 * @param apply 实际应用主题的回调（通常为 useAppearance().setMode）
 * @returns 是否已启动动效流程（同主题 / reduce 直接切换 / 过渡中重复触发时返回 false 或直接应用）
 */
export function playAppearanceSwitch(theme: AppearanceMode, apply: (mode: AppearanceMode) => void): boolean {
  // 减少动效偏好：直接切换（Token 颜色过渡兜底）
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply(theme)
    return false
  }
  if (switching.value) return false
  switching.value = true

  const root = document.documentElement
  const prevTheme = root.getAttribute('data-theme') ?? ''
  const targetTheme = resolveAppearanceByMode(theme)
  root.setAttribute('data-theme', targetTheme)
  const rootStyle = getComputedStyle(root)
  const bg = rootStyle.getPropertyValue('--bg').trim() || '#f5f5f7'
  const tipColor = rootStyle.getPropertyValue('--title').trim()
  root.setAttribute('data-theme', prevTheme)

  /*
   * 过程态：右上角种子圆径向放大铺满视口（参考 .card:before scale，仅用于选中后切换）
   * 圆心约在视口右上角，向左下覆盖全屏。
   */
  const seed = 32
  const coverRadius = Math.hypot(window.innerWidth, window.innerHeight)
  const scaleTo = Math.ceil(coverRadius / (seed / 2)) + 1

  const overlay = document.createElement('div')
  overlay.setAttribute('data-senro-appearance-switch', '')
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:9999',
    'pointer-events:none',
    'overflow:hidden',
    'opacity:1',
    'transition:opacity 0.24s ease-in',
  ].join(';')

  const bloom = document.createElement('div')
  bloom.style.cssText = [
    'position:absolute',
    'top:-16px',
    'right:-16px',
    `width:${seed}px`,
    `height:${seed}px`,
    'border-radius:50%',
    `background:${bg}`,
    'transform:scale(1)',
    'transform-origin:50% 50%',
    `transition:transform ${CORNER_EXPAND_MS}ms ease-out`,
  ].join(';')
  overlay.appendChild(bloom)
  document.body.appendChild(overlay)

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      bloom.style.transform = `scale(${scaleTo})`
    })
  })

  window.setTimeout(() => apply(theme), CORNER_EXPAND_MS)

  const tips = WARM_TIPS[targetTheme]
  const tip = document.createElement('p')
  tip.textContent = tips[Math.floor(Math.random() * tips.length)]
  tip.style.cssText = [
    'position:fixed',
    'inset:0',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'margin:0',
    'z-index:10000',
    'pointer-events:none',
    `color:${tipColor}`,
    'font-size:var(--fs-16)',
    'font-weight:600',
    'letter-spacing:0.08em',
    'opacity:0',
    'transition:opacity 0.2s ease-out',
  ].join(';')
  document.body.appendChild(tip)

  const tipInAt = CORNER_EXPAND_MS + 60
  /** 温馨文案驻留时长（切换铺满后居中展示，约 2s） */
  const tipHoldMs = 2000
  const tipOutAt = tipInAt + tipHoldMs
  const tipRemoveAt = tipOutAt + 290
  const overlayFadeAt = tipOutAt + 90
  const cleanupAt = overlayFadeAt + 280

  window.setTimeout(() => {
    tip.style.opacity = '1'
  }, tipInAt)
  window.setTimeout(() => {
    tip.style.opacity = '0'
  }, tipOutAt)
  window.setTimeout(() => {
    tip.remove()
  }, tipRemoveAt)

  window.setTimeout(() => {
    overlay.style.opacity = '0'
  }, overlayFadeAt)
  window.setTimeout(() => {
    overlay.remove()
    switching.value = false
  }, cleanupAt)

  return true
}
