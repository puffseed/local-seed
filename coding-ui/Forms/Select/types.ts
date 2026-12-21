/** 尺寸：default 30px / small 24px */
export type SelectSize = 'default' | 'small'

/** 选项 */
export interface SelectOption {
  /** 展示文本 */
  label: string
  /** 选项值 */
  value: string
  /** 禁用 */
  disabled?: boolean
  /** 分组名（同组连续排列时自动渲染分组标题） */
  group?: string
}
