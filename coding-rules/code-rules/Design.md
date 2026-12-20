---
description: 界面设计规范（UI 布局、样式、组件视觉、主题与响应式）· 按需加载
globs:
  - "app/**/*.vue"
  - "pages/**/*.vue"
  - "components/**/*.vue"
  - "layouts/**/*.vue"
  - "**/*.css"
  - "**/*.scss"
alwaysApply: false
---

<!-- !!!界面设计规范 · 普菲森德开源 -->

# 🧩 界面设计规范（普菲森德开源）

> **何时加载**：仅 **UI / 布局 / 主题 / 响应式** 任务；纯逻辑 API 任务**不加载**本文件。  
> **Token**：改具体色值 / 间距时只读 `../ui-variables/` 相关文件或 `VariableRegistry.md` 对应表，禁止整目录灌入。  
> **视觉验收**：运行时切换外观（`coding-ui` Appearances）或打开帮助「视觉组件」预览；禁止通读 Token CSS 全文。  
> **适用范围**：**Vue 3 + TypeScript + SCSS / Nuxt.js**（主栈，`<style lang="scss" scoped>`）；静态无框架碎片可参考同套 Token。  
> **调度**：根目录 `AGENTS.md` 场景表。品牌：senro / coding-ui。语言：简体中文。

---

## 📌 1. 设计定位（通用）

| 维度 | 说明 |
|------|------|
| 视觉风格 | 简洁工具风 · 语义化 Token · 卡片化布局 |
| 设计哲学 | 信息密度适中 · 内容可读优先 · 深浅色一致体验 |
| Token 原则 | 禁止在业务组件硬编码主题色；一律引用 CSS 变量 |
| 样式隔离 | 组件样式在组件内 · 页面样式在页面内 · 全局 Token 在 `../ui-variables/` |

各仓库的具体色值、布局尺寸以 **Token 源码**（`VariableRegistry.md` → CSS）与运行时外观为准，勿在规范中机械复制裸色值。

---

## 📌 2. CSS 架构与 Token 体系

### 🔹 2.1 样式分层

```
coding-rules/ui-variables/    # 设计 Token 与全局重置（唯一维护处，业务项目不重复定义）
  ThemeVariable.css       # 主题色 / 文本色（基础双外观）
  AppearanceVariable.css  # 外观特色主题（森林 / 蝉鸣 / 枫叶 / 冰雪等）
  SystemVariable.css      # 间距 / 字号 / 布局 / 圆角 / 阴影 / 动效曲线等系统变量
  ProjectReset.css        # 浏览器重置 + 根节点基础样式
  Animation.css           # 全局动画工具类（入场 / 强调 / 加载 / 骨架屏）
应用入口                  # 框架入口引入上述 CSS
layouts/                  # 布局级样式（仅布局模块内）
components/               # 可复用组件（scoped）
pages/ 或 views/          # 页面级样式（仅对应页面内）
```

| 技术栈 | 全局 CSS 引入方式 | 组件样式隔离 |
|--------|------------------|-------------|
| 静态 HTML/CSS/JS（兼容） | `<link>` 于 `index.html` | BEM / 页面级 `<style>` |
| Vue 3 | 入口 `main.ts` 中 `import` | `<style scoped>` / SCSS scoped |
| Nuxt.js | `app.vue` `<style>` 或 `nuxt.config.ts` 的 `css` 数组（SSR 端正确注入） | `<style scoped>` / 布局模块内 |

**1:1 原则**：组件样式仅在组件内编写；页面模块样式仅在对应页面内编写；布局样式仅在布局模块内编写。**禁止**在业务组件中硬编码魔法色；一律引用 CSS 变量。**禁止**在业务项目中重复定义已在 ui-variables 中的 Token。

### 🔹 2.2 Token 源码位置与引入

| 文件 | 职责 |
|------|------|
| `../ui-variables/ThemeVariable.css` | **主题色与文本色**（基础浅色 / 深色双外观） |
| `../ui-variables/AppearanceVariable.css` | **外观特色主题**（继承浅色底座，仅覆盖外观相关 Token） |
| `../ui-variables/SystemVariable.css` | 间距、布局、字号、图标尺寸、边框、圆角、阴影、动效曲线 |
| `../ui-variables/ProjectReset.css` | 全局重置、`html`/`body` 基础样式 |
| `../ui-variables/Animation.css` | **全局动画工具类**：入场、强调、加载、骨架屏等；业务优先复用类名 |

入口引入顺序（固定）：

```text
ThemeVariable.css → AppearanceVariable.css → SystemVariable.css → ProjectReset.css → Animation.css → 应用级 CSS
```

扩展 Token 时：**主题色/文本色** 写入 `ThemeVariable.css`（登记 `VariableRegistry.md`）；**外观特色主题** 写入 `AppearanceVariable.css`；**尺寸/间距/布局** 写入 `SystemVariable.css`（登记）；**重置规则** 仅在确有全局需求时改 `ProjectReset.css`；**新增 keyframes / 动效工具类** 先补 `Animation.css`。

