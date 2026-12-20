/**
 * CodeBlock 轻量语法高亮（Datas/CodeBlock/highlight.ts）
 * - 按语言族做正则分词，覆盖 SENRO_CODE_BLOCK_LANGUAGES 中主栈与常见相关语言
 * - 无第三方依赖；plaintext / 未知语言仅转义，不着色
 */

export type CodeBlockTokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'builtin'
  | 'type'
  | 'function'
  | 'property'
  | 'operator'
  | 'punctuation'
  | 'tag'
  | 'attr'
  | 'selector'

type GrammarFamily =
  | 'plain'
  | 'javascript'
  | 'markup'
  | 'css'
  | 'json'
  | 'python'
  | 'go'
  | 'java'
  | 'csharp'
  | 'cpp'
  | 'shell'
  | 'sql'
  | 'yaml'
  | 'toml'
  | 'ini'
  | 'markdown'
  | 'graphql'
  | 'protobuf'
  | 'ruby'
  | 'php'
  | 'rust'
  | 'swift'
  | 'kotlin'
  | 'dart'
  | 'lua'
  | 'r'
  | 'perl'
  | 'haskell'
  | 'elixir'
  | 'erlang'
  | 'scala'
  | 'clojure'
  | 'solidity'
  | 'nginx'
  | 'dockerfile'
  | 'powershell'
  | 'asm'
  | 'wasm'
  | 'generic'

/** 语言 value → 语法族（相关语言共用一套规则） */
const LANGUAGE_FAMILY: Record<string, GrammarFamily> = {
  plaintext: 'plain',
  javascript: 'javascript',
  typescript: 'javascript',
  jsx: 'javascript',
  tsx: 'javascript',
  nodejs: 'javascript',
  react: 'javascript',
  angular: 'javascript',
  arkts: 'javascript',
  vue: 'markup',
  svelte: 'markup',
  html: 'markup',
  xml: 'markup',
  css: 'css',
  scss: 'css',
  sass: 'css',
  less: 'css',
  json: 'json',
  python: 'python',
  go: 'go',
  java: 'java',
  csharp: 'csharp',
  cpp: 'cpp',
  c: 'cpp',
  objectivec: 'cpp',
  bash: 'shell',
  shell: 'shell',
  powershell: 'powershell',
  dockerfile: 'dockerfile',
  sql: 'sql',
  yaml: 'yaml',
  toml: 'toml',
  ini: 'ini',
  markdown: 'markdown',
  graphql: 'graphql',
  protobuf: 'protobuf',
  ruby: 'ruby',
  php: 'php',
  rust: 'rust',
  swift: 'swift',
  kotlin: 'kotlin',
  dart: 'dart',
  lua: 'lua',
  r: 'r',
  perl: 'perl',
  haskell: 'haskell',
  elixir: 'elixir',
  erlang: 'erlang',
  scala: 'scala',
  clojure: 'clojure',
  solidity: 'solidity',
  nginx: 'nginx',
  asm: 'asm',
  wasm: 'wasm',
  groovy: 'java',
  basic: 'generic',
  abap: 'generic',
  agda: 'generic',
}

