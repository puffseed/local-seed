/**
 * coding-ui · Markdown 轻量渲染器（零依赖，手写）
 * 参考常见 textarea 编辑器预览方案（如 SimpleMDE / cm-md-editor 的「工具栏 + 预览」思路），
 * 语法子集：标题 / 段落 / 列表 / 引用 / 代码块 / 行内代码 / 加粗 / 斜体 / 删除线 /
 * 链接 / 图片 / 表格 / 分隔线 / 任务列表
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function splitTableRow(line: string): string[] {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim())
}

/** 仅放行相对路径与 http(s) / mailto / 锚点，避免 javascript: 等危险协议 */
function safeUrl(raw: string): string | null {
  const url = raw.trim()
  if (!url || /^javascript:/i.test(url) || /^data:/i.test(url) || /^vbscript:/i.test(url)) {
    return null
  }
  if (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(url)) return url
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return url
  return null
}

/** 行内：代码 → 图片 → 链接 → 加粗 → 斜体 → 删除线 */
export function renderInline(text: string): string {
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, '<code class="senro-md-html__code">$1</code>')
  out = out.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_m, alt: string, src: string) => {
      const safe = safeUrl(src)
      if (!safe) return `![${alt}](${src})`
      return `<img class="senro-md-html__img" src="${safe}" alt="${alt}" loading="lazy" />`
    },
  )
  out = out.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_m, label: string, href: string) => {
      const safe = safeUrl(href)
      if (!safe) return `[${label}](${href})`
      const attrs = safe.startsWith('#') ? '' : ' target="_blank" rel="noopener noreferrer"'
      return `<a class="senro-md-html__link" href="${safe}"${attrs}>${label}</a>`
    },
  )
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  out = out.replace(/_([^_]+)_/g, '<em>$1</em>')
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  return out
}

/** Markdown 源 → 安全 HTML（先转义再套语法） */
export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const html: string[] = []

  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let quote: string[] = []
  let code: { lines: string[] } | null = null
  let table: { header: string[]; rows: string[][] } | null = null

  const flushParagraph = () => {
    if (!paragraph.length) return
    html.push(`<p class="senro-md-html__p">${paragraph.map(renderInline).join('<br>')}</p>`)
    paragraph = []
  }

  const flushList = () => {
    if (!list) return
    const tag = list.ordered ? 'ol' : 'ul'
    const items = list.items
      .map((item) => {
        const task = item.match(/^\[([ xX])\]\s+(.*)$/)
        if (task) {
          const checked = task[1].toLowerCase() === 'x' ? ' checked' : ''
          return `<li class="senro-md-html__task"><input type="checkbox" disabled${checked} /> ${renderInline(task[2])}</li>`
        }
        return `<li>${renderInline(item)}</li>`
      })
      .join('')
    html.push(`<${tag} class="senro-md-html__list">${items}</${tag}>`)
    list = null
  }

  const flushQuote = () => {
    if (!quote.length) return
    html.push(`<blockquote class="senro-md-html__quote">${quote.map(renderInline).join('<br>')}</blockquote>`)
    quote = []
  }

  const flushTable = () => {
    if (!table) return
    html.push(
      '<div class="senro-md-html__table-wrap"><table class="senro-md-html__table">' +
        `<thead><tr>${table.header.map((c) => `<th>${renderInline(c)}</th>`).join('')}</tr></thead>` +
        `<tbody>${table.rows
          .map((row) => `<tr>${row.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody>` +
        '</table></div>',
    )
    table = null
  }

  const flushAll = () => {
    flushParagraph()
    flushList()
    flushQuote()
    flushTable()
  }

  for (const line of lines) {
    if (code) {
      if (/^```/.test(line.trim())) {
        html.push(`<pre class="senro-md-html__pre"><code>${code.lines.map(escapeHtml).join('\n')}</code></pre>`)
        code = null
      } else {
        code.lines.push(line)
      }
      continue
    }

    const trimmed = line.trim()
    if (!trimmed) {
      flushAll()
      continue
    }

    if (/^```/.test(trimmed)) {
      flushAll()
      code = { lines: [] }
      continue
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushAll()
      html.push('<hr class="senro-md-html__hr" />')
      continue
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      flushAll()
      const level = heading[1].length
      html.push(`<h${level} class="senro-md-html__h senro-md-html__h--${level}">${renderInline(heading[2])}</h${level}>`)
      continue
    }

    if (trimmed.includes('|')) {
      const isSeparator = /^ *\|? *:?-{2,}[-:| ]*$/.test(trimmed)
      if (isSeparator) continue
      const cells = splitTableRow(trimmed)
      if (!table && cells.length >= 2) {
        flushAll()
        table = { header: cells, rows: [] }
        continue
      }
      if (table) {
        table.rows.push(cells)
        continue
      }
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      flushTable()
      quote.push(quoteMatch[1])
      continue
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/)
    const olMatch = trimmed.match(/^\d+[.\u3001]\s+(.*)$/)
    if (ulMatch || olMatch) {
      flushParagraph()
      flushQuote()
      flushTable()
      const ordered = Boolean(olMatch)
      const text = (olMatch ?? ulMatch)![1]
      if (!list || list.ordered !== ordered) {
        flushList()
        list = { ordered, items: [] }
      }
      list.items.push(text)
      continue
    }

    flushList()
    flushQuote()
    flushTable()
    paragraph.push(trimmed)
  }

  if (code) {
    html.push(`<pre class="senro-md-html__pre"><code>${code.lines.map(escapeHtml).join('\n')}</code></pre>`)
  }
  flushAll()
  return html.join('\n')
}
