export interface SseChunk {
  content?: string
  reasoning?: string
  done?: boolean
}

export function parseSseBlock(raw: string): SseChunk | null {
  const lines = raw.split(/\r?\n/)
  let data = ''
  for (const line of lines) {
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('data:')) data += line.slice(5).trimStart()
  }
  if (!data) return null
  if (data === '[DONE]') return { done: true }
  try {
    const json = JSON.parse(data) as {
      choices?: Array<{ delta?: { content?: string; reasoning_content?: string } }>
    }
    const delta = json.choices?.[0]?.delta
    return {
      content: delta?.content,
      reasoning: delta?.reasoning_content,
    }
  } catch {
    return null
  }
}

export async function readSseStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (chunk: SseChunk) => void,
  signal?: AbortSignal,
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  let consecutiveFail = 0
  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel()
        return
      }
      const { value, done } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const parts = buf.split(/\n\n/)
      buf = parts.pop() ?? ''
      for (const part of parts) {
        const chunk = parseSseBlock(part)
        if (!chunk) {
          consecutiveFail += 1
          if (consecutiveFail > 5) throw new Error('SSE stream parse failed')
          continue
        }
        consecutiveFail = 0
        onChunk(chunk)
        if (chunk.done) return
      }
    }
  } finally {
    reader.releaseLock()
  }
}
