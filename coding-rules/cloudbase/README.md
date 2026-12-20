# 📖 插槽三 · 腾讯云 CloudBase 生态（cloudbase）

> **定位**：本插槽是 **腾讯云 CloudBase（云开发）** 的 AI 编码规则层——云函数、文档型数据库（NoSQL）、PostgreSQL 数据库、云存储、身份认证的编码约定，以及资源点节省与云函数部署确认。  
> **生态搭配**：与本规则库前端主栈 **Vue 3 + TypeScript + SCSS / Nuxt.js** 协同使用（前端调用约定见 `../code-rules/Vue3.md` · `Nuxt.md`）。  
> **何时加载**：任务命中 CloudBase（`cloudfunctions/**`、`cloudbaserc.*`、云 SDK 调用、云数据库 / 云存储 / Auth）时叠加；纯前端 UI 任务**不加载**。  
> **协作语言**：简体中文。品牌：senro。

---

## 📁 1. 本插槽文件清单

| 文件 | 职责 | 何时加载 |
|------|------|----------|
| [`CloudBase.md`](./CloudBase.md) | 接入方式 + 云函数 / 文档库 / PostgreSQL / 云存储 / 身份认证编码约定 | 命中 CloudBase 接入或编码 |
| [`ResourceSaving.md`](./ResourceSaving.md) | 资源点节省（调用次数 / watch / 时长 / 存储） | 涉及数据库调用 / 实时订阅 / 云函数规模 / 存储用量的设计决策（**必载**） |
| [`CloudFunctionDeploy.md`](./CloudFunctionDeploy.md) | **云函数变更后确认部署**（确认 → CLI 推送；未确认 → 挂账提醒） | `cloudfunctions/**` 有新增 / 修改 / 删除（**必载**） |

---

## 📌 2. 与其它插槽的关系

| 任务 | 叠加 |
|------|------|
| 写云函数业务代码 | code-rules 插槽 `CodeConduct.md` + `QualityBaseline.md` |
| API Key 密钥业务（形态 A · CloudBase 托管） | `../ai-integration/API-Key.md`（密钥专篇勿在本插槽重复维护） |
| 前端调用云函数 / 云存储 | code-rules 插槽对应框架文件（Vue3 / Nuxt） |

**接入权威**：官方 Agent 接入文档 [`https://docs.cloudbase.net/skill.md`](https://docs.cloudbase.net/skill.md)（更深索引 [`llms.txt`](https://docs.cloudbase.net/llms.txt)）；本插槽不复制其全部步骤以免 Token 膨胀，排障接入时按需打开。

---

## 📌 3. 硬约束摘要

1. **先定国内站 / 国际站**（账号体系独立；选错常表现为「已登录但看不到环境」）。
2. **禁止**裸 `tcb deploy`；用领域命令（`tcb fn deploy`、`tcb hosting deploy` 等）。
3. **禁止**编造 envId / Secret / API Key；真正密钥永不进仓、永不进公开前缀环境变量。
4. **资源点节省优先**（年度额度制）；**禁止新增 watch 实时订阅**。
5. **云函数改动必确认部署**：改动 `cloudfunctions/**` 后向开发者确认「确认提交"xx"云函数更新部署吗？」，答「确认」后 CLI 推送并实调验证；未确认则挂账、后续业务收尾重复提醒。

---

*普菲森德开源 · cloudbase 插槽 · 2026-11-29*
