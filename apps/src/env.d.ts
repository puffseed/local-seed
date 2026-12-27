/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

interface ImportMetaEnv {
  readonly TAURI_ENV_PLATFORM?: 'windows' | 'darwin' | 'linux';
  readonly TAURI_ENV_DEBUG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface LocalseedHost {
  pluginId: string;
  baseUrl: string;
  token: string;
  theme: string;
}

interface Window {
  __LOCALSEED__?: LocalseedHost;
}
