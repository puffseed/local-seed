/**
 * 业务说明：coding-ui · Others/Appearances 外观业务统一出口（开箱即用）
 *
 * ⚠️ 相辅相成约定：本目录（组件 + 逻辑）必须与 coding-rules/ui-variables 五件套一同引入——
 *   ThemeVariable.css / AppearanceVariable.css / SystemVariable.css / ProjectReset.css / Animation.css，
 *   缺一不可（特色主题 Token 覆写在 AppearanceVariable.css）。
 *
 * ========== 接入三步 ==========
 * 1. main.ts：import '@/coding-ui/Others/Appearances' 中 useAppearance → initFromStorage() +
 *    每分钟 calibrate()（auto 模式跨浅色窗口自动切换）+ storage 跨窗口实时同步；
 *    如需项目专属存储键先调 configureAppearance
 * 2. App.vue / 页头：渲染 <AppearanceThemeDialog v-model="visible" />（菜单入口触发）
 * 3. CSS：main.ts 按序引入 coding-rules/ui-variables 五件套（底座 + 特色主题 Token）
 */
import AppearanceThemeDialog from './AppearanceThemeDialog.vue'

export { AppearanceThemeDialog, AppearanceThemeDialog as default }
export { useAppearance, configureAppearance } from './useAppearance'
export { playAppearanceSwitch } from './switchAppearance'
export { default as AppearanceThemePreview } from './AppearanceThemePreview.vue'
export { default as AppearanceThemeCard } from './AppearanceThemeCard.vue'
export {
  APPEARANCE_ATTR,
  APPEARANCE_META_COLOR,
  APPEARANCE_THEMES,
  APPEARANCE_THEME_LABELS,
  normalizeAppearanceMode,
  resolveAppearance,
  resolveAppearanceByMode,
} from './appearance'
export type { Appearance, AppearanceMode } from './types'
