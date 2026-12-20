---
description: 普菲森德开源 · Vue 3 + TypeScript + SCSS 编码规范
globs:
  - "**/*.vue"
  - "**/*.ts"
alwaysApply: false
---

<!-- !!!Vue3 编码规范 · 普菲森德开源 -->

# 🧩 Vue 3 · TypeScript · SCSS 编码规范（普菲森德开源）

> **何时加载**：仓库含 `*.vue` / `<script setup lang="ts">`（非 Nuxt）时加载——**本规则库前端主栈之一**。Nuxt 项目加载 `Nuxt.md`（本文件通用约定仍适用）。  
> **配套**：`QualityBaseline.md` · `Design.md` · `../ui-variables/` · `Components.md`（coding-ui 接入标准）；命中云能力再叠 `../cloudbase/`。  
> **冲突**：以目标业务仓库已定稿实现为准。语言：简体中文。品牌：senro。

---

## 📌 1. SFC 与 TypeScript

- **SFC**：强制 `<script setup lang="ts">`；组件文件名 PascalCase（`HomePanel.vue`）。
- **区块顺序**：`<script>` → `<template>` → `<style lang="scss" scoped>`；仅复杂业务文件在文件头留一句业务说明注释（遵循 `CodeConduct.md` §5，默认不写）。
- **`<script setup>` 顶序（防 TS1232）**：全部 `import` / `import type` 在最前 → 再 `defineOptions` / `defineProps` / `defineModel`；**禁止** `defineOptions` 写在 import 前或夹在 import 中间。双 script 勿重复导入同名绑定。
- **Props / Emits**：`defineProps` / `defineEmits` 字面类型或 interface；模板用到的 props 必须声明；`defineModel` 用于 v-model；避免无注解的宽松 any。
- **对外事件**：模板内 kebab-case（`@row-drop`）；业务处理函数 `handle` 前缀。
- **类型门禁**：提交前 `vue-tsc` / 仓库约定 typecheck 须通过；coding-ui 另见 `coding-ui/COMPONENTS.md` §6.2～6.4。

```ts
// ✅ import 在前，宏在后
import { computed } from 'vue'
import type { FooSize } from './types'

defineOptions({ name: 'SeedFoo' })
const props = defineProps<{ title: string; disabled?: boolean; size?: FooSize }>()
const emit = defineEmits<{ change: [value: string] }>()
```

```ts
// ❌ TS1232：defineOptions 在 import 前
defineOptions({ name: 'SeedFoo' })
import { computed } from 'vue'
```

---

## 📌 2. 响应式与逻辑复用

- 基础类型 `ref`；对象场景 `reactive` / `ref` 按仓库习惯，同一仓内保持一致。
- **复用**：跨组件逻辑抽 Composables（`useXxx.ts`）；过大则拆子组件，勿堆「万能 use」。
- **副作用清理**：`onBeforeUnmount` 中清理定时器 / 监听 / 观察器 / 请求取消；watch 依据数组显式声明。
- **生态**：`vue-router@4`、Pinia、Vite 以仓库为准。

---

## 📌 3. 样式

- **组件样式**：`<style lang="scss" scoped>`；1:1 作用域——组件样式仅在组件内，页面样式仅在页面内。
- **Token 强制**：一律引用 `var(--*)`（见 `../ui-variables/`）；禁止硬编码色值 / 间距；`--fs-*` 配对 `--lh-*`。
- **`:deep`**：须注释原因；禁止用全局样式覆盖子组件内部结构。
- **动效**：优先复用 `Animation.css` 工具类；新增 keyframes 先登记再引用。

---

## 📌 4. 与 coding-ui 协作

- 业务需要 UI 能力时先查 `Components.md` 接入标准与 `coding-ui/README.md` 速查表，已有组件直接复用。
- 根入口：`app.use(codingUI, { appearanceStorageKey })`（自动挂 Token 五件套）。
- 组件不写死业务路由 / 品牌文案；品牌、文案、图源经 props / 插槽注入。
- 悬停提示统一 Tooltip，禁用原生 `title`（详见 `Components.md` 第二节）。

---

## 📌 5. 与 CloudBase（前端侧）

- 云函数 / 文档库 / 存储调用收敛到 `api/` 或 `composables/useXxx.ts`，页面不直接散落 SDK。
- 浏览器专用 SDK 勿在模块顶层无守卫地初始化；与组件生命周期对齐。
- 资源点、禁 watch、部署确认等硬规则以 `../cloudbase/` 为准（命中时必载）。

---

## 📁 6. 自检清单

- [ ] `<script setup lang="ts">`；**import 全部在 defineOptions 之前**；props / emits 有字面类型；typecheck 通过
- [ ] 副作用已清理；watch 依据显式
- [ ] scoped 样式 + Token 合法；`--fs-*` / `--lh-*` 成对
- [ ] 列表稳定 key；条件渲染得当
- [ ] 使用 coding-ui 时符合 `Components.md`
- [ ] 云调用已收敛；命中 CloudBase 时已叠 cloudbase 插槽

---

*普菲森德开源 · code-rules 插槽 · Vue3+TS+SCSS 主栈 · 2026-12-16*
