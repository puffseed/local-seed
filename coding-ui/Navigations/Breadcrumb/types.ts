import type { Component } from 'vue'

/** 下拉菜单项 */
export interface BreadcrumbDropdownOption {
  /** 唯一键 */
  key: string
  /** 展示文案 */
  label: string
  /** 禁用 */
  disabled?: boolean
  /** 可选跳转 */
  href?: string
}

/** 面包屑项 */
export interface BreadcrumbItem {
  /** 唯一键（缺省用下标） */
  key?: string
  /** 文案（可空：仅图标） */
  label?: string
  /** 链接；末项忽略 */
  href?: string
  /** 前置图标组件 */
  icon?: Component
  /** 下拉菜单（有值时展示小三角） */
  dropdown?: BreadcrumbDropdownOption[]
  /** 禁用点击 */
  disabled?: boolean
}
