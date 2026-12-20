/** 标签语义色 */
export type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'
/** 标签效果 */

export type TagEffect = 'light' | 'dark' | 'plain'

/** 下拉选项标签的选项 */
export type TagOption = {
  /** 选项值（v-model 绑定值） */
  value: string
  /** 选项文案 */
  label: string
}