### 🔹 2.3 变量维护（单一事实源）

所有变量的**权威登记表**在 [`../ui-variables/VariableRegistry.md`](../ui-variables/VariableRegistry.md)：

- **先改登记表 → 再同步 CSS**（手动按表同步，或运行 `npm run sync:vars` 自动同步 `ThemeVariable.css` / `SystemVariable.css`）；
- **禁止**只改 CSS 不改登记表（会被下次同步覆盖或产生漂移）。

### 🧩 2.4 规则拔插机制

当前默认启用 **通用界面设计规范**（核心五件套）。开发者若需不同风格，可在 `../ui-variables/` 同级 **追加**扩展 CSS（如 `BrandTheme.css`）并在核心套件之后引入，**不修改核心文件**（见 `../ui-variables/README.md` §团队定制化路径）。

---

## 📌 3. 视觉参考

| 资源 | 说明 |
|------|------|
| `coding-ui` Appearances | 运行时切换浅色 / 深色 / 特色外观，验收 Token 与组件渲染 |
| 帮助「视觉组件」 | 业务仓内组件实览（表单 / 按钮等） |

验收以运行时与组件预览为准；**禁止**为验收目的把整份 Token CSS 或大段色板灌入 AI 上下文。

---

## 📌 4. 常用 UI 模式（跨框架 CSS）

### 🔹 4.1 面板卡片

```scss
.panel {
  background: var(--surface);
  border: var(--solid);
  border-radius: var(--radius-md);
  padding: var(--size-20);
  box-shadow: var(--shadow);
}
```

### 🧩 4.2 主 / 次按钮

```scss
.primary-btn {
  background: var(--primary);
  color: var(--white);
  border: var(--solid);
  border-color: var(--primary);
  border-radius: var(--radius-sm);
}

.secondary-btn {
  background: var(--surface);
  color: var(--title);
  border: var(--solid);
}
```

### 🔹 4.3 代码块

```scss
.code-block {
  background: #1e1e2e;  /* 固定深色代码底，深浅模式通用 */
  color: #cdd6f4;
  padding: var(--size-20);
  border-radius: var(--radius-md);
  font-family: var(--font-mono);
}
```

### 🔹 4.4 过渡动效

交互态统一：`transition: ... 0.15s~0.2s ease`（或 Token `--dur-*` / `--ease-*`）。

---

## 🧩 5. VibeCoding 编码规则

### 🔹 5.1 必须做

1. **Token 优先**：颜色、圆角、阴影使用 ui-variables 变量
2. **样式 1:1**：组件 / 页面 / 布局样式各在其作用域内
3. **过渡**：`transition: ... 0.15s~0.2s ease`
4. **组件样式隔离**：Vue scoped，避免污染全局
5. **框架约定**：业务处理函数 `handle` 前缀；副作用在卸载时清理

### 🔹 5.2 禁止做

1. 硬编码主题色值（代码块固定深色底除外）
2. 在业务组件或项目中重复定义已在 ui-variables 中的 Token
3. 绕过已定稿的全局 CSS 架构私自引入第二套色板
4. 擅自修改 `../ui-variables/` 核心文件（扩展套件除外且须开发者明确要求）

### 🔹 5.3 新建页面 Checklist

- [ ] Token 套件已在入口引入（Theme → Appearance → System → Reset → Animation → 应用 CSS）
- [ ] 页面样式仅在对应页面文件内
- [ ] 复用组件样式在组件内，引用 Token
- [ ] 640px 断点布局正常
- [ ] 深浅色 / 深浅背景下 Token 对比度正常

### 🧩 5.4 动画与动效

- **优先复用 Animation.css 工具类**：入场用 `.fade-in / .slide-in-* / .appear-*`；加载用 `.pulse / .spin / .skeleton / .shimmer`；语义类在 **Animation.css** 中集中维护 `@keyframes`。
- **新增动效**：若 Animation.css 暂无对应效果，应**先在 Animation.css 增补**类名与 keyframes，再在业务组件中引用类名；禁止业务组件内散写裸 `@keyframes`。
- **过渡**：普通状态过渡 `transition: <属性> 0.15s~0.2s ease`；避免过长或高频动画影响性能；慎用 `will-change`，仅在性能瓶颈并明确原因时使用。
- **SSR 场景**：Nuxt.js 中，首屏入场类应在客户端 mount 后启用（或配合 `<ClientOnly>`），避免水合 mismatch 导致跳闪。
- **无障碍**：尊重 `prefers-reduced-motion`：命中时关闭装饰性动画。

---

*普菲森德开源 · code-rules 插槽 · 与 ../ui-variables/ 配套 · 2026-12-12*
