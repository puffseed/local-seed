/** 图标水平位置：默认右侧，可选左侧 */
export type BannerIconPosition = 'left' | 'right'

/** 轮播 / 单条横幅数据 */
export interface BannerItem {
  /** 标题 */
  title: string
  /** 描述（可选） */
  description?: string
  /**
   * 图标：阿里 iconfont 类名，或 png / jpeg / webp / svg 图片地址
   * 与 #icon 插槽二选一，插槽优先
   */
  icon?: string
  /** 图标位置：right 右侧（默认）/ left 左侧；缺省跟随组件 icon-position */
  iconPosition?: BannerIconPosition
  /** 按钮文案（可选） */
  buttonText?: string
  /** 内置按钮禁用 */
  buttonDisabled?: boolean
  /** 稳定主键（缺省用下标） */
  key?: string | number
}
