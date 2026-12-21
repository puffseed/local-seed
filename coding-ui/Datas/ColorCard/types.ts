/** 颜色卡单项 */
export interface ColorCardItem {
  /** 色值（写入 --color，点击复制） */
  color: string
  /** 悬停提示文案；缺省展示 color */
  label?: string
}
