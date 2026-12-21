/** 终端类型：移动端 / 平板端 / 网页端 */
export type TerminalType = 'mobile' | 'tablet' | 'web'

/**
 * 屏幕方向
 * - mobile：仅竖版（忽略横版）
 * - tablet：竖版 / 横版
 * - web：仅横版（忽略竖版）
 */
export type TerminalOrientation = 'portrait' | 'landscape'
