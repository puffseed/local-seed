/**
 * CodeBlock 目录出口（类型 / 常量表 / 高亮工具）
 * 组件入口：同目录 index.vue
 */
export type {
  CodeBlockLanguage,
  CodeBlockMode,
  CodeBlockTheme,
  CodeBlockIndentMode,
} from './types'
export { SENRO_CODE_BLOCK_LANGUAGES, SENRO_CODE_BLOCK_THEMES } from './types'
export { highlightCodeToHtml, languageSupportsHighlight } from './highlight'
export type { CodeBlockTokenKind } from './highlight'
