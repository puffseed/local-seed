---
description: API Key 密钥业务规范（腾讯云 CloudBase / 纯端侧浏览器持久化）· 按需加载
globs:
  - "**/cloudfunctions/**/api-keys/**"
  - "**/cloudfunctions/**/cloud-agent/**"
  - "**/api/keys/**"
  - "**/api/agent/**"
  - "**/*api-keys*"
  - "**/*cloud-agent*"
  - "**/*aiProviders*"
  - "**/*AiCatalog*"
  - "**/*apiKey*"
  - "**/*api-key*"
alwaysApply: false
---

<!-- !!!API Key 密钥业务 · 普菲森德开源 · 按需加载 -->

# 🧩 API Key 密钥业务规范（普菲森德开源）

> **定位**：本文件是 **API Key 密钥业务** 的唯一规则入口，**同一套规范覆盖两种落地形态**（项目立项时二选一，或按产品线拆分标明）。  
> **何时加载**：涉及 Key 的录入、存储、激活、调用、清除时加载。  
> **冲突**：以目标业务仓库已定稿实现为准；路径名为推荐落点，可按仓映射。语言：简体中文。品牌：senro。

| 形态 | 何时选用 | 密钥存哪 | 生命周期 |
|------|----------|----------|----------|
| **A · 腾讯云 CloudBase 生态** | 需要登录、跨设备、云端密文托管、云函数代理出站、用量记账 | 云函数 AES 加密入库 | 随云端账号 / 库记录；删库或用户删除才清空 |
| **B · 纯端侧（网页 / 平板 / 移动）** | **不依赖**腾讯云 CloudBase；仅浏览器壳 / WebView 内的前端项目 | **仅**浏览器持久化存储（见 §B） | **一直保留**，直至用户**主动清理浏览器缓存**（或产品内「清除本机 Key」）；刷新、关标签、重开 App WebView（未清站点数据）均应仍在 |

两种形态共用 §0 铁律；**禁止**在同一产品线混用语义（对外说「只存在浏览器」却又写入 CloudBase，或反过来）。同仓并存时须按路由 / 角色拆分并在文档标明 A 或 B。

---

## 📌 0. 共用铁律（A / B 均强制）

1. UI **仅掩码**展示已存 Key；复制 / 导出须二次确认或禁止。  
2. **禁止**把 Key 写入 Git、构建产物明文、`NUXT_PUBLIC_*` / 任何可公开配置。  
3. 日志、埋点、错误上报、截图文案中 **禁止**完整 Key；错误信息脱敏。  
4. 厂商列表 / 文案 / 表单包装属易变层，与「存 CloudBase 还是存浏览器」解耦。  
5. 调用有节流 / 单飞；失败提示「检查 Key / 额度」，勿死循环重试。

---

## 📌 A. 腾讯云 CloudBase 生态

> 需要云开发能力时选用。叠加：`../cloudbase/CloudBase.md` + `ResourceSaving.md`；改云函数再叠 `CloudFunctionDeploy.md`。

### ⚠️ A.1 架构边界

| 能力层 | 职责 | 发布 | 推荐落点 |
|--------|------|------|----------|
| 密钥管理 UI | 用户 CRUD 本人密钥；仅掩码 | 前端 hosting | 如 `/admin/apikeys` |
| Key 插槽 | 插槽编排、模态文案 | 随前端 | `api/keys/` |
| Agent 插槽 | 目录种子、消毒、厂商附加参数白名单 | 随前端 | `api/agent/` |
| 密钥云函数 | AES-256-GCM 入库；测试；按模态激活；用量查询 | 云函数（少改） | `api-keys` |
| 代理云函数 | **瞬时解密 → 代理出站**；用量记账；`list-models` / `run-*` | 云函数（少改） | `cloud-agent` |
| 前端编排 | 种子元数据 + chat/vision 编排；目录同步 | 前端 | `utils/aiProviders` · `useAiCatalog` |

**变更原则**：改厂商 / 文案 / 消毒 → 只改前端插槽。**仅当**加解密、信封、出站协议变更才部署密钥 / 代理云函数。

### 🔹 A.2 安全（形态 A 追加）

| 禁止 | 说明 |
|------|------|
| 浏览器直连厂商携带明文 Key | Key 只经云函数瞬时解密出站 |
| 云函数日志 / 响应回传明文 Key | 脱敏 |
| 商户统一 Key 下发前端 | 仅服务端环境变量 |
| `AES_MASTER_KEY` 进仓 / 进公开环境变量 | 仅云函数环境变量 |

- `AES_MASTER_KEY`：**恰好 32 字节**；密钥函数与代理函数**同钥**。  
- `Buffer.from(process.env.AES_MASTER_KEY, 'utf8').length !== 32` → 启动失败。

### 📁 A.3 目录 · 模态 · 用量

