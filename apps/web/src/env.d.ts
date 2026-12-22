/// <reference types="vite/client" />

declare const __RUNTIME__: 'web' | 'tauri'

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}
