/**
 * 提示位置（12 向，与图示一一对应）
 * - 上：top-left / top / top-right
 * - 下：bottom-left / bottom / bottom-right
 * - 左：left-top / left / left-bottom
 * - 右：right-top / right / right-bottom
 */
export type TooltipPlacement =
  | 'top'
  | 'top-left'
  | 'top-right'
  | 'bottom'
  | 'bottom-left'
  | 'bottom-right'
  | 'left'
  | 'left-top'
  | 'left-bottom'
  | 'right'
  | 'right-top'
  | 'right-bottom'

/** 触发方式 */

export type TooltipTrigger = 'hover' | 'click' | 'focus'
/** 提示风格 */

export type TooltipEffect = 'dark' | 'light'
