<!--
  业务说明：coding-ui · 全局【代码块】组件（CodeBlock）
  - 语雀风格：标题栏（折叠 / 名称 / 语言 / 风格 / 复制 / 更多）+ 行号 gutter + 等宽编辑区
  - 模式：edit 全功能；preview 标题只读回显、不可切换语言、不显示「更多」
  - 拆分：types / highlight / constants / composables / Header · Body · Panels + 本入口
  - 默认仅显示折叠三角；悬停 / 聚焦 / 菜单打开时展开标题栏控件
  - 悬停时标题栏底边中点出现「隐藏标题栏」；隐藏后顶边中点可再展开，专显代码区
  - 语言 / 风格 / 更多：悬停触发 Teleport + fixed 浮层（关闭延时防闪断）
  - 语法高亮：按所选语言叠加着色层；更多菜单可开关；主题同步 Token 色
  - 编辑区：contenteditable（plaintext-only），禁止原生 textarea，无右下角拖拽柄
  - 行折叠：gutter 折叠图标按缩进嵌套折叠；编辑聚焦 / 输入前自动展开
  - 缩进标线：代码区按缩进层级显示竖向位置标线
  - 受控：v-model 正文；可选 v-model:title / language / theme

  ========== 使用示例 ==========
  <seed-code-block
    v-model="code"
    language="JSON"
    :min-rows="3"
    :max-rows="20"
    placeholder="请输入代码"
  />
  <seed-code-block :model-value="source" mode="preview" language="css" title="Animation.css" readonly :max-rows="0" />
-->
<script lang="ts">
export type {
  CodeBlockLanguage,
  CodeBlockMode,
  CodeBlockTheme,
  CodeBlockIndentMode,
} from './types'
export { SENRO_CODE_BLOCK_LANGUAGES, SENRO_CODE_BLOCK_THEMES } from './types'
</script>

<script setup lang="ts">
import { computed, ref, toRef, watch, type CSSProperties } from 'vue'
import CodeBlockBody from './CodeBlockBody.vue'
import CodeBlockHeader from './CodeBlockHeader.vue'
import CodeBlockPanels from './CodeBlockPanels.vue'
import { FONT_SIZE_OPTIONS, INDENT_WIDTH_OPTIONS } from './constants'
import {
  buildViewCode,
  computeFoldRanges,
  foldRangeMap,
  getIndentLevelsForGuides,
  getVisibleLineIndexes,
} from './fold'
import { highlightCodeToHtml, languageSupportsHighlight } from './highlight'
import {
  SENRO_CODE_BLOCK_LANGUAGES,
  SENRO_CODE_BLOCK_THEMES,
  type CodeBlockIndentMode,
  type CodeBlockMode,
  type CodeBlockTheme,
} from './types'
import { useCodeBlockEditor } from './useCodeBlockEditor'
import { useCodeBlockMenus } from './useCodeBlockMenus'

defineOptions({ name: 'SeedCodeBlock' })

const props = withDefaults(
  defineProps<{
    /** 代码正文 */
    modelValue?: string
    /** 代码块名称 */
    title?: string
    /** 语言（value，大小写不敏感匹配） */
    language?: string
    /** 风格主题 */
    theme?: CodeBlockTheme
    /**
     * 交互模式
     * - edit：全功能（语言 / 风格 / 复制 / 更多）
     * - preview：标题只读回显；不支持语言切换、不显示「更多」；保留风格与复制
     */
    mode?: CodeBlockMode
    /** 占位文案 */
    placeholder?: string
    /** 名称输入占位 */
    titlePlaceholder?: string
    /**
     * 最小行数（仅空内容时的保底高度）
     * - 有内容时高度按实际行数自适应，不再被本值强行撑高
     */
    minRows?: number
    /**
     * 最大行数（未设 maxHeightPx 时生效；超出后内部滚动）
     * - 传 `0`：不封顶，高度随内容撑满（适合整文件只读预览）
     */
    maxRows?: number
    /**
     * 编辑区最大高度（px）
     * - 传入后优先于 maxRows：内容增高至该值后出现浏览器纵向滚动条
     * - 例如导入弹窗传 360；与 maxRows=0 同时：仍以本值为封顶
     */
    maxHeightPx?: number
    /** 只读 */
    readonly?: boolean
    /** 禁用 */
    disabled?: boolean
    /**
     * 浮层 z-index
     * - 默认 3200：高于本仓后台弹窗遮罩（colors-dialog-mask ≈ 3100），避免列表被盖住
     * - 独立页可按需下调
     */
    zIndex?: number
  }>(),
  {
    modelValue: '',
    title: '',
    language: 'plaintext',
    theme: 'bracket-lights-pro',
    mode: 'edit',
    placeholder: '',
    titlePlaceholder: '请输入代码块名称',
    minRows: 3,
    maxRows: 20,
    maxHeightPx: 0,
    readonly: false,
    disabled: false,
    zIndex: 3200,
  },
)

