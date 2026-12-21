<!--
  CodeBlock 正文：行号 gutter + 行折叠图标 + 缩进标线 + 高亮叠加层 + contenteditable
-->
<script setup lang="ts">
import type { CSSProperties } from 'vue'

defineOptions({ name: 'CodeBlockBody' })

export interface CodeBlockGutterRow {
  /** 原文行号（1-based，展示用） */
  lineNo: number
  /** 原文行下标（0-based） */
  index: number
  /** 是否可折叠 */
  foldable: boolean
  /** 是否已折叠 */
  folded: boolean
  /** 缩进标线层级数（>0 时画竖线） */
  indentLevel: number
}

defineProps<{
  collapsed: boolean
  bodyStyle: CSSProperties
  showGutter: boolean
  showLineNumbers: boolean
  gutterRows: CodeBlockGutterRow[]
  highlightActive: boolean
  wordWrap: boolean
  highlightStyle: CSSProperties
  highlightedHtml: string
  code: string
  readonly: boolean
  disabled: boolean
  editorStyle: CSSProperties
  guidesStyle: CSSProperties
  indentWidth: number
  placeholder: string
}>()

const emit = defineEmits<{
  editorInput: []
  editorFocus: []
  scroll: []
  keydown: [event: KeyboardEvent]
  paste: [event: ClipboardEvent]
  toggleLineFold: [lineIndex: number]
}>()

/** 由父级 composable 持有的 DOM 引用（双向）；赋值须在 script，避免模板自动解包 */
const gutterRef = defineModel<HTMLElement | null>('gutterRef', { default: null })
const highlightRef = defineModel<HTMLElement | null>('highlightRef', { default: null })
const editorRef = defineModel<HTMLElement | null>('editorRef', { default: null })
const guidesRef = defineModel<HTMLElement | null>('guidesRef', { default: null })

function asHtmlEl(el: unknown): HTMLElement | null {
  return el instanceof HTMLElement ? el : null
}
function setGutterRef(el: unknown) {
  gutterRef.value = asHtmlEl(el)
}
function setHighlightRef(el: unknown) {
  highlightRef.value = asHtmlEl(el)
}
function setEditorRef(el: unknown) {
  editorRef.value = asHtmlEl(el)
}
function setGuidesRef(el: unknown) {
  guidesRef.value = asHtmlEl(el)
}
</script>

<template>
  <div v-show="!collapsed" class="senro-code-block__body" :style="bodyStyle">
    <div
      v-if="showGutter"
      :ref="setGutterRef"
      class="senro-code-block__gutter"
      :class="{ 'is-numbers-hidden': !showLineNumbers }"
    >
      <div
        v-for="row in gutterRows"
        :key="row.index"
        class="senro-code-block__gutter-row"
      >
        <span v-if="showLineNumbers" class="senro-code-block__line-no">{{ row.lineNo }}</span>
        <button
          v-if="row.foldable"
          type="button"
          class="senro-code-block__line-fold"
          :class="{ 'is-folded': row.folded }"
          :aria-label="row.folded ? `展开第 ${row.lineNo} 行代码块` : `折叠第 ${row.lineNo} 行代码块`"
          :aria-expanded="!row.folded"
          @click.stop="emit('toggleLineFold', row.index)"
        >
          <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
            <path
              d="m6 9 6 6 6-6"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <span v-else class="senro-code-block__line-fold-slot" aria-hidden="true" />
      </div>
    </div>
    <div class="senro-code-block__code-pane">
      <div
        :ref="setGuidesRef"
        class="senro-code-block__guides"
        :style="guidesStyle"
        aria-hidden="true"
      >
        <div
          v-for="row in gutterRows"
          :key="`g-${row.index}`"
          class="senro-code-block__guide-row"
        >
          <span
            v-for="level in row.indentLevel"
            :key="`${row.index}-${level}`"
            class="senro-code-block__guide"
            :style="{ left: `calc(${(level - 1) * indentWidth} * 1ch)` }"
          />
        </div>
      </div>
      <pre
        v-if="highlightActive"
        :ref="setHighlightRef"
        class="senro-code-block__highlight"
        :class="{ 'is-wrap': wordWrap }"
        :style="highlightStyle"
        aria-hidden="true"
        v-html="highlightedHtml"
      />
      <pre
        :ref="setEditorRef"
        class="senro-code-block__editor"
        :class="{
          'is-wrap': wordWrap,
          'is-empty': !code,
          'is-readonly': readonly || disabled,
          'is-highlighting': highlightActive,
        }"
        :contenteditable="!(readonly || disabled)"
        :style="editorStyle"
        :data-placeholder="placeholder"
        role="textbox"
        aria-multiline="true"
        aria-label="代码内容"
        spellcheck="false"
        @input="emit('editorInput')"
        @focus="emit('editorFocus')"
        @scroll="emit('scroll')"
        @keydown="emit('keydown', $event)"
        @paste="emit('paste', $event)"
      />
    </div>
  </div>
</template>
