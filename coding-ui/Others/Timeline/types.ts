/** 时间线项状态 */
export type TimelineStatus = 'completed' | 'active' | 'pending'

/** 时间线项 */

export interface TimelineItem {
  /** 标题 */
  title: string
  /** 时间戳文案 */
  timestamp?: string
  /** 状态徽标文案（可选；默认按 status 推导） */
  statusText?: string
  /** 状态 */
  status?: TimelineStatus
  /** 节点色（覆盖默认） */
  color?: string
  /** 节点尺寸 px（缺省 24，与竖式 Steps 节点对齐） */
  size?: number
  /** 内容描述 */
  content?: string
}
