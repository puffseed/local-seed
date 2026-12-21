/**
 * 业务说明：Loading 站名勾勒时效（纯函数）
 * - 最短展示时效固定约 2s（观感上限）；勾勒周期在该窗口内按站名字数微调
 * - 业务收层（如文稿预览）须至少等到 minDisplayMs，且内容已就绪
 */

/** 描边动画起步延迟（与组件内 animation-delay 对齐） */
export const LOADING_DRAW_DELAY_MS = 100

/** 目标最短展示时效（ms）：loading 总时长上限约 2s */
export const LOADING_TARGET_MS = 2000

export interface LoadingTiming {
  /** 描边起步延迟 ms */
  delayMs: number
  /** 一轮勾勒周期 ms（描边→填充） */
  cycleMs: number
  /** 最短展示时效 ms：固定贴近 2s，内容就绪也不得早于此时收层 */
  minDisplayMs: number
  /** 供 CSS v-bind 的周期字符串 */
  cycleCss: string
  /** 供 CSS v-bind 的延迟字符串 */
  delayCss: string
}

/**
 * 推算勾勒周期与最短展示时效。
 * 总展示封顶 2s；字少略快、字多用满窗口，避免过慢拖沓。
 */
export function resolveLoadingTiming(siteName = ''): LoadingTiming {
  const chars = [...siteName]
  let units = 0
  for (const ch of chars) {
    units += /[\u4e00-\u9fff]/.test(ch) ? 1.45 : 1
  }
  if (!units) units = 2.5

  const delayMs = LOADING_DRAW_DELAY_MS
  const budget = LOADING_TARGET_MS - delayMs
  // 在 2s 窗口内分配勾勒时长：短名不低于可读下限，长名用满预算
  const preferred = Math.round(800 + units * 70)
  const cycleMs = Math.min(budget, Math.max(1100, preferred))
  // 业务收层统一按 2s 卡点，与「缩减到 2s」口径一致
  const minDisplayMs = LOADING_TARGET_MS

  return {
    delayMs,
    cycleMs,
    minDisplayMs,
    cycleCss: `${cycleMs}ms`,
    delayCss: `${delayMs}ms`,
  }
}
