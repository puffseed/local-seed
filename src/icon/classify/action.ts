/**
 * 业务说明：图标分类 · 通用操作（增删改查、发送、刷新、锁定等）
 * 路径：src/icon/classify/action.ts
 */
import { createFillIcon, createStrokeIcon } from '../createIcon'

export const IconAddExternal = createFillIcon("0 0 1024 1024", [
  ['path', { "d": "M478.866286 68.388571v63.122286H163.474286a63.049143 63.049143 0 0 0-63.049143 63.049143v630.784c0 34.889143 28.233143 63.122286 63.049143 63.122286h630.784a63.049143 63.049143 0 0 0 63.049143-63.122286V509.952h63.122285v315.392a126.171429 126.171429 0 0 1-126.171428 126.171429H163.474286A126.171429 126.171429 0 0 1 37.302857 825.344V194.56A126.171429 126.171429 0 0 1 163.474286 68.388571h315.392z m87.04 462.043429a31.524571 31.524571 0 1 1-47.908572-40.96L896.438857 47.908571a31.524571 31.524571 0 1 1 47.908572 40.96L565.906286 530.505143z" }],
])

/** 批量删除 / 批量勾选：九宫格 + 左下勾选（fill · 1024） */
export const IconBatchCheck = createFillIcon('0 0 1024 1024', [
  [
    'path',
    {
      d: 'M401.2 535.4h-227c-46.7 0-84.8 38.1-84.8 84.8v227c0 46.7 38.1 84.8 84.8 84.8h227c46.7 0 84.8-38.1 84.8-84.8v-227c0-46.7-38.1-84.8-84.8-84.8z m9.4 311.8c0 5.1-4.3 9.4-9.4 9.4h-227c-5.1 0-9.4-4.3-9.4-9.4v-227c0-5.1 4.3-9.4 9.4-9.4h227c5.1 0 9.4 4.3 9.4 9.4v227zM849.2 535.4h-227c-46.7 0-84.8 38.1-84.8 84.8v227c0 46.7 38.1 84.8 84.8 84.8h227c46.7 0 84.8-38.1 84.8-84.8v-227c0-46.7-38.1-84.8-84.8-84.8z m9.4 311.8c0 5.1-4.3 9.4-9.4 9.4h-227c-5.1 0-9.4-4.3-9.4-9.4v-227c0-5.1 4.3-9.4 9.4-9.4h227c5.1 0 9.4 4.3 9.4 9.4v227zM849.2 88.9h-227c-46.7 0-84.8 38.1-84.8 84.8v227c0 46.7 38.1 84.8 84.8 84.8h227c46.7 0 84.8-38.1 84.8-84.8v-227c0-46.7-38.1-84.8-84.8-84.8z m9.4 311.8c0 5.1-4.3 9.4-9.4 9.4h-227c-5.1 0-9.4-4.3-9.4-9.4v-227c0-5.1 4.3-9.4 9.4-9.4h227c5.1 0 9.4 4.3 9.4 9.4v227zM491.3 156.2c-14.7-14.7-38.6-14.7-53.3 0L256.1 338 155.3 237.3c-14.7-14.7-38.6-14.7-53.3 0l-1.7 1.7c-14.7 14.7-14.7 38.6 0 53.3l127.4 127.4 1.7 1.7c14.7 14.7 38.6 14.7 53.3 0l210.2-210.2c14.7-14.7 14.7-38.6 0-53.3l-1.6-1.7z',
    },
  ],
])

export const IconCheck = createStrokeIcon([
  ['path', { "d": "M20 6 9 17l-5-5" }],
])

export const IconCheckCircle = createStrokeIcon([
  ['path', { "d": "m4 12.5 5 5L20 7" }],
])

export const IconCheckThick = createStrokeIcon([
  ['path', { "d": "m5 13 4 4L19 7" }],
])

