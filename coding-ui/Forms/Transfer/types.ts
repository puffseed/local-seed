/** 穿梭项 */
export interface TransferItem {
  /** 唯一键 */
  key: string | number
  /** 展示文案 */
  label: string
  /** 禁用不可操作 */
  disabled?: boolean
}
