---
description: 普菲森德开源 · 原生 HTML5 / CSS / CSS3 / JavaScript 编码规范
globs:
  - "**/*.html"
  - "**/*.css"
  - "**/*.scss"
  - "**/*.js"
alwaysApply: false
---

<!-- !!!原生 Web 编码规范 · 普菲森德开源 -->

# 🧩 原生 HTML5 / CSS / CSS3 / JavaScript 编码规范（普菲森德开源）

> **地位**：**兼容层，非本规则库主栈**。主栈为 Vue 3 + TypeScript + SCSS / Nuxt.js。  
> **何时加载**：仅仓库无框架信号（`index.html` + 原生 JS）或明确的无框架碎片任务时加载。Vue / Nuxt 业务**禁止**默认加载本文件。  
> **配套**：`QualityBaseline.md`（通用基线）· `Design.md`（视觉与 Token 用法）· `../ui-variables/`（Token 权威源）。  
> **冲突**：以目标业务仓库已定稿实现为准。语言：简体中文。品牌：senro。

---

## 📁 1. 结构 · HTML5

- **语义化标签**：`header` / `main` / `nav` / `section` / `article` / `footer`，禁止全 `div` 布局。
- **无障碍**：交互元素补 `aria-label` / `role`；图片有 `alt`；表单控件配 `label`。
- **单页应用壳**：`index.html` 只承载挂载点与首屏关键资源；页面结构由 JS 渲染时仍保持语义标签。
- **资源**：图片 `loading="lazy"`；第三方脚本按需 `async` / `defer`；**禁止在页面散落密钥**。

---

## 📌 2. 样式 · CSS / CSS3 / SCSS

- **引入顺序（强制）**：`ThemeVariable.css` → `AppearanceVariable.css` → `SystemVariable.css` → `ProjectReset.css` → `Animation.css` → 应用级 CSS（见 `../ui-variables/README.md`）。
- **Token 强制**：颜色 / 间距 / 字号 / 圆角 / 阴影 / 动效一律 `var(--*)`；禁止业务内硬编码整套色板；禁止重复定义已在 ui-variables 中的 Token。
- **字阶 + 行高**：`--fs-*` 必须成对 `--lh-*`。
- **BEM / 页面级样式**：组件样式用 BEM（`block__element--modifier`）；页面样式收敛在对应 CSS 文件内，禁止全局散弹式选择器污染。
- **动效**：优先复用 `Animation.css` 工具类（`.fade-in` / `.slide-in-*` / `.skeleton` 等）；新增 keyframes 先登记 `Animation.css`，禁止组件内散写未登记的 `@keyframes`。
- **过渡**：`transition: <属性> 0.15s~0.2s ease`（或 Token `--dur-*` / `--ease-*`）；慎用 `will-change`。

---

## 🧩 3. 脚本 · JavaScript

- **模块化**：优先原生 ES Module（`import` / `export`）；jQuery 仅用于存量或明确要求的 DOM 场景，新代码勿无故新增 jQuery 依赖。
- **严格模式 / 作用域**：默认模块作用域；避免隐式全局变量。
- **DOM 操作**：批量修改用 `DocumentFragment` / 离屏组装；事件委托优于逐元素绑定；`addEventListener` 与移除成对。
- **异步**：`async/await`；禁止未处理的 Promise rejection；错误分类提示（网络 / 业务 / 权限）。
- **安全**：不信任用户输入与 URL 参数；插入 HTML 前转义（防 XSS）；优先 `textContent` 而非 `innerHTML`。
- **存储**：浏览器持久化键名集中约定并带产品前缀（如 `senro:<module>:<key>`）；密钥类业务遵守 `../ai-integration/API-Key.md` 形态 B。

---

## 📁 4. 目录建议

```
index.html
assets/css/          # 页面 / 组件样式（Token 经 ui-variables 引入）
assets/js/           # ES Module 脚本（按业务模块拆分）
assets/img/          # 静态资源
```

（或以仓库既有约定为准，勿为规范强行重排存量目录。）

---

## 📁 5. 自检清单

- [ ] 语义化标签与无障碍属性到位
- [ ] Token 引用合法；CSS 引入顺序正确；无未登记 keyframes
- [ ] JS 走 ES Module；无未处理 Promise；事件监听可回收
- [ ] 用户输入 / URL 参数不信任；无 XSS 注入面
- [ ] 注释仅覆盖关键处（安全 / 权限、非直观业务规则、兼容 workaround、技术债四类；见 `CodeConduct.md` §5）

---

*普菲森德开源 · code-rules 插槽 · 2026-11-29*
