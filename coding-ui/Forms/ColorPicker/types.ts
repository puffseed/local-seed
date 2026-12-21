/**
 * ColorPicker · 色值类型（与组件同目录；经本目录 index / 根入口再导出）
 * - solid：纯色 + 透明度
 * - linear：线性渐变（角度 0 | 90 + 色标 stops）
 */

/** 渐变色标 */
export interface ColorGroupStop {
  /** 色值 #RRGGBB */
  color: string
  /** 透明度 0..1 */
  alpha: number
  /** 位置 0..100 */
  position: number
}

/** 纯色组 */
export interface ColorSolidValue {
  mode: 'solid'
  color: string
  alpha: number
}

/** 线性渐变（亦作 ColorGradientValue） */
export interface ColorGradientValue {
  mode: 'linear'
  /** 仅支持水平 0 / 垂直 90 */
  angle: 0 | 90
  stops: ColorGroupStop[]
}

/** 色值组：纯色或线性渐变 */
export type ColorGroupValue = ColorSolidValue | ColorGradientValue
