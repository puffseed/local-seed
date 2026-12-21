/**
 * 业务说明：图标分类 · 系统 / 窗口 / 设置 / 资源占用 / 密钥
 * 路径：src/icon/classify/system.ts
 */
import { createFillIcon, createStrokeIcon } from '../createIcon'

export const IconBolt = createStrokeIcon([
  ['path', { "d": "M13 2 4.5 13.5H12L11 22l8.5-11.5H13L13 2z" }],
])

export const IconCpu = createStrokeIcon([
  ['rect', { "x": 4, "y": 4, "width": 16, "height": 16, "rx": 2 }],
  ['rect', { "x": 9, "y": 9, "width": 6, "height": 6 }],
  ['path', { "d": "M9 2v2" }],
  ['path', { "d": "M15 2v2" }],
  ['path', { "d": "M9 20v2" }],
  ['path', { "d": "M15 20v2" }],
  ['path', { "d": "M2 9h2" }],
  ['path', { "d": "M2 15h2" }],
  ['path', { "d": "M20 9h2" }],
  ['path', { "d": "M20 15h2" }],
])

export const IconDatabase = createStrokeIcon([
  ['ellipse', { "cx": 12, "cy": 5, "rx": 9, "ry": 3 }],
  ['path', { "d": "M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" }],
  ['path', { "d": "M3 12c0 1.66 4 3 9 3s9-1.34 9-3" }],
])

export const IconHardDrive = createStrokeIcon([
  ['line', { "x1": 22, "x2": 2, "y1": 12, "y2": 12 }],
  ['path', { "d": "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" }],
  ['line', { "x1": 6, "x2": 6.01, "y1": 16, "y2": 16 }],
  ['line', { "x1": 10, "x2": 10.01, "y1": 16, "y2": 16 }],
])

export const IconInfo = createStrokeIcon([
  ['circle', { "cx": 12, "cy": 12, "r": 9, "stroke-width": 1.7 }],
  ['path', { "d": "M12 11v5", "stroke-width": 1.7, "stroke-linecap": "round" }],
  ['circle', { "cx": 12, "cy": 8, "r": 1, "fill": "currentColor", "stroke": "none" }],
])

export const IconKey = createStrokeIcon([
  ['circle', { "cx": 7.5, "cy": 15.5, "r": 4.5 }],
  ['path', { "d": "m11 12 9-9" }],
  ['path', { "d": "m16.5 6.5 3 3" }],
  ['path', { "d": "m13.5 9.5 3 3" }],
])

export const IconLightbulb = createStrokeIcon([
  ['path', { "d": "M12 3a6 6 0 0 0-4 10.5V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-3.5A6 6 0 0 0 12 3Z" }],
  ['path', { "d": "M9 21h6" }],
  ['path', { "d": "M10 17v1.5M14 17v1.5" }],
])

export const IconLoader = createStrokeIcon([
  ['path', { "d": "M12 3a9 9 0 1 0 9 9" }],
])

export const IconMoon = createStrokeIcon([
  ['path', { "d": "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" }],
])

export const IconPalette = createStrokeIcon([
  ['path', { "d": "M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H13a2 2 0 0 1 0-4h5a3 3 0 0 0 3-3c0-3.9-4-7-9-7Z" }],
  ['circle', { "cx": 7.5, "cy": 10.5, "r": 0.5 }],
  ['circle', { "cx": 12, "cy": 7.5, "r": 0.5 }],
  ['circle', { "cx": 16.5, "cy": 10.5, "r": 0.5 }],
])

export const IconPlug = createStrokeIcon([
  ['path', { "d": "M12 22v-5" }],
  ['path', { "d": "M9 8V2" }],
  ['path', { "d": "M15 8V2" }],
  ['path', { "d": "M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" }],
])

export const IconSettings = createStrokeIcon([
  ['circle', { "cx": 12, "cy": 12, "r": 3 }],
  ['path', { "d": "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" }],
])

export const IconUser = createStrokeIcon([
  ['circle', { "cx": 12, "cy": 8, "r": 3.5 }],
  ['path', { "d": "M5 20c.8-3.2 3.6-5 7-5s6.2 1.8 7 5" }],
])

export const IconWinMaximize = createStrokeIcon([
  ['rect', { "x": 5, "y": 5, "width": 14, "height": 14, "rx": 1.5 }],
])

export const IconWinMinimize = createStrokeIcon([
  ['path', { "d": "M5 12h14" }],
])

export const IconWinRestore = createStrokeIcon([
  ['rect', { "x": 8, "y": 8, "width": 11, "height": 11, "rx": 1.5 }],
  ['path', { "d": "M5 16V6.5A1.5 1.5 0 0 1 6.5 5H16" }],
])

export const IconZap = createStrokeIcon([
  ['path', { "d": "M13 2 4 14h6l-1 8 9-12h-6l1-8Z" }],
])

/** AI sparkles — alias of IconSparkles for workspace tool maps */
