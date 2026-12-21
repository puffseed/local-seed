/** 步骤状态 */
export type StepStatus = 'wait' | 'process' | 'finish' | 'error'

/** 步骤项 */

export interface StepItem {
  /** 标题 */
  title: string
  /** 描述 */
  description?: string
  /** 强制状态（覆盖按 active 推导） */
  status?: StepStatus
}
