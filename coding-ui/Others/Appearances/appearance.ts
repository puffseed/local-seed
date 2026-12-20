/**
 * 业务说明：外观主题解析与常量（coding-ui · Others/Appearances 独立维护，开箱即用）
 * - 基础双外观 light / dark（底座 Token 维护在 coding-rules/ui-variables/ThemeVariable.css）
 *   + 特色主题 forest / senro-ai / cicada / maple / ice
 *   （特色主题 Token 覆写维护在 coding-rules/ui-variables/AppearanceVariable.css，随主题文件一同引入）
 * - 模式 auto = 按本地时间在浅色窗口（06:00-18:00）内自动解析
 * - 触发：<html data-theme="...">；持久化 localStorage（键可经 configureAppearance 配置，
 *   默认通用键 'senro:appearance-mode'；历史 puffseed-ai 主题键归一为 senro-ai）
 * - 跨窗口：useAppearance 监听 storage，其它标签页 / 窗口切换主题后本页实时跟随
 * - ⚠️ 相辅相成：本目录组件必须与 coding-rules/ui-variables 五件套一同引入，缺一不可
 */

export type Appearance =
  | 'light'
  | 'dark'
  | 'forest'
  | 'senro-ai'
  | 'cicada'
  | 'maple'
  | 'ice'

export type AppearanceMode = 'auto' | Appearance

export const APPEARANCE_ATTR = 'data-theme'

/** 通用缺省存储键（业务侧可用 configureAppearance 覆写为项目专属键） */
export const APPEARANCE_MODE_STORAGE_KEY = 'senro:appearance-mode'

/** 全部可用主题键清单（弹窗渲染共源；新增主题须与 AppearanceVariable.css 的 Token 块同步登记） */
export const APPEARANCE_THEMES: readonly Appearance[] = [
  'light',
  'dark',
  'forest',
  'senro-ai',
  'cicada',
  'maple',
  'ice',
]

export const APPEARANCE_THEME_LABELS: Record<AppearanceMode, string> = {
  auto: '自动',
  light: '浅色',
  dark: '深色',
  forest: '森林',
  'senro-ai': '普菲森德开源',
  cicada: '蝉鸣',
  maple: '枫叶',
  ice: '冰雪',
}

/** meta theme-color / 过渡铺底色（与各主题页面底色一致） */
export const APPEARANCE_META_COLOR: Record<Appearance, string> = {
  light: '#f5f5f7',
  dark: '#000000',
  forest: '#f0f6ef',
  'senro-ai': '#eef5ff',
  cicada: '#f6f9ef',
  maple: '#faf2ec',
  ice: '#eef4f8',
}

/* ===== 存储键配置（模块级单例；应用启动时业务可覆写一次） ===== */
let storageKey = APPEARANCE_MODE_STORAGE_KEY

/** 外观业务全局配置（当前支持自定义 localStorage 存储键；应用启动时调用一次） */
export function configureAppearance(options: { storageKey?: string }): void {
  if (options.storageKey) storageKey = options.storageKey
}

/** 当前生效的存储键（读写持久化共用） */
export function getAppearanceStorageKey(): string {
  return storageKey
}

/** 将历史 / 外部主题键归一为现行 AppearanceMode（`puffseed-ai` → `senro-ai`） */
export function normalizeAppearanceMode(raw: string | null | undefined): AppearanceMode {
  if (!raw || raw === 'auto') return 'auto'
  const key = raw === 'puffseed-ai' ? 'senro-ai' : raw
  if ((APPEARANCE_THEMES as readonly string[]).includes(key)) return key as Appearance
  return 'auto'
}

export const LIGHT_WINDOW = {
  start: 6 * 60,
  end: 18 * 60,
} as const

export function resolveAppearance(date: Date = new Date()): Appearance {
  const minutes = date.getHours() * 60 + date.getMinutes()
  const inLightWindow = minutes >= LIGHT_WINDOW.start && minutes <= LIGHT_WINDOW.end
  return inLightWindow ? 'light' : 'dark'
}

export function resolveAppearanceByMode(
  mode: AppearanceMode,
  date: Date = new Date(),
): Appearance {
  return mode === 'auto' ? resolveAppearance(date) : mode
}
