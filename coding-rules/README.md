# 🧩 普菲森德开源 · AI 编码规则（插槽可拔插规则库）

> **定位**：本目录是 **普菲森德开源（senro）** 生态的 **开源 AI 编码规则资产库**，专为**独立开发者 / 企业级 FDE** 定制。  
> **专属主栈**：**Vue 3 + TypeScript + SCSS** · **Nuxt.js** · **腾讯云 CloudBase** 生态（及配套 AI 接入规范）。  
> **不做范围**：React / Next 等非 Vue 生态；其它后端语言主规范。`Vanilla.md` 仅服务静态预览 / 无框架碎片，非主交付。  
> **插槽架构**：规则按「插槽（Slot）」划分目录，**每个插槽可独立启用 / 停用 / 替换**——按项目需要加载对应插槽，未命中的插槽不读入上下文；新增规则 = 新增插槽或插槽内新增文件，互不侵入。  
> **入口调度**：仓库根目录 [`AGENTS.md`](../AGENTS.md)（场景 → 最小加载矩阵）。**禁止**一次性读完本目录全部文件。  
> **品牌**：普菲森德开源 / **senro** / coding-ui。协作语言：简体中文。

---

## 📁 1. 插槽注册表（可拔插目录）

| 插槽 | 目录 | 范围 | 何时启用 |
|------|------|------|----------|
| **一 · 代码规则** | [`code-rules/`](./code-rules/README.md) | Vue 3 + TS + SCSS · Nuxt.js 编码规范、行为准则、质量基线、界面设计、组件接入（Vanilla 仅兼容） | **任意改代码任务**（按命中的技术栈加载对应文件） |
| **二 · 前端界面变量** | [`ui-variables/`](./ui-variables/README.md) | 主题变量 / 外观特色主题 / 系统变量 / 项目重置 / 动画 Token；**权威维护源 `VariableRegistry.md`（改表 → `npm run sync:vars` 一次同步全部变量文件）** | 改色值 / 间距 / 字号 / 动效 / 外观时 |
| **三 · 腾讯云 CloudBase 生态** | [`cloudbase/`](./cloudbase/README.md) | 云函数 / 文档型数据库 / PostgreSQL / 云存储 / 身份认证 + 资源点节省 + 云函数部署确认 | 任务命中 CloudBase 时叠加（与 Vue3 / Nuxt 前端协同） |
| **四 · 接入AI** | [`ai-integration/`](./ai-integration/README.md) | API Key 密钥业务规范（A · CloudBase 托管 / B · 纯端侧浏览器持久化） | 涉及 Key 录入、存储、激活、调用、清除时 |

**拔插方式**：

- **启用**：项目命中插槽范围 → 按 `AGENTS.md` 场景表加载对应文件；
- **停用**：不命中的插槽整个目录不读（如纯前端项目不载 `cloudbase/`；无 Key 业务不载 `ai-integration/`）；
- **替换 / 扩展**：界面变量可经扩展 CSS 套件整体换肤（见 `ui-variables/README.md` §团队定制化路径）；其余插槽可在插槽内**新增文件**扩展，不修改既有文件语义。

---

## 📁 2. 插槽内文件索引

| 插槽 | 文件 | 职责 |
|------|------|------|
| code-rules | `CodeConduct.md` | AI 编码行为准则（任意改代码任务前必载） |
| code-rules | `QualityBaseline.md` | 规范 / 质量 / 可维护性基线（Vue3 / Nuxt + TS + SCSS） |
| code-rules | `Vue3.md` / `Nuxt.md` | **主栈**框架规范（按仓库命中其一） |
| code-rules | `Vanilla.md` | 静态预览 / 无框架碎片（兼容，非主栈） |
| code-rules | `Design.md` | 界面设计规范（UI / 布局 / 主题 / 响应式） |
| code-rules | `Components.md` | coding-ui 组件接入标准 |
| ui-variables | `VariableRegistry.md` | **变量维护权威源**（133+ 变量登记表 + 同步工作流） |
| ui-variables | `ThemeVariable.css` / `AppearanceVariable.css` / `SystemVariable.css` / `ProjectReset.css` / `Animation.css` | Token CSS 五件套（由权威表 / 各章节维护） |
| cloudbase | `CloudBase.md` | 云函数 / 文档库 / PostgreSQL / 云存储 / 认证编码约定 |
| cloudbase | `ResourceSaving.md` | 资源点节省（年度额度制；禁 watch） |
| cloudbase | `CloudFunctionDeploy.md` | 云函数变更确认部署（确认 → CLI 推送；未确认挂账） |
| ai-integration | `API-Key.md` | API Key 密钥业务（A / B 双形态） |

---

## 📌 3. 硬约束摘要

1. **按需加载**：先看 `AGENTS.md` 场景表，只打开必载文件；未命中插槽禁载。
2. **主栈识别**：默认 Vue 3 + TypeScript + SCSS 或 Nuxt.js；CloudBase 命中再叠 cloudbase 插槽。
3. **注释仅关键处**：默认不写注释；仅安全 / 权限、非直观业务规则、兼容 workaround、技术债四类关键处（见 `code-rules/CodeConduct.md` §5），`senro：` 前缀仅顺带使用。
4. **Token**：业务只引用 `var(--*)`；先改 `ui-variables/VariableRegistry.md`，再同步 CSS（`npm run sync:vars`）。
5. **云函数**：改动 `cloudfunctions/**` 后必须提示「确认提交"xx"云函数更新部署吗？」；答「确认」后 CLI 部署；未确认挂账提醒（见 `cloudbase/CloudFunctionDeploy.md`）。
6. **API Key**：先定 A（CloudBase）或 B（纯端侧浏览器持久化），见 `ai-integration/API-Key.md`；禁止同产品线混用。

---

## 🧩 4. 与其它资产的关系

**编码资产**：`coding-rules`（本目录）+ `coding-ui`；**编码入口**：`AGENTS.md`。

| 资产 | 路径 | 说明 |
|------|------|------|
| 编码入口 | `AGENTS.md` | 场景 → 必载 / 禁载；声明 Vue3+TS+SCSS / Nuxt / CloudBase 专属 |
| 可复用 UI | `coding-ui/` | Vue 3 / Nuxt + SCSS 组件实现与速查；接入标准见 code-rules 插槽 `Components.md` |
| 本仓专项 | `.cursor/rules/` | 权限、云存储清理等命中再载 |
| 变量同步脚本 | `scripts/sync-ui-variables.mjs` | `npm run sync:vars`（`--check` 检测漂移可挂 pre-commit） |

---

*普菲森德开源 · senro · coding-rules · Vue3+TS+SCSS / Nuxt / CloudBase · 2026-12-09*
