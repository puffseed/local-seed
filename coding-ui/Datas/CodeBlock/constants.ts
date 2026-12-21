/** CodeBlock 字号 / 缩进选项 */
export const FONT_SIZE_OPTIONS = [12, 13, 14, 15, 16] as const
export const INDENT_WIDTH_OPTIONS = [2, 4, 8] as const

export type CodeBlockFontSize = (typeof FONT_SIZE_OPTIONS)[number]
export type CodeBlockIndentWidth = (typeof INDENT_WIDTH_OPTIONS)[number]
