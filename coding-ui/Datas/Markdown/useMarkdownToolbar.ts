/**
 * Markdown 工具栏：在 textarea 上包裹 / 插入语法（参考 cm-md-editor / SimpleMDE 的选区改写思路）
 */

export type MarkdownInsertResult = {
  value: string
  selectionStart: number
  selectionEnd: number
}

/** 用前后缀包裹选区；无选区时插入占位并选中占位 */
export function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder = '文本',
): MarkdownInsertResult {
  const selected = value.slice(start, end)
  const body = selected || placeholder
  const next = `${value.slice(0, start)}${before}${body}${after}${value.slice(end)}`
  const selectionStart = start + before.length
  const selectionEnd = selectionStart + body.length
  return { value: next, selectionStart, selectionEnd }
}

/** 在当前行前加前缀（标题 / 列表 / 引用） */
export function prefixLine(
  value: string,
  start: number,
  end: number,
  prefix: string,
): MarkdownInsertResult {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1
  const lineEndIdx = value.indexOf('\n', end)
  const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx
  const line = value.slice(lineStart, lineEnd)
  const stripped = line.replace(/^(#{1,6}\s+|>\s+|[-*]\s+|\d+[.\u3001]\s+)/, '')
  const nextLine = `${prefix}${stripped}`
  const next = `${value.slice(0, lineStart)}${nextLine}${value.slice(lineEnd)}`
  const selectionStart = lineStart + prefix.length
  const selectionEnd = lineStart + nextLine.length
  return { value: next, selectionStart, selectionEnd }
}

/** 插入块级模板（光标落在指定偏移） */
export function insertSnippet(
  value: string,
  start: number,
  end: number,
  snippet: string,
  cursorOffset?: number,
): MarkdownInsertResult {
  const next = `${value.slice(0, start)}${snippet}${value.slice(end)}`
  const point = start + (cursorOffset ?? snippet.length)
  return { value: next, selectionStart: point, selectionEnd: point }
}
