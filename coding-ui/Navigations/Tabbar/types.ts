export interface TabbarItem {
  /** 唯一标识（同时用于选中态匹配） */
  key: string
  /**
   * 底部文案（可选）
   * - 不传 / 空：仅图标（默认）
   * - 有值：上图标、下文字
   */
  label?: string
  /** iconfont 图标类名（可选；与 #icon 插槽二选一） */
  icon?: string
  /** 中心凸起主操作（圆形主色钮） */
  featured?: boolean
}
