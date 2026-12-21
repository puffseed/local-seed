import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '@/utils/markdown'

describe('问答消息 Markdown 渲染', () => {
  it('渲染标题、列表与代码片段', () => {
    const html = renderMarkdown('# 标题\n- 第一点\n- 第二点\n\n`code`')
    expect(html).toContain('<h1')
    expect(html).toContain('<li>第一点</li>')
    expect(html).toContain('qa-code')
  })

  it('转义原始 HTML，防止注入', () => {
    expect(renderMarkdown('<script>alert(1)</script>')).not.toContain('<script>')
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).toContain('&lt;img')
  })
})
