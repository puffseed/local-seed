/**
 * 业务说明：图标分类 · 预览 / 扫描 / 视觉
 * 路径：src/icon/classify/media.ts
 */
import { createStrokeIcon } from '../createIcon'

export const IconEye = createStrokeIcon([
  ['path', { "d": "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" }],
  ['circle', { "cx": 12, "cy": 12, "r": 3 }],
])

export const IconScan = createStrokeIcon([
  ['path', { "d": "M8 3H5a2 2 0 0 0-2 2v3" }],
  ['path', { "d": "M16 3h3a2 2 0 0 1 2 2v3" }],
  ['path', { "d": "M8 21H5a2 2 0 0 1-2-2v-3" }],
  ['path', { "d": "M16 21h3a2 2 0 0 0 2-2v-3" }],
])

export const IconScanOff = createStrokeIcon([
  ['path', { "d": "M8 3v3a2 2 0 0 1-2 2H3" }],
  ['path', { "d": "M21 8h-3a2 2 0 0 1-2-2V3" }],
  ['path', { "d": "M3 16h3a2 2 0 0 1 2 2v3" }],
  ['path', { "d": "M16 21v-3a2 2 0 0 1 2-2h3" }],
])
