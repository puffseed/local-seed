/**
 * 业务说明：图标分类 · 导航 / 折叠 / 菜单 / 更多
 * 路径：src/icon/classify/navigation.ts
 */
import { createFillIcon, createStrokeIcon } from '../createIcon'

export const IconArrowLeft = createStrokeIcon([
  ['path', { "d": "M19 12H5" }],
  ['path', { "d": "m12 19-7-7 7-7" }],
])

export const IconArrowRight = createStrokeIcon([
  ['path', { "d": "M5 12h14" }],
  ['path', { "d": "m12 5 7 7-7 7" }],
])

export const IconChevronDown = createStrokeIcon([
  ['path', { "d": "m6 9 6 6 6-6" }],
])

export const IconChevronLeft = createStrokeIcon([
  ['path', { "d": "m15 18-6-6 6-6" }],
])

export const IconChevronRight = createStrokeIcon([
  ['path', { "d": "m9 6 6 6-6 6" }],
])

export const IconChevronRightSm = createStrokeIcon([
  ['path', { "d": "m9 18 6-6-6-6" }],
])

export const IconChevronUp = createStrokeIcon([
  ['path', { "d": "m18 15-6-6-6 6" }],
])

export const IconMenu = createStrokeIcon([
  ['path', { "d": "M4 6h16" }],
  ['path', { "d": "M4 12h16" }],
  ['path', { "d": "M4 18h16" }],
])

export const IconMoreHorizontal = createFillIcon("0 0 24 24", [
  ['circle', { "cx": 5, "cy": 12, "r": 1.8 }],
  ['circle', { "cx": 12, "cy": 12, "r": 1.8 }],
  ['circle', { "cx": 19, "cy": 12, "r": 1.8 }],
])

export const IconMoreVertical = createFillIcon("0 0 24 24", [
  ['circle', { "cx": 12, "cy": 5, "r": 1.8 }],
  ['circle', { "cx": 12, "cy": 12, "r": 1.8 }],
  ['circle', { "cx": 12, "cy": 19, "r": 1.8 }],
])

export const IconSplit = createStrokeIcon([
  ['path', { "d": "M8 12h8" }],
  ['path', { "d": "m5 9-3 3 3 3" }],
  ['path', { "d": "m19 9 3 3-3 3" }],
])

/** 浏览器：地球 + 轨迹填充（1024 框 · currentColor） */
export const IconGlobe = createFillIcon('0 0 1024 1024', [
  [
    'path',
    {
      d: 'M485.376 931.84c-231.424 0-419.84-188.416-419.84-419.84S253.952 92.16 485.376 92.16c197.632 0 370.688 140.288 410.624 333.824 2.048 11.264 4.096 23.552 6.144 34.816 2.048 16.384-10.24 31.744-26.624 33.792-16.384 2.048-31.744-10.24-33.792-26.624-1.024-10.24-3.072-20.48-5.12-29.696-34.816-165.888-182.272-286.72-352.256-286.72-197.632 1.024-358.4 161.792-358.4 360.448S286.72 871.424 485.376 871.424c177.152 0 329.728-132.096 355.328-306.176 2.048-16.384 17.408-27.648 33.792-25.6 16.384 2.048 27.648 17.408 25.6 33.792-29.696 204.8-208.896 358.4-414.72 358.4z',
    },
  ],
  [
    'path',
    {
      d: 'M95.232 758.784c-45.056 0-70.656-12.288-80.896-36.864-19.456-45.056 34.816-94.208 77.824-126.976 13.312-10.24 31.744-8.192 41.984 5.12 10.24 13.312 8.192 31.744-5.12 41.984-36.864 28.672-51.2 46.08-56.32 55.296 39.936 10.24 202.752-16.384 464.896-130.048s393.216-215.04 412.672-250.88c-12.288-3.072-47.104-5.12-131.072 14.336-16.384 4.096-32.768-6.144-35.84-22.528-4.096-16.384 6.144-32.768 22.528-35.84 122.88-28.672 185.344-22.528 203.776 18.432 17.408 40.96-19.456 90.112-121.856 158.72-82.944 56.32-198.656 117.76-325.632 173.056C435.2 677.888 311.296 720.896 212.992 742.4c-48.128 11.264-87.04 16.384-117.76 16.384z',
    },
  ],
])
