/**
 * @localseed/sdk-ts — 本地底座客户端（零运行时依赖）
 *
 * - 自动发现：discover() 或环境变量 LOCALSEED_BASE_URL / LOCALSEED_TOKEN
 * - `/api/v1` 解包 `{ ok, data }`；`/v1` 保持 OpenAI 原始结构
 * - SSE 用手写 fetch + ReadableStream（EventSource 不支持 POST）
 */

export interface LocalSeedOptions {
  baseUrl?: string;
  token?: string;
  discover?: () => Promise<{ base_url: string; token: string }>;
  fetchImpl?: typeof fetch;
}

export interface RuntimeInfo {
  pid: number;
  base_url: string;
  port: number;
  token: string;
  api_version: string;
  app_version: string;
  started_at: string;
}

export class LocalSeedError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly retryable = false,
    readonly hint?: string,
    readonly httpStatus?: number,
  ) {
    super(message);
    this.name = 'LocalSeedError';
  }
}

interface Envelope<T> {
  ok: true;
  data: T;
  trace_id?: string;
}

interface ErrorEnvelope {
  ok: false;
  error: { code: string; message: string; retryable: boolean; hint?: string; detail?: unknown };
}

const DEFAULT_RETRIES = 2;

export class LocalSeed {
  readonly baseUrl: string;
  readonly token: string;
  private readonly f: typeof fetch;

  private constructor(baseUrl: string, token: string, fetchImpl: typeof fetch) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.token = token;
    // 浏览器里的 fetch 必须绑定到 Window，否则会抛 Illegal invocation
    this.f = fetchImpl.bind(globalThis);
  }

  static async connect(opts: LocalSeedOptions = {}): Promise<LocalSeed> {
    const fetchImpl = opts.fetchImpl ?? fetch;
    let baseUrl = opts.baseUrl ?? env('LOCALSEED_BASE_URL');
    let token = opts.token ?? env('LOCALSEED_TOKEN');

    if ((!baseUrl || !token) && opts.discover) {
      const d = await opts.discover();
      baseUrl ??= d.base_url;
      token ??= d.token;
    }

    if (!baseUrl || !token) {
      throw new LocalSeedError(
        'LS-1002',
        '无法定位本地网关：请传入 baseUrl/token，或提供 discover()，或设置 LOCALSEED_BASE_URL / LOCALSEED_TOKEN',
      );
    }

    return new LocalSeed(baseUrl, token, fetchImpl);
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return { Authorization: `Bearer ${this.token}`, ...extra };
  }

  async request<T>(path: string, init: RequestInit = {}, attempt = 0): Promise<T> {
    const res = await this.f(`${this.baseUrl}${path}`, {
      ...init,
      headers: this.headers({
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...((init.headers as Record<string, string>) ?? {}),
      }),
    });

    const text = await res.text();
    let body: Envelope<T> | ErrorEnvelope | undefined;
    try {
      body = text ? (JSON.parse(text) as Envelope<T> | ErrorEnvelope) : undefined;
    } catch {
      /* 非 JSON 由调用方走 raw */
    }

    if (!res.ok || (body && 'ok' in body && body.ok === false)) {
      const err = body && 'ok' in body && body.ok === false ? body.error : undefined;
      const error = new LocalSeedError(
        err?.code ?? `HTTP-${res.status}`,
        err?.message ?? `请求失败（HTTP ${res.status}）`,
        err?.retryable ?? false,
        err?.hint,
        res.status,
      );
      if (error.retryable && attempt < DEFAULT_RETRIES) {
        await sleep(2 ** attempt * 200);
        return this.request<T>(path, init, attempt + 1);
      }
      throw error;
    }

    return body && 'ok' in body && body.ok ? body.data : (undefined as T);
  }

  get<T>(path: string, signal?: AbortSignal): Promise<T> {
    return this.request<T>(path, { method: 'GET', signal });
  }

  post<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'PATCH',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'DELETE' });
  }

  capabilities = () => this.get<Record<string, unknown>>('/api/v1/system/capabilities');
  health = () => this.get<{ status: string }>('/api/v1/system/health');

  collections = {
    search: (collectionId: string, body: { query: string; topK?: number; mode?: string }) =>
      this.post<{ hits: Array<{ chunk_id: string; doc_id: string; doc_name: string; page: number | null; score: number; text: string }> }>(
        `/api/v1/collections/${collectionId}/search`,
        { query: body.query, top_k: body.topK ?? 8, mode: body.mode ?? 'hybrid' },
      ),
  };

  jobs = {
    get: (jobId: string) =>
      this.get<{ job_id: string; status: string; progress: { pct: number }; message?: string }>(
        `/api/v1/jobs/${jobId}`,
      ),
  };
}

function env(key: string): string | undefined {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return g.process?.env?.[key];
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export default LocalSeed;
