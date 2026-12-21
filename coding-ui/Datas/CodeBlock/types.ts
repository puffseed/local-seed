/**
 * CodeBlock 类型与内置语言 / 主题表
 */
/** 语言选项 */
export interface CodeBlockLanguage {
  value: string
  label: string
}

/** 交互模式：编辑全功能 / 预览精简标题栏 */
export type CodeBlockMode = 'edit' | 'preview'

/** 风格主题 */
export type CodeBlockTheme =
  | 'puffseed-light-pro'
  | 'puffseed-light'
  | 'bracket-lights-pro'
  | 'one-dark-pro'
  | 'night-owl'
  | 'darcula'

/** 缩进模式 */
export type CodeBlockIndentMode = 'space' | 'tab'

/**
 * 内置语言表（Plain Text 置顶，其余按展示名排序）
 * - 前端：HTML / CSS / SCSS / Less / JS / TS / JSX / TSX / Vue / React / Svelte / JSON …
 * - 后端：Java / Go / Python / PHP / C# / Rust / Ruby / Kotlin / Scala / Node / SQL …
 * - 运维 / 配置：Bash / PowerShell / Dockerfile / Nginx / YAML / TOML / Ini / GraphQL …
 */
export const SENRO_CODE_BLOCK_LANGUAGES: CodeBlockLanguage[] = [
  { value: 'plaintext', label: 'Plain Text' },
  { value: 'abap', label: 'ABAP' },
  { value: 'agda', label: 'Agda' },
  { value: 'angular', label: 'Angular' },
  { value: 'arkts', label: 'ArkTS' },
  { value: 'asm', label: 'Asm' },
  { value: 'bash', label: 'Bash' },
  { value: 'basic', label: 'Basic' },
  { value: 'c', label: 'C' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'clojure', label: 'Clojure' },
  { value: 'css', label: 'CSS' },
  { value: 'dart', label: 'Dart' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'elixir', label: 'Elixir' },
  { value: 'erlang', label: 'Erlang' },
  { value: 'go', label: 'Go' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'groovy', label: 'Groovy' },
  { value: 'haskell', label: 'Haskell' },
  { value: 'html', label: 'HTML' },
  { value: 'ini', label: 'Ini' },
  { value: 'java', label: 'Java' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'json', label: 'JSON' },
  { value: 'jsx', label: 'JSX' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'less', label: 'Less' },
  { value: 'lua', label: 'Lua' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'nginx', label: 'Nginx' },
  { value: 'nodejs', label: 'Node.js' },
  { value: 'objectivec', label: 'Objective-C' },
  { value: 'perl', label: 'Perl' },
  { value: 'php', label: 'PHP' },
  { value: 'powershell', label: 'PowerShell' },
  { value: 'protobuf', label: 'Protobuf' },
  { value: 'python', label: 'Python' },
  { value: 'r', label: 'R' },
  { value: 'react', label: 'React' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'rust', label: 'Rust' },
  { value: 'sass', label: 'Sass' },
  { value: 'scala', label: 'Scala' },
  { value: 'scss', label: 'SCSS' },
  { value: 'shell', label: 'Shell' },
  { value: 'solidity', label: 'Solidity' },
  { value: 'sql', label: 'SQL' },
  { value: 'svelte', label: 'Svelte' },
  { value: 'swift', label: 'Swift' },
  { value: 'toml', label: 'TOML' },
  { value: 'tsx', label: 'TSX' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'vue', label: 'Vue' },
  { value: 'wasm', label: 'WebAssembly' },
  { value: 'xml', label: 'XML' },
  { value: 'yaml', label: 'YAML' },
]

/** 内置风格表 */
export const SENRO_CODE_BLOCK_THEMES: Array<{ value: CodeBlockTheme; label: string }> = [
  { value: 'puffseed-light-pro', label: 'puffseed Light Pro' },
  { value: 'puffseed-light', label: 'puffseed Light' },
  { value: 'bracket-lights-pro', label: 'Bracket Lights Pro' },
  { value: 'one-dark-pro', label: 'One Dark Pro' },
  { value: 'night-owl', label: 'Night Owl' },
  { value: 'darcula', label: 'Darcula' },
]
