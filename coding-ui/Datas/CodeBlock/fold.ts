/**
 * CodeBlock · 按缩进推断折叠区间与缩进标线
 * - 折叠：某行后续存在更深缩进时，可折叠到缩进回到本级（或更浅）之前
 * - 标线：按缩进层级画竖线；空行继承两侧非空行缩进的较小值
 */

export interface CodeBlockFoldRange {
  /** 折叠锚点行（0-based，显示折叠图标） */
  start: number
  /** 折叠闭区间末行（0-based，含） */
  end: number
}

/** 行首空白折合为空格数 */
function leadingSpaces(line: string, tabSize: number): number {
  const ws = line.match(/^[\t ]*/)?.[0] ?? ''
  let n = 0
  for (const ch of ws) n += ch === '\t' ? tabSize : 1
  return n
}

/** 非空行缩进层级；空行为 null */
export function getRawIndentLevel(line: string, indentWidth: number): number | null {
  if (!line.trim()) return null
  const width = Math.max(1, indentWidth)
  return Math.floor(leadingSpaces(line, width) / width)
}

/**
 * 每行用于标线的缩进层级（空行填两侧较小值）
 */
export function getIndentLevelsForGuides(lines: string[], indentWidth: number): number[] {
  const raw = lines.map((line) => getRawIndentLevel(line, indentWidth))
  const levels = raw.map((v) => (v === null ? -1 : v))
  for (let i = 0; i < levels.length; i++) {
    if (levels[i] !== -1) continue
    let prev = 0
    let next = 0
    for (let j = i - 1; j >= 0; j--) {
      if (levels[j] !== -1) {
        prev = levels[j]
        break
      }
    }
    for (let j = i + 1; j < levels.length; j++) {
      if (levels[j] !== -1) {
        next = levels[j]
        break
      }
    }
    levels[i] = Math.min(prev, next)
  }
  return levels.map((v) => Math.max(0, v))
}

/**
 * 由正文计算全部可折叠区间（可重叠 / 嵌套）
 * - 仅当后续存在「更深缩进的非空行」才可折叠
 * - 单独尾随空行不算折叠内容（避免 </script> 等闭合标签误出折叠图标）
 */
export function computeFoldRanges(code: string, indentWidth: number): CodeBlockFoldRange[] {
  const lines = code.split('\n')
  if (lines.length < 2) return []
  const raw = lines.map((line) => getRawIndentLevel(line, indentWidth))
  const ranges: CodeBlockFoldRange[] = []

  for (let i = 0; i < lines.length; i++) {
    const level = raw[i]
    if (level === null) continue
    let end = i
    let hasDeeper = false
    for (let k = i + 1; k < lines.length; k++) {
      const next = raw[k]
      if (next === null) {
        // 已有更深内容时，把块内空行纳入折叠区间；仅空行不能单独构成折叠
        if (hasDeeper) end = k
        continue
      }
      if (next > level) {
        hasDeeper = true
        end = k
        continue
      }
      break
    }
    if (hasDeeper && end > i) ranges.push({ start: i, end })
  }
  return ranges
}

/** 折叠锚点 → 末行 */
export function foldRangeMap(ranges: CodeBlockFoldRange[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const range of ranges) map.set(range.start, range.end)
  return map
}

/** 根据已折叠锚点，得到被隐藏的行集合 */
export function getHiddenLineSet(
  ranges: CodeBlockFoldRange[],
  foldedStarts: ReadonlySet<number>,
): Set<number> {
  const hidden = new Set<number>()
  if (!foldedStarts.size) return hidden
  for (const range of ranges) {
    if (!foldedStarts.has(range.start)) continue
    for (let i = range.start + 1; i <= range.end; i++) hidden.add(i)
  }
  return hidden
}

/** 可见行下标（0-based），保持原文顺序 */
export function getVisibleLineIndexes(
  lineCount: number,
  ranges: CodeBlockFoldRange[],
  foldedStarts: ReadonlySet<number>,
): number[] {
  if (lineCount <= 0) return [0]
  const hidden = getHiddenLineSet(ranges, foldedStarts)
  if (!hidden.size) return Array.from({ length: lineCount }, (_, i) => i)
  const out: number[] = []
  for (let i = 0; i < lineCount; i++) {
    if (!hidden.has(i)) out.push(i)
  }
  return out.length ? out : [0]
}

/** 拼出折叠后的展示正文 */
export function buildViewCode(
  code: string,
  ranges: CodeBlockFoldRange[],
  foldedStarts: ReadonlySet<number>,
): string {
  if (!foldedStarts.size) return code
  const lines = code.split('\n')
  const visible = getVisibleLineIndexes(lines.length, ranges, foldedStarts)
  return visible.map((i) => lines[i] ?? '').join('\n')
}
