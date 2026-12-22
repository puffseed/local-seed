import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@local-seed/types': fileURLToPath(new URL('./packages/types/src/index.ts', import.meta.url)),
      '@local-seed/core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
    },
  },
})
