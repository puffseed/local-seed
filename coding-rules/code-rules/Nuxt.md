---
description: 普菲森德开源 · Nuxt.js 编码规范（SSR / SEO / 环境变量）
globs:
  - "**/nuxt.config.*"
  - "app/**/*.vue"
  - "pages/**/*.vue"
  - "server/**/*"
alwaysApply: false
---

<!-- !!!Nuxt 编码规范 · 普菲森德开源 -->

# 🧩 Nuxt.js 编码规范（普菲森德开源）

> **何时加载**：仓库含 `nuxt.config.*`、`pages/` 或 `app/` 时加载——**本规则库前端主栈之一**（覆盖 `Vue3.md` 的通用约定仍适用）。  
> **配套**：`QualityBaseline.md` · `Design.md` · `../ui-variables/` · `Components.md`；命中云能力再叠 `../cloudbase/`。  
> **语言 / 类型 / 样式**：TypeScript + SCSS 优先（`nuxt.config.ts`、`<script setup lang="ts">`、`<style lang="scss" scoped>`、`vue-tsc`）。  
> **冲突**：以目标业务仓库已定稿实现为准。语言：简体中文。品牌：senro。

---

## 📁 1. 识别与目录

- **识别**：依赖 `nuxt`、`nuxt.config.ts`；存在 `pages/` 或 `app/`。
- **路由**：Pages 与 App 约定**同一功能域勿混用**（Nuxt 3/4 以 `app/` 为 srcDir 的新结构优先，以仓库现状为准）。
- **目录落点**：`app/pages` · `app/components` · `app/composables` · `app/layouts` · `app/utils` · `app/middleware` · `server/`（服务端逻辑）。

---

## ⚠️ 2. SSR 与客户端边界

- **浏览器 API**：`window` / `document` / `localStorage` 等仅出现在客户端边界——组件内 `onMounted`，或模板 `<ClientOnly>`；服务端逻辑放 `server/api` 等目录。
- **水合安全**：渲染结果不得依赖「仅客户端可知」的随机值 / 时间 / 视口状态，避免 hydration mismatch 跳闪。
- **首屏入场动画**：客户端 mount 后启用（或 `<ClientOnly>` 包裹）。

---

## 📌 3. 数据获取与 SEO

- **数据**：`useFetch` / `useAsyncData` / `$fetch`；同一数据多消费方时收敛为 composable 单源。
- **SEO**：`useSeoMeta` / `useHead`；页面级 meta 经 `definePageMeta` 与路由中间件统一注入。
- **环境变量**：仅 `NUXT_PUBLIC_*` 前缀暴露客户端；密钥放 `runtimeConfig.private` / 服务端环境变量，**永不**进 `NUXT_PUBLIC_*`。

---

## 📖 4. 样式与自动导入

- **全局 CSS**：`nuxt.config.ts` 的 `css` 数组或 `app.vue` `<style>` 引入 `../ui-variables/` 套件（SSR 端正确注入）：

```ts
css: [
  'coding-rules/ui-variables/ThemeVariable.css',
  'coding-rules/ui-variables/AppearanceVariable.css',
  'coding-rules/ui-variables/SystemVariable.css',
  'coding-rules/ui-variables/ProjectReset.css',
  'coding-rules/ui-variables/Animation.css',
  // 应用级 CSS
]
```

- **组件自动导入**：`components` 目录默认 pathPrefix 自动导入；全局 UI 库可配置 `pathPrefix: false` 直接以文件名调用。自动导入关闭（`imports: { scan: false }`）时按路径显式 import。
- **组件样式**：`<style lang="scss" scoped>`；Token 引用 `var(--*)`。

---

## 📌 5. 路由与中间件

- **definePageMeta**：路由名 / path / meta 显式声明；动态段页面注意 key（默认按 `route.path`，参数切换会整页重挂载，必要时固定 key）。
- **中间件**：全局守卫（鉴权 / 重定向）进 `middleware/`；路由级用 `definePageMeta({ middleware: [...] })`。
- **滚动行为**：经 `app/router.options.ts` 注入。

---

## 📌 6. 静态生成与部署

- `nitro.preset: 'static'` 时：预渲染路由表显式维护；动态段路由由静态托管 SPA fallback 客户端渲染。
- `crawlLinks` 与 `prerender.routes` 以仓库构建策略为准；改动路由后同步路由表。

---

## 📌 7. 与 CloudBase（Nuxt 侧）

- 浏览器专用 CloudBase SDK / 登录态：仅客户端插件或 `<ClientOnly>` / `onMounted` 路径初始化，避免 SSR 误触。
- 服务端可调用的能力放 `server/`（或经云函数代理）；密钥进 `runtimeConfig.private`，**永不** `NUXT_PUBLIC_*`。
- 资源点、禁 watch、云函数部署确认以 `../cloudbase/` 为准（命中时必载）。

---

## 📁 8. 自检清单

- [ ] SSR / 客户端边界正确（浏览器 API 有 `<ClientOnly>` / `onMounted` 守卫）
- [ ] SEO meta 已注入；环境变量前缀合规；typecheck 通过
- [ ] 自动导入与显式 import 风格与仓库一致
- [ ] 全局 CSS 引入顺序：Theme → Appearance → System → Reset → Animation → 应用
- [ ] 路由变更已同步预渲染 / 部署策略
- [ ] 命中 CloudBase 时已叠 cloudbase 插槽；SDK 未在 SSR 顶层裸初始化

---

*普菲森德开源 · code-rules 插槽 · Nuxt 主栈 · 2026-12-09*
