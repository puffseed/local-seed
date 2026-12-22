/**
 * 业务说明：宿主能力垫片（预览应用专用）
 * - coding-kit LargeModel 族按宿主仓（Nuxt）约定引用 `~` 别名的可选宿主能力；
 *   预览应用无该宿主上下文，此处提供空实现兜底
 */

/** 离线模型清单（空集：模型徽章下拉为空，不影响组件结构预览） */
export const OFFLINE_MODELS: unknown[] = []

export function getActiveOfflineModelId(): string {
  return ''
}

export function isLocalModelActive(): boolean {
  return false
}

export function readOfflineModelPath(): string {
  return ''
}

export function setActiveOfflineModel(): void {}
