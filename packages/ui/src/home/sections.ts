/**
 * 业务说明：首页模块划分与锚点定义（对齐 LocalOrator 首页信息架构）
 * - 桌面端页头 Tabs chip 与移动端抽屉共用同一份选项
 * - sectionDomId 生成各模块 DOM 锚点，滚动高亮与点击定位共用
 */
export type HomeSection = 'home' | 'features' | 'flow' | 'audience' | 'download' | 'about'

export const SECTION_OPTIONS: Array<{ value: HomeSection; label: string }> = [
  { value: 'home', label: '首页' },
  { value: 'features', label: '核心能力' },
  { value: 'flow', label: '使用流程' },
  { value: 'audience', label: '适用人群' },
  { value: 'download', label: '客户端下载' },
  { value: 'about', label: '关于' },
]

export function sectionDomId(section: HomeSection): string {
  return `home-section-${section}`
}
