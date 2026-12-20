/** 尺寸：default 30×30 / small 24×24 */
export type FilterIconSize = 'default' | 'small'

/** 筛选项 */

export interface FilterIconOption {
  /** 选项值（空串表示「全部 / 不限」） */
  value: string
  /** 展示文案 */
  label: string
}