/** 具备专用 / 相关族高亮的语言（供 UI 状态标识） */
export function languageSupportsHighlight(language: string): boolean {
  const family = LANGUAGE_FAMILY[String(language || '').trim().toLowerCase()]
  return Boolean(family && family !== 'plain')
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function span(kind: CodeBlockTokenKind, text: string): string {
  if (kind === 'plain' || !text) return escapeHtml(text)
  return `<span class="senro-cb-tok senro-cb-tok--${kind}">${escapeHtml(text)}</span>`
}

type Rule = { kind: CodeBlockTokenKind; pattern: RegExp }

function rulesFor(family: GrammarFamily): Rule[] {
  const lineComment = (marker: string): Rule => ({
    kind: 'comment',
    pattern: new RegExp(`${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\n]*`, 'g'),
  })
  const blockComment: Rule = { kind: 'comment', pattern: /\/\*[\s\S]*?\*\//g }
  const hashComment = lineComment('#')
  const slashComment = lineComment('//')
  const dqString: Rule = { kind: 'string', pattern: /"(?:\\.|[^"\\])*"/g }
  const sqString: Rule = { kind: 'string', pattern: /'(?:\\.|[^'\\])*'/g }
  const btString: Rule = { kind: 'string', pattern: /`(?:\\.|[^`\\])*`/g }
  const number: Rule = {
    kind: 'number',
    pattern: /\b0x[\da-fA-F]+\b|\b0b[01]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g,
  }

  switch (family) {
    case 'plain':
      return []
    case 'javascript':
      return [
        blockComment,
        slashComment,
        btString,
        dqString,
        sqString,
        number,
        { kind: 'keyword', pattern: /\b(?:import|export|from|as|default|type|interface|enum|class|extends|implements|function|return|const|let|var|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|new|typeof|instanceof|await|async|yield|of|in|this|super|static|public|private|protected|readonly|abstract|declare|namespace|module|satisfies|keyof|infer)\b/g },
        { kind: 'builtin', pattern: /\b(?:true|false|null|undefined|NaN|Infinity)\b/g },
        { kind: 'type', pattern: /\b(?:string|number|boolean|object|symbol|bigint|any|unknown|never|void)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_$][\w$]*(?=\s*\()/g },
        { kind: 'operator', pattern: /=>|===|!==|==|!=|<=|>=|\?\?|\?\.|\+\+|--|[+\-*/%&|^~<>]=?/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'markup':
      return [
        { kind: 'comment', pattern: /<!--[\s\S]*?-->/g },
        { kind: 'comment', pattern: /\{\/\*[\s\S]*?\*\//g },
        blockComment,
        slashComment,
        { kind: 'tag', pattern: /<\/?[A-Za-z][\w:-]*/g },
        { kind: 'attr', pattern: /\s[A-Za-z_:][\w:.-]*(?=\s*=)/g },
        dqString,
        sqString,
        btString,
        number,
        { kind: 'punctuation', pattern: /[=/?>{}]/g },
      ]
    case 'css':
      return [
        blockComment,
        { kind: 'string', pattern: /url\((?:[^)]|\\.)*\)/g },
        dqString,
        sqString,
        { kind: 'selector', pattern: /#[\w-]+|\.[\w-]+|:[A-Za-z-]+(?:\([^)]*\))?|@[\w-]+|\b(?:root|before|after|hover|focus|active|disabled)\b/g },
        { kind: 'property', pattern: /(?<=^|[{;\s])[A-Za-z-]+(?=\s*:)/gm },
        number,
        { kind: 'builtin', pattern: /\b(?:var|calc|clamp|min|max|rgb|rgba|hsl|hsla|linear-gradient|url)\b/g },
        { kind: 'punctuation', pattern: /[{}();:,]/g },
      ]
    case 'json':
      return [
        dqString,
        number,
        { kind: 'builtin', pattern: /\b(?:true|false|null)\b/g },
        { kind: 'punctuation', pattern: /[{}[\]:,]/g },
      ]
    case 'python':
      return [
        { kind: 'comment', pattern: /#.*/g },
        { kind: 'string', pattern: /(?:[fFrRbBuU]{0,2}"""[\s\S]*?"""|[fFrRbBuU]{0,2}'''[\s\S]*?'''|[fFrRbBuU]{0,2}"(?:\\.|[^"\\])*"|[fFrRbBuU]{0,2}'(?:\\.|[^'\\])*')/g },
        number,
        { kind: 'keyword', pattern: /\b(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|match|case)\b/g },
        { kind: 'builtin', pattern: /\b(?:print|len|range|list|dict|set|tuple|str|int|float|bool|type|isinstance|super|open|enumerate|zip|map|filter)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'operator', pattern: /==|!=|<=|>=|:=|->|[+\-*/%@&|^~<>]=?/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'go':
      return [blockComment, slashComment, btString, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var)\b/g },
        { kind: 'type', pattern: /\b(?:string|bool|byte|rune|error|int|int8|int16|int32|int64|uint|uint8|uint16|uint32|uint64|uintptr|float32|float64|complex64|complex128)\b/g },
        { kind: 'builtin', pattern: /\b(?:true|false|nil|iota|make|new|len|cap|append|copy|delete|panic|recover)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'java':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|var|record|sealed|permits)\b/g },
        { kind: 'builtin', pattern: /\b(?:true|false|null)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'csharp':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:abstract|as|base|bool|break|byte|case|catch|char|checked|class|const|continue|decimal|default|delegate|do|double|else|enum|event|explicit|extern|false|finally|fixed|float|for|foreach|goto|if|implicit|in|int|interface|internal|is|lock|long|namespace|new|null|object|operator|out|override|params|private|protected|public|readonly|ref|return|sbyte|sealed|short|sizeof|stackalloc|static|string|struct|switch|this|throw|true|try|typeof|uint|ulong|unchecked|unsafe|ushort|using|virtual|void|volatile|while|async|await|record|required|var)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'cpp':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:alignas|alignof|and|asm|auto|bitand|bitor|bool|break|case|catch|char|class|compl|concept|const|consteval|constexpr|continue|co_await|co_return|co_yield|decltype|default|delete|do|double|dynamic_cast|else|enum|explicit|export|extern|false|final|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|not|nullptr|operator|or|private|protected|public|register|reinterpret_cast|requires|return|short|signed|sizeof|static|static_assert|static_cast|struct|switch|template|this|thread_local|throw|true|try|typedef|typeid|typename|union|unsigned|using|virtual|void|volatile|wchar_t|while|xor)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'shell':
      return [hashComment, dqString, sqString,
        { kind: 'string', pattern: /`[^`]*`/g },
        { kind: 'keyword', pattern: /\b(?:if|then|else|elif|fi|for|while|until|do|done|case|esac|function|select|in|time|coproc|true|false)\b/g },
        { kind: 'builtin', pattern: /\$\{?[#@*?]?\w+\}?|\$\d+/g },
        number,
        { kind: 'punctuation', pattern: /[{}[\]();|&<>]/g },
      ]
    case 'powershell':
      return [
        { kind: 'comment', pattern: /#.*/g },
        { kind: 'comment', pattern: /<#[\s\S]*?#>/g },
        dqString,
        sqString,
        { kind: 'keyword', pattern: /\b(?:begin|break|catch|class|continue|data|define|do|dynamicparam|else|elseif|end|exit|filter|finally|for|foreach|from|function|if|in|param|process|return|switch|throw|trap|try|until|using|var|while|workflow)\b/gi },
        { kind: 'builtin', pattern: /\$\w[\w-]*/g },
        number,
        { kind: 'function', pattern: /\b(?:Get|Set|New|Remove|Add|Write|Read|Import|Export|Invoke|Test|Start|Stop)-[A-Za-z]+/g },
        { kind: 'punctuation', pattern: /[{}[\]();|&]/g },
      ]
    case 'dockerfile':
      return [
        hashComment,
        dqString,
        sqString,
        { kind: 'keyword', pattern: /^\s*(?:FROM|RUN|CMD|LABEL|MAINTAINER|EXPOSE|ENV|ADD|COPY|ENTRYPOINT|VOLUME|USER|WORKDIR|ARG|ONBUILD|STOPSIGNAL|HEALTHCHECK|SHELL)\b/gim },
        { kind: 'builtin', pattern: /\b(?:AS|as)\b/g },
        number,
      ]
    case 'sql':
      return [
        { kind: 'comment', pattern: /--[^\n]*/g },
        blockComment,
        dqString,
        sqString,
        number,
        { kind: 'keyword', pattern: /\b(?:select|from|where|join|left|right|inner|outer|full|cross|on|as|and|or|not|null|is|in|like|between|exists|case|when|then|else|end|group|by|order|having|limit|offset|insert|into|values|update|set|delete|create|table|alter|drop|index|view|primary|key|foreign|references|unique|check|default|distinct|union|all|truncate|with|recursive)\b/gi },
        { kind: 'punctuation', pattern: /[(),.;*]/g },
      ]
    case 'yaml':
      return [
        hashComment,
        dqString,
        sqString,
        { kind: 'property', pattern: /^[\t ]*[\w.-]+(?=\s*:)/gm },
        { kind: 'builtin', pattern: /\b(?:true|false|null|yes|no|on|off)\b/gi },
        number,
        { kind: 'punctuation', pattern: /[:{}\-[\]|,>&*!]/g },
      ]
    case 'toml':
      return [
        hashComment,
        dqString,
        sqString,
        { kind: 'type', pattern: /^\s*\[[^\]]+\]/gm },
        { kind: 'property', pattern: /^[\t ]*[\w.-]+(?=\s*=)/gm },
        { kind: 'builtin', pattern: /\b(?:true|false)\b/g },
        number,
        { kind: 'punctuation', pattern: /[=[\],]/g },
      ]
    case 'ini':
      return [
        { kind: 'comment', pattern: /[;#].*/g },
        { kind: 'type', pattern: /^\s*\[[^\]]+\]/gm },
        { kind: 'property', pattern: /^[\t ]*[\w.-]+(?=\s*=)/gm },
        dqString,
        sqString,
        number,
        { kind: 'punctuation', pattern: /[=]/g },
      ]
    case 'markdown':
      return [
        { kind: 'comment', pattern: /<!--[\s\S]*?-->/g },
        { kind: 'string', pattern: /```[\s\S]*?```|`[^`\n]+`/g },
        { kind: 'keyword', pattern: /^#{1,6}\s+.+$/gm },
        { kind: 'property', pattern: /^\s*[-*+]\s+|^\s*\d+\.\s+/gm },
        { kind: 'attr', pattern: /\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_/g },
        { kind: 'tag', pattern: /\[[^\]]+\]\([^)]+\)/g },
      ]
    case 'graphql':
      return [hashComment, blockComment, dqString, number,
        { kind: 'keyword', pattern: /\b(?:query|mutation|subscription|fragment|on|type|interface|union|enum|input|extend|schema|scalar|implements|true|false|null)\b/g },
        { kind: 'type', pattern: /\b[A-Z][A-Za-z0-9_]*\b/g },
        { kind: 'punctuation', pattern: /[{}()[\]:!|&@,.=]/g },
      ]
    case 'protobuf':
      return [slashComment, blockComment, dqString, number,
        { kind: 'keyword', pattern: /\b(?:syntax|package|import|option|message|enum|service|rpc|returns|repeated|optional|required|map|oneof|reserved|to|stream)\b/g },
        { kind: 'type', pattern: /\b(?:double|float|int32|int64|uint32|uint64|sint32|sint64|fixed32|fixed64|sfixed32|sfixed64|bool|string|bytes)\b/g },
        { kind: 'punctuation', pattern: /[{}();,=<>]/g },
      ]
    case 'ruby':
      return [hashComment, dqString, sqString,
        { kind: 'string', pattern: /%[qQwW]?\{(?:[^}\\]|\\.)*\}|%[qQwW]?\((?:[^)\\]|\\.)*\)/g },
        number,
        { kind: 'keyword', pattern: /\b(?:BEGIN|END|alias|and|begin|break|case|class|def|defined|do|else|elsif|end|ensure|false|for|if|in|module|next|nil|not|or|redo|rescue|retry|return|self|super|then|true|undef|unless|until|when|while|yield)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*[!?]?(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'php':
      return [blockComment, slashComment, hashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:abstract|and|array|as|break|callable|case|catch|class|clone|const|continue|declare|default|do|echo|else|elseif|empty|enddeclare|endfor|endforeach|endif|endswitch|endwhile|extends|final|finally|for|foreach|function|global|goto|if|implements|include|include_once|instanceof|insteadof|interface|isset|list|match|namespace|new|or|print|private|protected|public|readonly|require|require_once|return|static|switch|throw|trait|try|unset|use|var|while|xor|yield|from)\b/g },
        { kind: 'builtin', pattern: /\$\w+|\/\*|\b(?:true|false|null)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'rust':
      return [blockComment, slashComment, dqString,
        { kind: 'string', pattern: /r#*"(?:[^"]|"#)*"#*|b?"(?:\\.|[^"\\])*"/g },
        number,
        { kind: 'keyword', pattern: /\b(?:as|async|await|break|const|continue|crate|dyn|else|enum|extern|false|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|true|type|unsafe|use|where|while)\b/g },
        { kind: 'type', pattern: /\b(?:i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64|bool|char|str|String|Vec|Option|Result)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'swift':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:associatedtype|class|deinit|enum|extension|func|import|init|inout|internal|let|operator|private|protocol|public|static|struct|subscript|typealias|var|break|case|continue|default|defer|do|else|fallthrough|for|guard|if|in|repeat|return|switch|where|while|as|Any|catch|false|is|nil|rethrows|super|self|Self|throw|throws|true|try|async|await|actor)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'kotlin':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:as|break|class|continue|do|else|false|for|fun|if|in|interface|is|null|object|package|return|super|this|throw|true|try|typealias|typeof|val|var|when|while|by|catch|constructor|delegate|dynamic|field|file|finally|get|import|init|param|property|receiver|set|setparam|where|actual|abstract|annotation|companion|const|crossinline|data|enum|expect|external|final|infix|inline|inner|internal|lateinit|noinline|open|operator|out|override|private|protected|public|reified|sealed|suspend|tailrec|vararg)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'dart':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:abstract|as|assert|async|await|break|case|catch|class|const|continue|covariant|default|deferred|do|dynamic|else|enum|export|extends|extension|external|factory|false|final|finally|for|Function|get|hide|if|implements|import|in|interface|is|late|library|mixin|new|null|on|operator|part|required|rethrow|return|set|show|static|super|switch|sync|this|throw|true|try|typedef|var|void|while|with|yield)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'lua':
      return [
        { kind: 'comment', pattern: /--\[\[[\s\S]*?\]\]|--[^\n]*/g },
        dqString,
        sqString,
        number,
        { kind: 'keyword', pattern: /\b(?:and|break|do|else|elseif|end|false|for|function|goto|if|in|local|nil|not|or|repeat|return|then|true|until|while)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'r':
      return [hashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:if|else|repeat|while|function|for|in|next|break|TRUE|FALSE|NULL|Inf|NaN|NA|NA_integer_|NA_real_|NA_complex_|NA_character_)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z.][\w.]*(?=\s*\()/g },
        { kind: 'operator', pattern: /<-|<<-|->>|->|%=%|==|!=|<=|>=|[+\-*/^~<>&|!]=?/g },
        { kind: 'punctuation', pattern: /[{}[\]();,]/g },
      ]
    case 'perl':
      return [hashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:if|elsif|else|unless|while|until|for|foreach|continue|next|last|redo|goto|die|do|require|use|package|sub|my|our|local|state|return)\b/g },
        { kind: 'builtin', pattern: /[$@%]\w+/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'haskell':
      return [
        { kind: 'comment', pattern: /--[^\n]*|\{-[\s\S]*?-\}/g },
        dqString,
        sqString,
        number,
        { kind: 'keyword', pattern: /\b(?:case|class|data|default|deriving|do|else|foreign|if|import|in|infix|infixl|infixr|instance|let|module|newtype|of|then|type|where|mdo|proc|rec)\b/g },
        { kind: 'type', pattern: /\b[A-Z][\w']*\b/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'elixir':
      return [hashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:true|false|nil|when|and|or|not|in|after|else|catch|rescue|def|defp|defmodule|defstruct|defprotocol|defimpl|defmacro|defmacrop|alias|import|require|use|case|cond|for|if|unless|receive|try|with|fn|end|do)\b/g },
        { kind: 'property', pattern: /:\w+/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w?!]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'erlang':
      return [
        { kind: 'comment', pattern: /%.*/g },
        dqString,
        sqString,
        number,
        { kind: 'keyword', pattern: /\b(?:after|and|andalso|band|begin|bnot|bor|bsl|bsr|bxor|case|catch|cond|div|end|fun|if|let|not|of|or|orelse|query|receive|rem|try|when|xor)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'scala':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:abstract|case|catch|class|def|do|else|extends|false|final|finally|for|forSome|if|implicit|import|lazy|match|new|null|object|override|package|private|protected|return|sealed|super|this|throw|trait|true|try|type|val|var|while|with|yield|given|using|enum|then|export)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'clojure':
      return [
        { kind: 'comment', pattern: /;.*/g },
        dqString,
        number,
        { kind: 'keyword', pattern: /\b(?:def|defn|defn-|defmacro|defonce|let|letfn|if|if-not|if-let|when|when-not|when-let|cond|condp|case|do|loop|recur|try|catch|finally|throw|quote|var|fn)\b/g },
        { kind: 'punctuation', pattern: /[()[\]{}]/g },
      ]
    case 'solidity':
      return [blockComment, slashComment, dqString, sqString, number,
        { kind: 'keyword', pattern: /\b(?:pragma|solidity|contract|library|interface|abstract|is|as|using|for|function|modifier|event|struct|enum|mapping|public|private|internal|external|view|pure|payable|returns|memory|storage|calldata|if|else|while|do|break|continue|return|throw|emit|new|delete|true|false|anonymous|indexed|constant|immutable|override|virtual)\b/g },
        { kind: 'type', pattern: /\b(?:address|bool|string|bytes\d*|u?int\d*|fixed|ufixed)\b/g },
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
    case 'nginx':
      return [
        hashComment,
        dqString,
        sqString,
        { kind: 'keyword', pattern: /\b(?:server|location|upstream|http|events|upstream|listen|server_name|proxy_pass|return|rewrite|if|set|include|root|index|try_files|ssl_certificate)\b/g },
        number,
        { kind: 'punctuation', pattern: /[{}();]/g },
      ]
    case 'asm':
      return [
        { kind: 'comment', pattern: /;.*|#.*/g },
        dqString,
        { kind: 'keyword', pattern: /\b(?:mov|add|sub|mul|div|jmp|je|jne|jz|jnz|call|ret|push|pop|cmp|lea|xor|and|or|nop|syscall|int)\b/gi },
        { kind: 'builtin', pattern: /\b(?:rax|rbx|rcx|rdx|rsi|rdi|rsp|rbp|eax|ebx|ecx|edx|esp|ebp|r\d+)\b/gi },
        number,
      ]
    case 'wasm':
      return [
        { kind: 'comment', pattern: /\(;[\s\S]*?;\)|;;[^\n]*/g },
        dqString,
        { kind: 'keyword', pattern: /\b(?:module|type|import|export|func|param|result|local|global|table|memory|start|elem|data|mut|i32|i64|f32|f64|block|loop|if|else|end|call|return|const|get|set|load|store)\b/g },
        number,
        { kind: 'punctuation', pattern: /[()]/g },
      ]
    case 'generic':
    default:
      return [
        blockComment,
        slashComment,
        hashComment,
        dqString,
        sqString,
        btString,
        number,
        { kind: 'function', pattern: /\b[A-Za-z_][\w]*(?=\s*\()/g },
        { kind: 'punctuation', pattern: /[{}[\]();,.:]/g },
      ]
  }
}

/** 按规则表对全文做非重叠分词着色 */
function tokenize(code: string, rules: Rule[]): string {
  if (!code) return ''
  if (rules.length === 0) return escapeHtml(code)

  type Hit = { start: number; end: number; kind: CodeBlockTokenKind; text: string }
  const hits: Hit[] = []

  for (const rule of rules) {
    const flags = rule.pattern.flags.includes('g') ? rule.pattern.flags : `${rule.pattern.flags}g`
    const re = new RegExp(rule.pattern.source, flags)
    let match: RegExpExecArray | null
    while ((match = re.exec(code)) !== null) {
      if (match[0].length === 0) {
        re.lastIndex += 1
        continue
      }
      hits.push({
        start: match.index,
        end: match.index + match[0].length,
        kind: rule.kind,
        text: match[0],
      })
    }
  }

  hits.sort((a, b) => a.start - b.start || b.end - a.end)

  const picked: Hit[] = []
  let cursor = 0
  for (const hit of hits) {
    if (hit.start < cursor) continue
    picked.push(hit)
    cursor = hit.end
  }

  let out = ''
  let index = 0
  for (const hit of picked) {
    if (hit.start > index) out += escapeHtml(code.slice(index, hit.start))
    out += span(hit.kind, hit.text)
    index = hit.end
  }
  if (index < code.length) out += escapeHtml(code.slice(index))
  return out
}

/**
 * 将代码高亮为 HTML（仅 span，无外层 pre）
 * @returns 空串表示无需叠加层（plaintext）
 */
export function highlightCodeToHtml(code: string, language: string): string {
  const key = String(language || '').trim().toLowerCase()
  const family = LANGUAGE_FAMILY[key] || (key ? 'generic' : 'plain')
  if (family === 'plain') return ''
  return tokenize(code || '', rulesFor(family))
}
