/** 显示位置 */
export type SectionTitleAlign = 'left' | 'center' | 'right'

/** 标题分类：一级 / 二级 / 三级 */
export type SectionTitleLevel = 1 | 2 | 3

/**
 * 标题类型：
 * - classic 经典左竖线（分类可调，实现在 index）
 * - ears 居中双耳（分类可调，实现在 index）
 * - underline 居中横线 + 副标题在线下（分类可调，实现在 index）
 * - exquisite 精美套件（形态锁定，模块 Exquisite.vue；后续可增更多套件名）
 */
export type SectionTitleType = 'classic' | 'ears' | 'underline' | 'exquisite'
