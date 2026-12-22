/**
 * 业务说明：coding-kit 制品内 SFC 的类型垫片
 * - 制品以 .vue 源码直发，vue-tsc 会顺带检查其源码（如 Logo 内部的 TS6133 瑕疵）
 *   并被本仓 noUnusedLocals 严格模式放大为错误
 * - 此处将具体导入 specifier 声明为任意组件类型，跳过对制品源码的检查；
 *   运行时由 Vite 按 package exports 解析真实文件，不受影响
 * - 后续按需新增其他直引组件时在此追加 declare module
 */
declare module 'coding-kit/coding-ui/Basics/Logo/index.vue' {
  import type { DefineComponent } from 'vue'
  const SeedLogo: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default SeedLogo
}

declare module 'coding-kit/coding-ui/Others/Appearances/AppearanceThemeDialog.vue' {
  import type { DefineComponent } from 'vue'
  const AppearanceThemeDialog: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default AppearanceThemeDialog
}