/** 预览模式：精简标题栏交互 */
const isPreviewMode = computed(() => props.mode === 'preview')
/** 编辑模式：全功能 */
const isEditMode = computed(() => !isPreviewMode.value)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:title': [value: string]
  'update:language': [value: string]
  'update:theme': [value: CodeBlockTheme]
  change: [value: string]
  copy: [success: boolean]
}>()

const code = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    emit('update:modelValue', value)
    emit('change', value)
  },
})

/** 归一化语言 value（兼容 JSON / json） */
function normalizeLanguage(raw: string): string {
  const key = String(raw || '').trim().toLowerCase()
  if (!key) return 'plaintext'
  const hit = SENRO_CODE_BLOCK_LANGUAGES.find(
    (item) => item.value === key || item.label.toLowerCase() === key,
  )
  return hit?.value || key
}

/** 本地态：无 v-model 绑定时菜单切换仍即时生效，有绑定时与 props 同步 */
const blockTitle = ref(props.title)
const activeLanguage = ref(normalizeLanguage(props.language))
const activeTheme = ref<CodeBlockTheme>(props.theme)

watch(
  () => props.title,
  (value) => {
    if (value !== blockTitle.value) blockTitle.value = value
  },
)
watch(
  () => props.language,
  (value) => {
    const next = normalizeLanguage(value)
    if (next !== activeLanguage.value) activeLanguage.value = next
  },
)
watch(
  () => props.theme,
  (value) => {
    if (value !== activeTheme.value) activeTheme.value = value
  },
)

const activeLanguageLabel = computed(() => {
  const hit = SENRO_CODE_BLOCK_LANGUAGES.find((item) => item.value === activeLanguage.value)
  return hit?.label || activeLanguage.value || 'Plain Text'
})

const activeThemeLabel = computed(() => {
  const hit = SENRO_CODE_BLOCK_THEMES.find((item) => item.value === activeTheme.value)
  return hit?.label || 'Bracket Lights Pro'
})

/** 语言快捷搜索关键字 */
const languageQuery = ref('')
const languageSearchRef = ref<HTMLInputElement | null>(null)

/** 按 value / label 模糊过滤语言列表 */
const filteredLanguages = computed(() => {
  const q = languageQuery.value.trim().toLowerCase()
  if (!q) return SENRO_CODE_BLOCK_LANGUAGES
  return SENRO_CODE_BLOCK_LANGUAGES.filter(
    (item) => item.label.toLowerCase().includes(q) || item.value.toLowerCase().includes(q),
  )
})

/* ===== 本块编辑偏好 ===== */
const collapsed = ref(false)
/** puffseed：隐藏整条标题栏，专显代码区（与「折叠代码」互斥语义：隐藏标题时强制展开正文） */
const headerHidden = ref(false)
const showLineNumbers = ref(true)
/** puffseed：默认开启自动换行，长纯文本不再横向撑出滚动条 */
const wordWrap = ref(true)
/** 语法高亮开关（与语言联动；plaintext 无高亮态） */
const syntaxHighlight = ref(true)
const fontSize = ref<(typeof FONT_SIZE_OPTIONS)[number]>(13)
const indentMode = ref<CodeBlockIndentMode>('space')
const indentWidth = ref<(typeof INDENT_WIDTH_OPTIONS)[number]>(2)
/** 已折叠的锚点行（0-based）；编辑聚焦 / 输入前会清空 */
const foldedStarts = ref<Set<number>>(new Set())

const sourceLines = computed(() => {
  const text = code.value || ''
  return text ? text.split('\n') : ['']
})

const foldRanges = computed(() => computeFoldRanges(code.value || '', indentWidth.value))
const foldEndsByStart = computed(() => foldRangeMap(foldRanges.value))

const visibleLineIndexes = computed(() =>
  getVisibleLineIndexes(sourceLines.value.length, foldRanges.value, foldedStarts.value),
)

