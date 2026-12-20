/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { compression } from 'vite-plugin-compression2'

/** 桌面打包（ELECTRON_BUILD=1）跳过 .gz/.br：Electron 走 file://，预压缩无收益且很慢 */
const isElectronBuild = process.env.ELECTRON_BUILD === '1'

export default defineConfig({
  plugins: [
    vue(),
    // 静态托管预压缩：预生成 .gz / .br，服务端开启静态压缩直传即可（保留原文件兜底）
    ...(!isElectronBuild
      ? [
          compression({
            algorithms: [['gzip', { level: 9 }], 'brotliCompress'],
            include: [/\.(js|css|html|mjs|svg)$/],
            threshold: 1024, // 1KB 以下不压缩（收益忽略不计）
            skipIfLargerOrEqual: true,
            deleteOriginalAssets: false,
          }),
        ]
      : []),
  ],
  base: './',
  css: {
    preprocessorOptions: {
      scss: {},
    },
  },
  resolve: {
    alias: [
      {
        find: '@/coding-ui',
        replacement: fileURLToPath(new URL('./coding-ui', import.meta.url)),
      },
      {
        find: '@/coding-rules',
        replacement: fileURLToPath(new URL('./coding-rules', import.meta.url)),
      },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      { find: '~', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: {
    port: 5173,
    host: true,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
    // 浏览器直连 cnb.cool 无 CORS；开发态经同源代理拉 Release JSON，供客户端下载可用性探测
    proxy: {
      '/cnb-api': {
        target: 'https://cnb.cool',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/cnb-api/, ''),
      },
    },
  },
  preview: {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
    proxy: {
      '/cnb-api': {
        target: 'https://cnb.cool',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/cnb-api/, ''),
      },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // 产物裁剪：移除 debugger 与无调试价值的控制台输出（保留 warn / error 便于线上排障）
        minify: { compress: { dropDebugger: true, dropConsole: false } },
        // 产物按类型归类：js / css / 静态杂项分目录，便于审阅与缓存策略排查
        entryFileNames: 'assets/js/[name]-[hash].js',
        chunkFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (info) => {
          const name = info.names?.[0] ?? ''
          if (/\.css$/.test(name)) return 'assets/css/[name]-[hash][extname]'
          return 'assets/static/[name]-[hash][extname]'
        },
        // 大体积依赖独立分包：利于缓存命中与首屏加载
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('pdfjs-dist')) return 'pdfjs'
          if (id.includes('mammoth')) return 'docx'
          if (id.includes('/vue') || id.includes('\\vue') || id.includes('@vue')) return 'vue-vendor'
          return 'vendor'
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/**/*.{test,spec}.ts', 'src/**/*.{test,spec}.ts', 'coding-ui/**/*.{test,spec}.ts'],
  },
})
