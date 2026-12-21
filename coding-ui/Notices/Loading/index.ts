/**
 * Loading 组件目录出口（与 Appearances 同构）
 * - 默认导出：加载组件
 * - 具名导出：站名勾勒时效纯函数（业务收层可复用，勿深路径旁挂旧文件）
 */
export { default } from './Loading.vue'
export {
  resolveLoadingTiming,
  LOADING_DRAW_DELAY_MS,
  LOADING_TARGET_MS,
} from './loadingTiming'
export type { LoadingTiming } from './types'