export const IconDownload = createStrokeIcon([
  ['path', { "d": "M12 3v12" }],
  ['path', { "d": "m7 10 5 5 5-5" }],
  ['path', { "d": "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" }],
])

export const IconDownloadLine = createStrokeIcon([
  ['path', { "d": "M12 3v12" }],
  ['path', { "d": "m7 10 5 5 5-5" }],
  ['path', { "d": "M4 21h16" }],
])

export const IconGripVertical = createFillIcon("0 0 24 24", [
  ['circle', { "cx": 9, "cy": 5, "r": 1.7 }],
  ['circle', { "cx": 15, "cy": 5, "r": 1.7 }],
  ['circle', { "cx": 9, "cy": 12, "r": 1.7 }],
  ['circle', { "cx": 15, "cy": 12, "r": 1.7 }],
  ['circle', { "cx": 9, "cy": 19, "r": 1.7 }],
  ['circle', { "cx": 15, "cy": 19, "r": 1.7 }],
])

export const IconListCheck = createStrokeIcon([
  ['path', { "d": "M3 6h8" }],
  ['path', { "d": "M3 12h8" }],
  ['path', { "d": "M3 18h8" }],
  ['path', { "d": "m14 8 3 3 5-5" }],
])

export const IconLockClosed = createStrokeIcon([
  ['rect', { "x": 5, "y": 11, "width": 14, "height": 9, "rx": 2 }],
  ['path', { "d": "M8 11V7a4 4 0 0 1 8 0v4" }],
])

export const IconLockOpen = createStrokeIcon([
  ['rect', { "x": 5, "y": 11, "width": 14, "height": 9, "rx": 2 }],
  ['path', { "d": "M8 11V7a4 4 0 0 1 7.5-1.9" }],
])

export const IconPencil = createStrokeIcon([
  ['path', { "d": "M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" }],
])

export const IconPencilFill = createFillIcon("0 0 24 24", [
  ['path', { "d": "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" }],
])

export const IconPlus = createStrokeIcon([
  ['path', { "d": "M12 5v14" }],
  ['path', { "d": "M5 12h14" }],
])

export const IconRefresh = createStrokeIcon([
  ['path', { "d": "M21 12a9 9 0 1 1-2.64-6.36" }],
  ['path', { "d": "M21 3v6h-6" }],
])

/** 文稿类型统一替换：左右对换箭头（stroke · 24） */
export const IconArrowLeftRight = createStrokeIcon([
  ['path', { d: 'M8 3 4 7l4 4' }],
  ['path', { d: 'M4 7h16' }],
  ['path', { d: 'm16 21 4-4-4-4' }],
  ['path', { d: 'M20 17H4' }],
])

export const IconSearch = createStrokeIcon([
  ['circle', { "cx": 11, "cy": 11, "r": 7 }],
  ['path', { "d": "m20 20-3.5-3.5" }],
])

export const IconSend = createStrokeIcon([
  ['path', { "d": "m22 2-7 20-4-9-9-4Z" }],
  ['path', { "d": "M22 2 11 13" }],
])

export const IconStop = createStrokeIcon([
  ['rect', { "x": 7, "y": 7, "width": 10, "height": 10, "rx": 1.5 }],
])

export const IconUndo = createStrokeIcon([
  ['path', { "d": "M3 12a9 9 0 1 0 2.6-6.4L3 8" }],
  ['path', { "d": "M3 3v5h5" }],
])

export const IconUpload = createStrokeIcon([
  ['path', { "d": "M12 15V3" }],
  ['path', { "d": "m7 8 5-5 5 5" }],
  ['path', { "d": "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" }],
])

export const IconUploadLine = createStrokeIcon([
  ['path', { "d": "M12 21V9" }],
  ['path', { "d": "m7 14 5-5 5 5" }],
  ['path', { "d": "M4 3h16" }],
])

export const IconX = createStrokeIcon([
  ['path', { "d": "m6 6 12 12M18 6 6 18" }],
])
