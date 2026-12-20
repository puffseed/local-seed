import type { Ref } from 'vue'

/** 位置类型：顶部 / 底部 / 左上 / 右上 / 左下 / 右下 / 水平垂直居中 */
export type ToastPosition =
  | 'top'
  | 'bottom'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'center'

/** useToast 返回值 */
export interface ToastApi {
  /** 提示文案 */
  message: Ref<string>
  /** 通知序号 */
  seq: Ref<number>
  /** 单次覆盖位置 */
  notifyPosition: Ref<ToastPosition | null>
  /** 触发一条反馈提示；第二参可临时覆盖位置 */
  notify: (text: string, position?: ToastPosition) => void
}
