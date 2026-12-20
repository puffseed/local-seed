---
description: 腾讯云 CloudBase 生态（云函数 / 文档库 / PostgreSQL / 云存储 / 身份认证）· 按需加载
globs:
  - "**/cloudfunctions/**"
  - "**/cloudbaserc.*"
  - "**/*cloudbase*"
  - "**/api/cloud*.ts"
alwaysApply: false
---

<!-- !!!CloudBase · 普菲森德开源 · 按需加载 -->

# 🧩 腾讯云 CloudBase 编码规范（普菲森德开源）

> **何时加载**：涉及 CloudBase **接入 / 云函数 / 文档型数据库 / PostgreSQL / 云存储 / 身份认证** 时加载本文件。纯前端 UI、与云无关的业务逻辑**不加载**。  
> **资源点约束**：凡涉及数据库调用 / 实时订阅 / 云函数规模 / 存储存取的设计决策，须叠加同目录 [`ResourceSaving.md`](./ResourceSaving.md)（套餐资源点年度额度有限，节省优先）。  
> **官方接入权威**：[`https://docs.cloudbase.net/skill.md`](https://docs.cloudbase.net/skill.md)（Agent 接入 CloudBase Setup Skill；更深索引 [`llms.txt`](https://docs.cloudbase.net/llms.txt)）。  
> **云函数部署**：改动 `cloudfunctions/**` 后必须遵守同目录 [`CloudFunctionDeploy.md`](./CloudFunctionDeploy.md)（确认提交部署 → CLI 推送；未确认则挂账提醒）。  
> 语言：简体中文。品牌：senro。

---

## 🧩 1. 能力范围（本规范覆盖）

| 能力 | 说明 | 常见落点 |
|------|------|----------|
| **云函数** | Node 云函数、action 分发、部署 | `cloudfunctions/` |
| **文档型数据库（NoSQL）** | 集合、查询 / 更新 / 幂等 upsert、安全规则 | 云函数内 `db.collection` |
| **PostgreSQL 数据库** | 关系型表、SQL、RLS 行级安全、迁移 | 云函数 / 管理面 SQL 通道 |
| **云存储** | 上传、下载、删除、权限、直链 | 前端上传 + 清理链路 |
| **身份认证** | 登录态、环境绑定、鉴权入口 | Auth / `requireUser` 等 |

> 国际站**无文档型数据库（NoSQL）工具**；文档库相关工作走国内站或改用 PostgreSQL（见官方 skill）。

---

## 📖 2. 接入方式（摘自官方 skill · 按需执行）

**先定国内站 / 国际站**（账号体系独立；选错常表现为「已登录但看不到环境」）：

| | 国内站 | 国际站 |
|---|--------|--------|
| 远端 MCP | `https://tcb-api.cloud.tencent.com/mcp/v1` | `https://tcb-api.tencentcloud.com/mcp/v1` |
| 本地 MCP | 默认 | `TCB_SITE=intl` + `TCB_REGION=ap-singapore` |
| CLI | 默认 | `TCB_IS_INTL=true` 或 `tcb config set isIntl true` |
| 控制台 | `tcb.cloud.tencent.com` | `tcb.tencentcloud.com` |

- **优先编辑器插件 / Skills**：`npx plugins add TencentCloudBase/cloudbase-plugin`（Cursor 等）；源码克隆不可达 GitHub 时走 **CNB 镜像**（如 `https://cnb.cool/tencent/cloud/cloudbase/cloudbase-plugin.git`）。
- 装完**不要干等 MCP**：本会话用 Skills + `@cloudbase/cli`（`tcb login` / `tcb env use` / 领域部署命令）；重启后再优先 MCP。
- **禁止**默认 `tcb deploy`；用 `tcb fn deploy`、`tcb hosting deploy` 等。
- **禁止**编造 envId / Secret / API Key；密钥勿写入 `mcp.json`（凭证见 `~/.config/.cloudbase/auth.json`）。

**MCP 未就绪时的 CLI 路径**：

```bash
npm i -g @cloudbase/cli && tcb --version
tcb login          # 或 tcb login --flow web / --cloudbase-api-key <key> -e <envId>
tcb env list && tcb env use <envId>
```

细节与排障以官方 skill 全文为准；本文件不复制其全部步骤以免 Token 膨胀。

---

## 🧩 3. 编码约定

### 🔹 3.1 云函数（Node）

- 目录按函数拆分；入口薄、业务在 `handlers` / `lib`。
- **统一信封**与错误码（与前端调用封装一致）。
- 鉴权在入口统一（如 `requireUser` / `requireSuperAdmin`）；禁止在每个 handler 复制粘贴未抽象的鉴权。
- 注释遵守 code-rules 插槽 `CodeConduct.md` §5 **注释策略**（默认不写，仅安全 / 权限、非直观业务规则、兼容 workaround、技术债四类关键处）。
- 部署：变更后按 [`CloudFunctionDeploy.md`](./CloudFunctionDeploy.md) 确认（确认 → `tcb fn deploy` 推送；未确认挂账）。变更后同步接口文档 / 类型。
- 冷启动幂等种子（建集合 / 初始化数据）必须**版本化引导标记**（如 `_init_markers` + `BOOTSTRAP_VERSION`），命中即跳过；集合 / 种子变更时版本号 +1。

### 🔹 3.2 文档型数据库（NoSQL）

- 集合名、文档键集中约定；禁止魔法字符串散落。
- **update 默认合并字段**：整段替换嵌套对象时用 `db.command.set`（或等价 `_.set`），避免残留旧键。
- 「一条件一文档」写路径优先幂等 upsert（含同键去重）。
- 查询带 `limit`；删除 / 清理有归属校验。
- 读路径可做宽松迁移；写路径严校验。
- 安全规则（集合权限）与云函数读写路径二选一贯穿：全走云函数时集合规则收严（如仅管理端可读写），前端直读的公开集合才放开「所有人可读」。

### 🔹 3.3 PostgreSQL 数据库

- **选型**：新关系型业务优先 PostgreSQL；存量文档库业务保持 NoSQL 不强行重写（环境并存的按集合/表各自维持原访问方式）。
- **访问通道**：以官方 skill / SDK 为准（JS SDK v3 `app.rdb()` 等）；共享租户环境无 VPC 直连时，云函数侧可经**管理面 SQL 执行通道**（HTTPS）读写，勿在云函数内硬编码直连串。
- **经 JSON 行通道的序列化陷阱**：布尔列可能序列化为字符串 `'true'/'false'`、大整数为字符串——下游严格比较（`=== true`）恒假、宽松判定会把 `'false'` 当真；读取出口按**列名白名单归一化**（布尔 / BIGINT 等），再进入业务判断。
- **Schema**：建表 / ALTER / DROP 走**版本化迁移**（幂等迁移文件 + 版本登记），禁止散落临时 DDL；种子数据随迁移幂等写入。
- **行级安全（RLS）**：前端直连场景启用 `ENABLE ROW LEVEL SECURITY` + `CREATE POLICY`；全走云函数时表权限由函数入口鉴权承担。
- 查询带 `limit`；高频过滤列建索引；禁止逐行循环查库（批量 / 联表一次取回）。
- 微型 / 小规格实例可能无外网 IPv4：连接方式以环境实际网络能力为准，排障先确认连通路径。

### 🧩 3.4 云存储

- **禁止**业务前端直接 `deleteFile` 绕过清理约定——删除 / 换图清旧 / 实体删附属文件统一走封装好的清理链路（云函数聚合删除）。
- 路径约定（如 `users/{uid}/`）与权限最小化；上传后未提交的 pending 要可取消清理。
- 读取出口归一化：落库 URL 与展示 URL 统一转换（如 `cloud://` fileID → 公网 https 直链），避免协议不被 `<img>` 等消费方支持。
- 直链访问依赖存储桶「所有用户可读」ACL 时，在部署前置清单中核对。

### 🔹 3.5 身份认证

- 前端 SDK / 登录态与云函数校验同源；不信任仅前端的「已登录」标志。
- **前端 envId**：仅 `NUXT_PUBLIC_ENV_ID` 等公开前缀注入（envId 属公开连接标识）；真正密钥（Secret / API Key）永不进仓、永不公开前缀。
- 云函数侧用运行时 `TCB_ENV` / `SCF_NAMESPACE`，勿把 envId 做成后台可改配置给前端 bootstrap。
- 匿名登录仅作调云函数通行证时，业务登录态判定须有自持标记（勿猜 SDK 字段）；登出链路清理匿名凭据缓存。
- 权限码 / 角色体系若本仓有专项规则（权限 / 菜单 / 角色文档），命中时叠加加载。

---

## 🧩 4. 与其它规范的叠加

| 任务 | 另载 |
|------|------|
| 写云函数业务代码 | code-rules 插槽 `CodeConduct.md` + `QualityBaseline.md` + 同目录 `CloudFunctionDeploy.md` |
| **涉及调用次数 / 数据库 / 实时订阅 / 存储用量**（资源点敏感路径） | + 同目录 `ResourceSaving.md`（**必载**） |
| **云函数有新增 / 修改 / 删除** | + 同目录 `CloudFunctionDeploy.md`（确认部署，**必载**） |
| **API Key（形态 A · CloudBase 托管）** | + `../ai-integration/API-Key.md`（**必载**） |
| 仅接入 / 登录 / 选环境 | 本文件 §2 + 必要时打开官方 skill.md |

---

## 📌 5. 自检

- [ ] 国内站 / 国际站已确认
- [ ] 未编造 envId / 密钥；未默认 `tcb deploy`
- [ ] 云函数有改动时已按 `CloudFunctionDeploy.md` 提示确认部署（确认 → CLI；未确认 → 挂账提醒）
- [ ] 云函数信封 / 鉴权与仓库一致；幂等种子已版本化
- [ ] 文档库整包更新已考虑 `_.set` / 合并语义
- [ ] PostgreSQL：迁移版本化；JSON 行序列化陷阱已做出口归一化；查询带 limit
- [ ] 云存储删除已走清理链路；读取 URL 出口已归一化
- [ ] 注释仅覆盖关键处（见 `CodeConduct.md` §5），无显而易见的解释性注释
- [ ] 官方 skill 步骤需要时已按文档执行，未臆造 MCP 配置

---

*权威接入步骤随时以 https://docs.cloudbase.net/skill.md 为准 · 普菲森德开源 · cloudbase 插槽 · 2026-11-29*