/** 折叠后的展示正文（编辑区 / 高亮层共用） */
const viewCode = computed(() =>
  buildViewCode(code.value || '', foldRanges.value, foldedStarts.value),
)

const guideLevels = computed(() =>
  getIndentLevelsForGuides(sourceLines.value, indentWidth.value),
)

const gutterRows = computed(() => {
  const ends = foldEndsByStart.value
  const folded = foldedStarts.value
  const levels = guideLevels.value
  return visibleLineIndexes.value.map((index) => ({
    index,
    lineNo: index + 1,
    foldable: ends.has(index),
    folded: folded.has(index),
    indentLevel: levels[index] ?? 0,
  }))
})

/** 有行号或存在可折叠区间时显示 gutter（折叠图标不依赖行号开关） */
const showGutter = computed(
  () => showLineNumbers.value || foldRanges.value.length > 0,
)

watch(
  foldRanges,
  (ranges) => {
    if (!foldedStarts.value.size) return
    const valid = new Set(ranges.map((range) => range.start))
    const next = new Set([...foldedStarts.value].filter((start) => valid.has(start)))
    if (next.size !== foldedStarts.value.size) foldedStarts.value = next
  },
  { flush: 'sync' },
)

/** 当前语言是否具备高亮语法态 */
const languageHighlightReady = computed(() => languageSupportsHighlight(activeLanguage.value))

/** 是否实际启用叠加高亮层 */
const highlightActive = computed(
  () => syntaxHighlight.value && languageHighlightReady.value && Boolean(viewCode.value),
)

/** 高亮 HTML（叠加层）；空串表示不渲染层 */
const highlightedHtml = computed(() => {
  if (!syntaxHighlight.value || !languageHighlightReady.value) return ''
  return highlightCodeToHtml(viewCode.value || '', activeLanguage.value)
})

const lineCount = computed(() => Math.max(1, visibleLineIndexes.value.length))

/** 行高 / 内边距 / 高度封顶（body 与 editor 共用口径） */
const layoutMetrics = computed(() => {
  const line = Math.round(fontSize.value * 1.55)
  // puffseed：上下 padding 各 --size-10（10px），计入可视高度
  const padY = 20
  const minRows = Math.max(1, props.minRows)
  const empty = !(code.value || '')
  // minRows 只保底空内容；有内容时按可见行数长高（折叠后变矮）
  const rowsForHeight = empty ? minRows : Math.max(1, lineCount.value)
  const minHeightPx = (empty ? minRows : 1) * line + padY
  const contentHeightPx = rowsForHeight * line + padY
  // puffseed：maxHeightPx > 0 像素封顶；否则 maxRows>0 按行封顶；maxRows=0 随内容撑满不封顶
  const uncapped = props.maxHeightPx <= 0 && props.maxRows <= 0
  const capPx = uncapped
    ? contentHeightPx
    : props.maxHeightPx > 0
      ? props.maxHeightPx
      : Math.max(minRows, props.maxRows) * line + padY
  const heightPx = uncapped ? contentHeightPx : Math.min(contentHeightPx, capPx)
  const capped = !uncapped && contentHeightPx > capPx
  return { line, padY, minHeightPx, contentHeightPx, capPx, heightPx, capped, uncapped }
})

/**
 * puffseed：高度封顶落在 body —— gutter 与编辑区同高，避免行号把整块撑开后右侧留白、看不到滚动条
 * uncapped 时不写 maxHeight，高度完全跟内容走
 * 自动换行时按内容撑高（逻辑行估算会矮于视觉折行，固定 height 会裁掉底行）
 */
const bodyStyle = computed<CSSProperties>(() => {
  const { line, minHeightPx, heightPx, capPx, uncapped, capped } = layoutMetrics.value
  const wrapGrow = wordWrap.value && !capped
  return {
    fontSize: `${fontSize.value}px`,
    lineHeight: `${line}px`,
    height: wrapGrow ? 'auto' : `${heightPx}px`,
    minHeight: `${minHeightPx}px`,
    ['--senro-cb-line' as string]: `${line}px`,
    ...(uncapped || wrapGrow ? {} : { maxHeight: `${capPx}px` }),
    ...(wordWrap.value && capped ? { maxHeight: `${capPx}px` } : {}),
  }
})

