import type { Component } from 'vue'

/** 尺寸：default 30px / small 24px */
export type TabsSize = 'default' | 'small'

/** 形态：基础 / 滑块 / 芯片 / 精美标签 */
export type TabsVariant = 'basic' | 'slider' | 'chip' | 'exquisite'

/** 切换项 */
export interface TabItem {
  /** 唯一名（推荐） */
  name?: string
  /** name 别名（兼容 value） */
  value?: string
  /** 展示文案 */
  label: string
  /** 禁用 */
  disabled?: boolean
  /** 前置图标（滑块 · 基础均可） */
  icon?: Component
  /** 主文案右侧小圆点（基础 / 副文案） */
  dot?: boolean
  /** 副文案（如 Day / Week） */
  sub?: string
}
