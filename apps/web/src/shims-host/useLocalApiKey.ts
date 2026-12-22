/**
 * 业务说明：宿主能力垫片（预览应用专用）
 * - coding-kit LargeModel 族按宿主仓（Nuxt）约定引用 `~` 别名的可选宿主能力；
 *   预览应用无该宿主上下文，此处提供空实现兜底，使「视觉组件」预览可全量注册，
 *   LargeModel 组件仅在被访问的预览页渲染时才会触达这些桩
 */

/** 供应商标签（空集：模型徽章下拉为空，不影响组件结构预览） */
export const AI_VENDORS: unknown[] = []

export function findVendor(): undefined {
  return undefined
}

/** 跨组件活跃模型信号（预览无消费方，空实现） */
export const AI_ACTIVE_CHANGED_EVENT = 'ai-active-changed'

export function setActiveOfflineModel(): void {
  /* 预览无离线模型面板，空实现 */
}

export function useLocalApiKey(): Record<string, unknown> {
  return {
    localApiKeys: [],
    addLocalApiKey: () => {},
    removeLocalApiKey: () => {},
    clearAllLocalApiKeys: () => {},
  }
}
