/**
 * 业务说明：图标分类 · 文档 / 文件类型 / 列表
 * 路径：src/icon/classify/document.ts
 */
import { createStrokeIcon } from '../createIcon'

export const IconBook = createStrokeIcon([
  ['path', { "d": "M4 19.5A2.5 2.5 0 0 1 6.5 17H20" }],
  ['path', { "d": "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" }],
])

export const IconFile = createStrokeIcon([
  ['path', { "d": "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" }],
  ['path', { "d": "M14 3v5h5" }],
])

export const IconIdCard = createStrokeIcon([
  ['rect', { "x": 3, "y": 5, "width": 18, "height": 14, "rx": 2 }],
  ['circle', { "cx": 8.5, "cy": 11, "r": 2 }],
  ['path', { "d": "M13 9.5h5" }],
  ['path', { "d": "M13 13h5" }],
  ['path', { "d": "M6.2 16c.7-1.5 1.7-2.3 2.3-2.3s1.6.8 2.3 2.3" }],
])

export const IconImage = createStrokeIcon([
  ['rect', { "x": 3, "y": 3, "width": 18, "height": 18, "rx": 2 }],
  ['circle', { "cx": 9, "cy": 9, "r": 2 }],
  ['path', { "d": "m21 15-3.6-3.6a1.5 1.5 0 0 0-2.12 0L9 18" }],
])

export const IconKindHtml = createStrokeIcon([
  ['path', { "d": "m8 8-5 4 5 4" }],
  ['path', { "d": "m16 8 5 4-5 4" }],
  ['path', { "d": "m13 5-2 14" }],
])

export const IconKindPdf = createStrokeIcon([
  ['path', { "d": "M6 2h9l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" }],
  ['path', { "d": "M15 2v5h5" }],
  ['path', { "d": "M9 13h6" }],
  ['path', { "d": "M9 17h4" }],
])

export const IconLayers = createStrokeIcon([
  ['path', { "d": "m12 3 9 5-9 5-9-5 9-5Z" }],
  ['path', { "d": "m3 14 9 5 9-5" }],
])

export const IconList = createStrokeIcon([
  ['line', { "x1": 8, "x2": 21, "y1": 6, "y2": 6 }],
  ['line', { "x1": 8, "x2": 21, "y1": 12, "y2": 12 }],
  ['line', { "x1": 8, "x2": 21, "y1": 18, "y2": 18 }],
  ['line', { "x1": 3, "x2": 3.01, "y1": 6, "y2": 6 }],
  ['line', { "x1": 3, "x2": 3.01, "y1": 12, "y2": 12 }],
  ['line', { "x1": 3, "x2": 3.01, "y1": 18, "y2": 18 }],
])

export const IconNotebook = createStrokeIcon([
  ['path', { "d": "M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2Z" }],
  ['path', { "d": "M9 7h6M9 11h6" }],
])

export const IconTicket = createStrokeIcon([
  ['path', { "d": "M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6Z" }],
  ['path', { "d": "M13 5v2" }],
  ['path', { "d": "M13 17v2" }],
  ['path', { "d": "M13 11v2" }],
])
