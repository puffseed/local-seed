import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

const ROOT = resolve(__dirname, '../..')
const src = resolve(__dirname, 'src')

export default defineConfig({
  plugins: [vue()],
  define: {
    __RUNTIME__: JSON.stringify('web'),
  },
  resolve: {
    alias: {
      '@': src,
      '~/config/vendors': resolve(src, 'shims-host/vendors.ts'),
      '~/config/offlineModels': resolve(src, 'shims-host/offlineModels.ts'),
      '~/config/pendingSignals': resolve(src, 'shims-host/pendingSignals.ts'),
      '~/composables/useLocalApiKey': resolve(src, 'shims-host/useLocalApiKey.ts'),
      '~/api/aiClient': resolve(src, 'shims-host/aiClient.ts'),
      '~': resolve(src, 'shims-host'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: { api: 'modern' },
    },
    devSourcemap: false,
  },
  server: {
    port: 8848,
    strictPort: true,
  },
})
