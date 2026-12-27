import { invoke } from '@tauri-apps/api/core';
import { LocalSeed, LocalSeedError, type RuntimeInfo } from '@localseed/sdk-ts';

export { LocalSeedError };
export type { RuntimeInfo };

let client: LocalSeed | null = null;
let runtimeCache: RuntimeInfo | null = null;

export function resetRuntime(): void {
  client = null;
  runtimeCache = null;
}

export async function getRuntime(): Promise<RuntimeInfo> {
  if (!runtimeCache) {
    runtimeCache = await invoke<RuntimeInfo>('runtime_info');
  }
  return runtimeCache;
}

export async function getClient(): Promise<LocalSeed> {
  if (!client) {
    const rt = await getRuntime();
    client = await LocalSeed.connect({
      baseUrl: rt.base_url,
      token: rt.token,
    });
  }
  return client;
}

export function formatError(e: unknown): string {
  if (e instanceof LocalSeedError) {
    return `${e.code}｜${e.message}${e.hint ? `（${e.hint}）` : ''}`;
  }
  return e instanceof Error ? e.message : String(e);
}

export async function streamChat(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  onDelta: (text: string) => void,
  signal?: AbortSignal,
  model = 'localseed-default',
): Promise<void> {
  const rt = await getRuntime();
  const res = await fetch(`${rt.base_url}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${rt.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model, messages, stream: true }),
    signal,
  });
  if (!res.ok) {
    const text = await res.text();
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string; code?: string } };
      throw new LocalSeedError(parsed.error?.code ?? `HTTP-${res.status}`, parsed.error?.message ?? text);
    } catch (err) {
      if (err instanceof LocalSeedError) throw err;
      throw new LocalSeedError(`HTTP-${res.status}`, text || '对话失败');
    }
  }
  if (!res.body) throw new LocalSeedError('LS-1000', '响应没有可读流');
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      for (const line of chunk.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        try {
          const parsed = JSON.parse(data) as { choices?: Array<{ delta?: { content?: string } }> };
          const text = parsed.choices?.[0]?.delta?.content;
          if (text) onDelta(text);
        } catch {
          /* ignore */
        }
      }
    }
  }
}
