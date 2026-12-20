/** 轻量 Markdown 行内渲染（问答消息用；先转义再套语法，禁止原始 HTML） */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function renderInline(text: string): string {
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, '<code class="qa-code">$1</code>')
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  return out
}

/** 段落级 Markdown：标题 / 列表 / 代码块 / 引用 / 段落 */
export function renderMarkdown(text: string): string {
  const lines = String(text || '').split(/\r?\n/)
  const html: string[] = []
  let inCode = false
  let codeBuffer: string[] = []
  let listTag: '' | 'ul' | 'ol' = ''
  const closeList = () => {
    if (listTag) html.push(`</${listTag}>`)
    listTag = ''
  }
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      if (inCode) {
        html.push(`<pre class="qa-pre"><code>${escapeHtml(codeBuffer.join('\n'))}</code></pre>`)
        codeBuffer = []
        inCode = false
      } else {
        closeList()
        inCode = true
      }
      continue
    }
    if (inCode) {
      codeBuffer.push(line)
      continue
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/)
    if (heading) {
      closeList()
      const level = heading[1].length
      html.push(`<h${level} class="qa-h">${renderInline(heading[2])}</h${level}>`)
      continue
    }
    const ul = line.match(/^\s*[-*]\s+(.*)$/)
    const ol = line.match(/^\s*\d+\.\s+(.*)$/)
    if (ul || ol) {
      const tag = ul ? 'ul' : 'ol'
      if (listTag !== tag) {
        closeList()
        html.push(`<${tag} class="qa-list">`)
        listTag = tag
      }
      html.push(`<li>${renderInline((ul || ol)![1])}</li>`)
      continue
    }
    const quote = line.match(/^>\s?(.*)$/)
    if (quote) {
      closeList()
      html.push(`<blockquote class="qa-quote">${renderInline(quote[1])}</blockquote>`)
      continue
    }
    if (!line.trim()) {
      closeList()
      continue
    }
    closeList()
    html.push(`<p class="qa-p">${renderInline(line)}</p>`)
  }
  if (inCode && codeBuffer.length) {
    html.push(`<pre class="qa-pre"><code>${escapeHtml(codeBuffer.join('\n'))}</code></pre>`)
  }
  closeList()
  return html.join('')
}
