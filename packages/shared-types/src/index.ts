export type Id<T extends string> = string & { readonly __brand: T };
export type ModelId = Id<'mdl'>;
export type SessionId = Id<'ses'>;
export type MessageId = Id<'msg'>;
export type CollectionId = Id<'col'>;
export type JobId = Id<'job'>;
export type PluginId = Id<'plg'>;

export type ModelType = 'chat' | 'embedding' | 'rerank' | 'vision' | 'asr' | 'tts' | 'image';
export type ModelStatus = 'ready' | 'loading' | 'loaded' | 'error' | 'missing';

export interface ApiError {
  code: string;
  message: string;
  detail?: unknown;
  retryable: boolean;
  hint?: string;
}

export interface Envelope<T> {
  ok: true;
  data: T;
  trace_id?: string;
}

export interface Capabilities {
  api_version: string;
  app_version: string;
  platform: string;
  arch: string;
  hardware: {
    cpu_cores: number;
    ram_gb: number;
    disk_free_gb: number;
    gpu: Array<{ backend: string; name: string; vram_gb: number }>;
  };
  features: Record<string, boolean>;
  limits: Record<string, number>;
  policy_profile: string;
}

export interface Page<T> {
  items: T[];
  next_cursor: string | null;
  has_more: boolean;
  total?: number;
}