const editorStyle = computed<CSSProperties>(() => {
  const { capped } = layoutMetrics.value
  const wrapGrow = wordWrap.value && !capped
  return {
    fontSize: `${fontSize.value}px`,
    lineHeight: `${layoutMetrics.value.line}px`,
    tabSize: indentWidth.value,
    whiteSpace: wordWrap.value ? 'pre-wrap' : 'pre',
    overflowWrap: wordWrap.value ? 'anywhere' : 'normal',
    wordBreak: wordWrap.value ? 'break-word' : 'normal',
    // 换行且未封顶：随内容增高；否则填满 body，纵向滚动交给 editor
    height: wrapGrow ? 'auto' : '100%',
    maxHeight: wrapGrow ? 'none' : '100%',
    overflowX: wordWrap.value ? 'hidden' : 'auto',
    overflowY: capped ? 'auto' : wrapGrow ? 'visible' : 'hidden',
  }
})

/** 高亮层与编辑区同字号 / 换行，但自身不滚动（跟随 editor scrollTop） */
const highlightStyle = computed<CSSProperties>(() => {
  const wrapGrow = wordWrap.value && !layoutMetrics.value.capped
  return {
    fontSize: `${fontSize.value}px`,
    lineHeight: `${layoutMetrics.value.line}px`,
    tabSize: indentWidth.value,
    whiteSpace: wordWrap.value ? 'pre-wrap' : 'pre',
    overflowWrap: wordWrap.value ? 'anywhere' : 'normal',
    wordBreak: wordWrap.value ? 'break-word' : 'normal',
    height: wrapGrow ? 'auto' : '100%',
    maxHeight: wrapGrow ? 'none' : '100%',
    overflow: 'hidden',
  }
})

/** 缩进标线层：与编辑区同度量，自身不滚（scrollTop 同步） */
const guidesStyle = computed<CSSProperties>(() => ({
  fontSize: `${fontSize.value}px`,
  lineHeight: `${layoutMetrics.value.line}px`,
  tabSize: indentWidth.value,
  ['--senro-cb-line' as string]: `${layoutMetrics.value.line}px`,
}))

const {
  rootFocused,
  openMenu,
  menuPanelRef,
  submenuPanelRef,
  menuStyle,
  submenuStyle,
  toolbarVisible,
  showPrimaryPanel,
  showSubmenuPanel,
  primaryMenuKind,
  handleRootEnter,
  handleRootLeave,
  openPrimaryMenu,
  handlePrimaryClick,
  scheduleClosePrimary,
  cancelClosePrimary,
  openSubmenu,
  scheduleCloseSubmenu,
  cancelCloseSubmenu,
  closeAllMenus,
} = useCodeBlockMenus({
  zIndex: toRef(props, 'zIndex'),
  isPreviewMode,
  languageQuery,
  languageSearchRef,
  blockTitle,
})

function clearLineFolds() {
  if (!foldedStarts.value.size) return false
  foldedStarts.value = new Set()
  return true
}

function toggleLineFold(lineIndex: number) {
  if (!foldEndsByStart.value.has(lineIndex)) return
  const next = new Set(foldedStarts.value)
  if (next.has(lineIndex)) next.delete(lineIndex)
  else next.add(lineIndex)
  foldedStarts.value = next
}

const {
  gutterRef,
  editorRef,
  highlightRef,
  guidesRef,
  handleScroll,
  handleEditorInput,
  handlePaste,
  handleKeydown,
  handleEditorFocus,
  handleAutoIndent,
} = useCodeBlockEditor({
  getCode: () => code.value || '',
  setCode: (value) => {
    code.value = value
  },
  displayValue: viewCode,
  readonly: toRef(props, 'readonly'),
  disabled: toRef(props, 'disabled'),
  indentMode,
  indentWidth,
  highlightActive,
  beforeUserEdit: clearLineFolds,
})

function handleTitleInput(event: Event) {
  const target = event.target as HTMLInputElement
  blockTitle.value = target.value
  emit('update:title', target.value)
}

/** 清空代码块名称（预览模式不可改） */
function clearTitle() {
  if (isPreviewMode.value || props.disabled || props.readonly) return
  blockTitle.value = ''
  emit('update:title', '')
}

function selectLanguage(value: string) {
  activeLanguage.value = value
  emit('update:language', value)
  closeAllMenus()
}

function selectTheme(value: CodeBlockTheme) {
  activeTheme.value = value
  emit('update:theme', value)
  closeAllMenus()
}

function toggleCollapsed() {
  collapsed.value = !collapsed.value
}

/** 隐藏标题栏并确保代码区展开 */
function hideHeaderBar() {
  headerHidden.value = true
  collapsed.value = false
  closeAllMenus()
}

