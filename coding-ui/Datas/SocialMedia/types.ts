import type { Component } from 'vue'

/** 社交媒体项 */
export interface SocialMediaItem {
  /** 唯一键（兼 data-social，驱动品牌色） */
  key: string
  /** Tooltip / aria 文案 */
  label: string
  /** 跳转地址 */
  href: string
  /** 品牌填充色（hover 升起层）；缺省用内置色板或 primary */
  color?: string
  /**
   * 阿里 iconfont 类名（如 `icon-wechat`）
   * 与 path / svg / #icon 互斥；优先级：#icon > svg > icon > path
   * 业务仓须已引入对应 iconfont 样式
   */
  icon?: string
  /**
   * Vue 组件形式的 SVG（内联 SVG 组件）
   * 优先级低于 #icon 插槽，高于 iconfont / path
   */
  svg?: Component
  /** SVG path d（viewBox 0 0 24 24）；无更高优先级图标时使用 */
  path?: string
}