| 项 | 要求 |
|----|------|
| 种子目录 | 前端静态种子随构建 |
| 同步最新 | 代理函数解密拉 `/models` → 前端归类；失败降级种子；有 TTL / 单飞 |
| 按模态激活 | 文本 / 视觉 / 视频等；互斥策略产品定稿 |
| 代理 action | `run-text`（`vendorExtras` 白名单）/ `run-vision` / `run-video`（不支持则拒绝） |
| 用量 | 成功出站写日聚合；查询走密钥函数 |

```ts
// 示意：编排层确认模态就绪再代理（路径按仓调整）
if (!(await fetchAiReady('text'))) throw new Error(formatAiSetupError())
const text = await chatCompletion([{ role: 'user', content: '你好' }], { maxTokens: 256 })
```

### 🔹 A.4 落点示例（非强制命名）

| 能力 | 路径 |
|------|------|
| Key / Agent 插槽 | `api/keys/` · `api/agent/` |
| 云函数 | `cloudfunctions/api-keys/` · `cloudfunctions/cloud-agent/` |
| 运维 | `docs/deploy/` 对应部署指南 |

---

## 📌 B. 纯端侧：网页 / 平板 / 移动（不依赖 CloudBase）

> 适用：**后续或不需要腾讯云 CloudBase** 的项目——运行在桌面浏览器、平板浏览器、手机浏览器或 App 内 WebView。  
> **不**部署密钥 / 代理云函数；**无** `AES_MASTER_KEY` 业务依赖；Key **永不**写入自有云库 / 自有后端。

### 🔹 B.1 持久化语义（产品硬约束）

| 行为 | 期望 |
|------|------|
| 用户录入并保存 Key | 写入浏览器**持久化**存储，关页 / 刷新 / 重开站点后仍在 |
| 用户未清缓存 | Key **一直保留**（跨会话、跨日期） |
| 用户**主动清理浏览器缓存 / 站点数据** | Key 随站点数据一并清空（符合浏览器机制） |
| 产品提供「清除本机 Key」 | 仅删本业务键名；等价于主动清空，须二次确认 |

**存储选型（推荐）**：`localStorage` 或 `IndexedDB`（键名集中约定）。  
**不要**用 `sessionStorage` 作为默认落库——标签关闭即丢，违背「不清缓存就一直在」的语义。  
移动端 / 平板：以系统浏览器或 WebView 的同源持久化存储为准；勿假设可跨 App 共享。

### ⚠️ B.2 边界

| 允许 | 禁止 |
|------|------|
| 仅当前浏览器（或当前 WebView）配置文件内可读 | 写入 CloudBase / 任意自有后端 / 第三方「帮你同步」且未明示 |
| 掩码展示；可选产品内一键清除 | 把 Key 打进 URL、分享卡片、服务端日志 |
| 浏览器直连厂商（HTTPS） | 为规避 CORS 而把 Key 上传到自有云「临时转发」却仍对外宣称形态 B |

### ⚠️ B.3 实现注意

1. UI 仍掩码；设置页提供「清除本机 Key」。  
2. 仅客户端读写存储（Nuxt：`<ClientOnly>` / `onMounted`；原生：模块内判 `window` 存在）；SSR 禁止序列化 Key。  
3. 键名带产品前缀（如 `senro:apikey:<vendor>`），版本化便于迁移。  
4. 隐私模式 / 配额失败 → 提示无法持久化，或拒绝保存（勿静默丢 Key）。  
5. 业务组件禁止散落 `localStorage.setItem`；经唯一模块（如 `useLocalApiKey`）读写。

```
composables/useLocalApiKey.ts   # 读写 / 掩码 / 清除（唯一入口）
utils/vendors.ts                # 厂商元数据（无密钥）
components/.../ApiKeyForm.vue   # 录入 UI（不直接操作 storage）
```

---

## 📌 叠加与自检

| 任务 | 另载 |
|------|------|
| 形态 A 写云函数 | `../cloudbase/`（CloudBase + ResourceSaving + CloudFunctionDeploy）+ code-rules 插槽 |
| 形态 A 仅改前端插槽 | 本文件 + 前端框架文件；不必部署云函数 |
| 形态 B（网页 / 平板 / 移动，无 CloudBase） | 本文件 + 前端框架文件；**勿**载 CloudBase 密钥云函数与部署确认（除非项目另有无关云函数） |
| AI 出站耗资源点（仅形态 A） | + `../cloudbase/ResourceSaving.md` |

### 🔹 自检

- [ ] 已标明形态 A 或 B，未混用存储语义  
- [ ] 共用铁律（掩码 / 不进仓 / 日志脱敏 / 节流）已满足  
- [ ] **A**：无浏览器明文出站；`AES_MASTER_KEY` 32 字节同钥；部署确认已遵守  
- [ ] **B**：不依赖 CloudBase 存 Key；仅浏览器持久化；不清缓存则一直保留；SSR 未触碰 Key；有清除入口  

---

*普菲森德开源 · API Key · CloudBase 与纯端侧浏览器持久化 · ai-integration 插槽 · 2026-11-29*