/** 恢复标题栏 */
function showHeaderBar() {
  headerHidden.value = false
}

function handleCopyResult(success: boolean) {
  emit('copy', success)
}

function onAutoIndent() {
  handleAutoIndent(closeAllMenus)
}
</script>

<template>
  <div
    class="senro-code-block"
    :class="[
      `senro-code-block--theme-${activeTheme}`,
      `senro-code-block--mode-${mode}`,
      {
        'is-collapsed': collapsed,
        'is-header-hidden': headerHidden,
        'is-toolbar-visible': toolbarVisible,
        'is-disabled': disabled,
      },
    ]"
    @mouseenter="handleRootEnter"
    @mouseleave="handleRootLeave"
    @focusin="rootFocused = true"
    @focusout="rootFocused = false"
  >
    <CodeBlockHeader
      :collapsed="collapsed"
      :header-hidden="headerHidden"
      :toolbar-visible="toolbarVisible"
      :is-preview-mode="isPreviewMode"
      :is-edit-mode="isEditMode"
      :disabled="disabled"
      :readonly="readonly"
      :block-title="blockTitle"
      :title-placeholder="titlePlaceholder"
      :active-language-label="activeLanguageLabel"
      :active-theme-label="activeThemeLabel"
      :primary-menu-kind="primaryMenuKind"
      :code="code"
      @toggle-collapsed="toggleCollapsed"
      @title-input="handleTitleInput"
      @clear-title="clearTitle"
      @hide-header="hideHeaderBar"
      @show-header="showHeaderBar"
      @open-primary="openPrimaryMenu"
      @schedule-close-primary="scheduleClosePrimary"
      @primary-click="handlePrimaryClick"
      @copied="handleCopyResult"
    />

    <CodeBlockBody
      v-model:gutter-ref="gutterRef"
      v-model:highlight-ref="highlightRef"
      v-model:editor-ref="editorRef"
      v-model:guides-ref="guidesRef"
      :collapsed="collapsed"
      :body-style="bodyStyle"
      :show-gutter="showGutter"
      :show-line-numbers="showLineNumbers"
      :gutter-rows="gutterRows"
      :highlight-active="highlightActive"
      :word-wrap="wordWrap"
      :highlight-style="highlightStyle"
      :highlighted-html="highlightedHtml"
      :code="viewCode"
      :readonly="readonly"
      :disabled="disabled"
      :editor-style="editorStyle"
      :guides-style="guidesStyle"
      :indent-width="indentWidth"
      :placeholder="placeholder"
      @editor-input="handleEditorInput"
      @editor-focus="handleEditorFocus"
      @scroll="handleScroll"
      @keydown="handleKeydown"
      @paste="handlePaste"
      @toggle-line-fold="toggleLineFold"
    />

    <CodeBlockPanels
      v-model:menu-panel-ref="menuPanelRef"
      v-model:submenu-panel-ref="submenuPanelRef"
      v-model:language-search-ref="languageSearchRef"
      v-model:language-query="languageQuery"
      v-model:word-wrap="wordWrap"
      v-model:show-line-numbers="showLineNumbers"
      v-model:syntax-highlight="syntaxHighlight"
      v-model:font-size="fontSize"
      v-model:indent-mode="indentMode"
      v-model:indent-width="indentWidth"
      :show-primary-panel="showPrimaryPanel"
      :show-submenu-panel="showSubmenuPanel"
      :primary-menu-kind="primaryMenuKind"
      :open-menu="openMenu"
      :menu-style="menuStyle"
      :submenu-style="submenuStyle"
      :filtered-languages="filteredLanguages"
      :active-language="activeLanguage"
      :active-theme="activeTheme"
      :language-highlight-ready="languageHighlightReady"
      @cancel-close-primary="cancelClosePrimary"
      @schedule-close-primary="scheduleClosePrimary"
      @cancel-close-submenu="cancelCloseSubmenu"
      @schedule-close-submenu="scheduleCloseSubmenu"
      @open-submenu="openSubmenu"
      @select-language="selectLanguage"
      @select-theme="selectTheme"
      @auto-indent="onAutoIndent"
      @close-menus="closeAllMenus"
    />
  </div>
</template>

<!-- BEM 前缀隔离；子组件共用，故不 scoped -->

<style lang="scss" src="./index-1.scss"></style>
<style lang="scss" src="./index-2.scss"></style>
