/**
 * 业务说明：图标分类 · 删除 / 回收站
 * 路径：src/icon/classify/trash.ts
 */
import { createStrokeIcon } from '../createIcon'

export const IconTrash = createStrokeIcon([
  ['path', { "d": "M3 6h18" }],
  ['path', { "d": "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }],
  ['path', { "d": "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }],
])

export const IconTrashDelete = createStrokeIcon([
  ['path', { "d": "M3 6h18" }],
  ['path', { "d": "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" }],
  ['path', { "d": "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }],
  ['path', { "d": "M10 11v6" }],
  ['path', { "d": "M14 11v6" }],
])

export const IconTrashEmpty = createStrokeIcon([
  ['path', { "d": "M8 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" }],
  ['path', { "d": "M6 6v13a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" }],
  ['path', { "d": "M4.5 6h11" }],
  ['path', { "d": "M18 4h4" }],
  ['path', { "d": "M18 8h4" }],
  ['path', { "d": "M18 12h4" }],
])
