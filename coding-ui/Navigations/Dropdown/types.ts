import type { Component } from 'vue'

/** 触发方式 */
export type DropdownTrigger = 'hover' | 'click'
/** 弹出位置 */

export type DropdownPlacement =
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'top'
  | 'top-start'
  | 'top-end'

/** 菜单项 */

export interface DropdownItem {
  /** 唯一键（command 回传） */
  key: string
  /** 展示文案 */
  label: string
  /** 禁用 */
  disabled?: boolean
  /** 顶部分割线 */
  divided?: boolean
  /** 前置图标 */
  icon?: Component
}
