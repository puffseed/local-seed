/** Loading 时序配置（实现见 loadingTiming.ts） */
export type { LoadingTiming } from './loadingTiming'

/**
 * 加载形态
 * - brand：站名 +「加载中…」（默认）
 * - dots / squares / wifi / bar / orbit / bike / heart / keyboard
 */
export type LoadingType =
  | 'brand'
  | 'dots'
  | 'squares'
  | 'wifi'
  | 'bar'
  | 'orbit'
  | 'bike'
  | 'heart'
  | 'keyboard'
