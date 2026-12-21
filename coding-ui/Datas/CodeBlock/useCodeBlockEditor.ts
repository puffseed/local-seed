/**
 * CodeBlock · contenteditable 读写 / 粘贴 / 缩进 / 滚动同步
 * - displayValue：编辑区实际展示（可与 model 不同，如行折叠后的可见正文）
 * - modelValue 变更仍回写展示；用户输入写回 setCode（全量 model）
 */
import { nextTick, onMounted, ref, watch, type Ref } from 'vue'
import type { CodeBlockIndentMode } from './types'

export function useCodeBlockEditor(options: {
  getCode: () => string
  setCode: (value: string) => void
  /** 写入编辑区的展示正文（折叠视图或全文） */
  displayValue: Ref<string>
  readonly: Ref<boolean>
  disabled: Ref<boolean>
  indentMode: Ref<CodeBlockIndentMode>
  indentWidth: Ref<number>
  highlightActive: Ref<boolean>
  /** 开始编辑前钩子（如清空行折叠）；返回 true 表示已改展示，需打断本次按键 */
  beforeUserEdit?: () => boolean
}) {
  const {
    getCode,
    setCode,
    displayValue,
    readonly,
    disabled,
    indentMode,
    indentWidth,
    highlightActive,
    beforeUserEdit,
  } = options

  const gutterRef = ref<HTMLElement | null>(null)
  const editorRef = ref<HTMLElement | null>(null)
  const highlightRef = ref<HTMLElement | null>(null)
  const guidesRef = ref<HTMLElement | null>(null)
  let syncingFromModel = false

  function isEditorDomEmpty(el: HTMLElement): boolean {
    const meaningful = Array.from(el.childNodes).filter((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return (node.textContent || '').length > 0
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return false
      const child = node as HTMLElement
      const tag = child.tagName
      if (tag === 'BR') return false
      if (tag === 'DIV' || tag === 'P' || tag === 'SPAN') return !isEditorDomEmpty(child)
      return true
    })
    return meaningful.length === 0
  }

  function clearEditorDom(el: HTMLElement) {
    if (el.innerHTML === '') return
    syncingFromModel = true
    el.innerHTML = ''
    syncingFromModel = false
  }

  function readEditorText(el: HTMLElement): string {
    if (isEditorDomEmpty(el)) return ''
    return (el.innerText || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ')
  }

  function writeEditorText(value: string) {
    const el = editorRef.value
    if (!el) return
    const next = value || ''
    if (readEditorText(el) === next) {
      if (!next) clearEditorDom(el)
      return
    }
    syncingFromModel = true
    if (!next) el.innerHTML = ''
    else el.textContent = next
    syncingFromModel = false
  }

  function handleScroll() {
    const editor = editorRef.value
    if (!editor) return
    if (gutterRef.value) gutterRef.value.scrollTop = editor.scrollTop
    if (guidesRef.value) {
      guidesRef.value.scrollTop = editor.scrollTop
      guidesRef.value.scrollLeft = editor.scrollLeft
    }
    if (highlightRef.value) {
      highlightRef.value.scrollTop = editor.scrollTop
      highlightRef.value.scrollLeft = editor.scrollLeft
    }
  }

  function handleEditorInput() {
    if (syncingFromModel) return
    const el = editorRef.value
    if (!el) return
    if (beforeUserEdit?.()) {
      writeEditorText(displayValue.value || '')
      return
    }
    const text = readEditorText(el)
    setCode(text)
    if (!text) clearEditorDom(el)
  }

  function handlePaste(event: ClipboardEvent) {
    if (readonly.value || disabled.value) return
    if (beforeUserEdit?.()) {
      event.preventDefault()
      void nextTick(() => writeEditorText(displayValue.value || ''))
      return
    }
    event.preventDefault()
    const pasted = event.clipboardData?.getData('text/plain') ?? ''
    if (!pasted) return
    const el = editorRef.value
    if (!el) return
    const ok = document.execCommand('insertText', false, pasted)
    handleEditorInput()
    if (!ok) {
      const current = readEditorText(el)
      const next = current ? `${current}${pasted}` : pasted
      setCode(next)
      writeEditorText(next)
    }
    void nextTick(() => handleScroll())
  }

  function handleKeydown(event: KeyboardEvent) {
    if (readonly.value || disabled.value) return
    if (event.isComposing) return
    if (beforeUserEdit?.()) {
      event.preventDefault()
      void nextTick(() => writeEditorText(displayValue.value || ''))
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      const indent = indentMode.value === 'tab' ? '\t' : ' '.repeat(indentWidth.value)
      document.execCommand('insertText', false, indent)
      handleEditorInput()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      document.execCommand('insertText', false, '\n')
      handleEditorInput()
    }
  }

  function handleEditorFocus() {
    if (readonly.value || disabled.value) return
    if (!beforeUserEdit?.()) return
    void nextTick(() => writeEditorText(displayValue.value || ''))
  }

  function handleAutoIndent(closeMenus?: () => void) {
    if (readonly.value || disabled.value) return
    const unit = indentMode.value === 'tab' ? '\t' : ' '.repeat(indentWidth.value)
    const next = getCode()
      .split('\n')
      .map((line) => {
        const match = line.match(/^(\s*)(.*)$/)
        if (!match) return line
        const [, leading = '', rest = ''] = match
        if (!rest) return ''
        const spaces = leading.replace(/\t/g, ' '.repeat(indentWidth.value)).length
        const level = Math.round(spaces / indentWidth.value)
        return `${unit.repeat(level)}${rest}`
      })
      .join('\n')
    setCode(next)
    void nextTick(() => writeEditorText(next))
    closeMenus?.()
  }

  watch(
    () => displayValue.value,
    (value) => {
      void nextTick(() => writeEditorText(value || ''))
    },
  )

  onMounted(() => {
    writeEditorText(displayValue.value || '')
  })

  watch(highlightActive, () => {
    void nextTick(() => handleScroll())
  })

  return {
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
    writeEditorText,
  }
}
