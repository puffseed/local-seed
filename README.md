# LocalSeed

> 本机种下，长出生态。LocalSeed 是一台「本机 AI 操作系统」：Tauri 2 桌面壳 + 本地 HTTP 网关 + sidecar 运行时，把模型、知识库、Agent、插件与沙箱审计封装成可二次开发的底座。数据不出机。

本仓库已按 PRD v1.1 / API v1.1 重构为**纯桌面端**。Web 端、厂商 Key 中转、业务 IPC 已移除。

## 当前技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 桌面壳 | Tauri 2（Rust）<br>`tauri-plugin-opener` / `dialog` / `shell` | IPC 只做窗口、文件选择与系统交互，不承载业务 |
| 前端 | Vue 3.5 + Vite 6 + TypeScript 5.7 + SCSS（Sass）+ Pinia 2 + Vue Router 4 | 仅桌面渲染层，代码在 `apps/src/`；HMR 走 `http://localhost:2026` |
| 本地网关 | Rust 1.82+（edition 2021，stable）+ axum 0.8 + Tokio | 仅绑 `127.0.0.1` 随机端口，提供 `/api/v1` 与 OpenAI 兼容 `/v1`，Bearer Token 每次启动轮换写入 `runtime.json` |
| 持久化 | SQLite（`rusqlite`，bundled） | 数据文件 `%APPDATA%\LocalSeed\db\localseed.db`；`crates/ls-store` 负责迁移与仓储 |
| 业务 crates | `ls-core` / `ls-store` / `ls-rag` / `ls-agent` / `ls-gateway` | 纯 Rust，不依赖 Tauri；HTTP 网关在发布态由壳进程内启动，开发态三终端下为可热换载子进程 |
| 共享与客户端包 | TypeScript（pnpm workspace） | `@localseed/sdk-ts`（零依赖 TS 客户端）、`@localseed/shared-types`（前后端共享类型） |
| 推理与插件运行时 | llama.cpp `llama-server`、whisper.cpp `whisper-server`、sd.cpp `sd`、`piper`；Python 3 插件 sidecar | `pnpm sidecars` 仅生成占位二进制，真实推理需替换为对应 release 二进制；插件示例见 `examples/plugin-hello` |
| 接口契约 | OpenAPI 3.1 | 以 [docs/localseed-api-v1.yaml](docs/localseed-api-v1.yaml) 为准 |
| 工具链 | Node.js 22+、pnpm 12+、Rust 1.82+（stable）、MSVC Build Tools + WebView2（Windows） | 前端依赖统一用 pnpm，不混用 npm / yarn |

## 文档

| 文档 | 内容 |
|---|---|
| [docs/LocalSeed-PRD-v1.1.md](docs/LocalSeed-PRD-v1.1.md) | 产品定位、功能与验收、里程碑 |
| [docs/LocalSeed-API设计文档-v1.1.md](docs/LocalSeed-API设计文档-v1.1.md) | 双 API 面、认证、错误码、插件协议 |
| [docs/localseed-api-v1.yaml](docs/localseed-api-v1.yaml) | OpenAPI 3.1 权威接口定义 |
| [开发说明.md](开发说明.md) | 工具链要求、拉起项目与日常开发 |
| [docs/桌面客户端开发态指南.md](docs/桌面客户端开发态指南.md) | 一键启动、三终端开发与网关热换载 |
| [docs/缓存清理指南.md](docs/缓存清理指南.md) | Cargo / Vite 缓存清理与自动回收 |
| [docs/Windows开发环境安装教程.md](docs/Windows开发环境安装教程.md) | Windows 工具链 |

## 目录

```
apps                  Vue 3 渲染层 + Tauri 2 宿主（IPC 只做窗口/文件选择）
crates/ls-core        错误码、ID、数据目录
crates/ls-store       SQLite 迁移与仓储
crates/ls-rag         文本解析与切分
crates/ls-agent       工具、围栏、插件清单
crates/ls-gateway     127.0.0.1 随机端口网关（/v1 + /api/v1）
packages/sdk-ts       第三方与 UI 共用的 TS 客户端
packages/shared-types 前后端共享类型
examples/plugin-hello 最小插件（sidecar + 2 工具 + UI）
```

**铁律**

1. UI 不直连模型，只走本地网关。
2. 业务走 HTTP，窗口/文件/托盘走 Tauri IPC。
3. `crates/*` 不依赖 Tauri。
4. 前端不直接访问外网。
5. 网关只绑 `127.0.0.1`，Token 每次启动轮换并写入 `runtime.json`。

## 启动

需要 Node.js 22+、pnpm 12+、Rust 1.82+（推荐当前 stable）。Windows 先按环境教程装好 MSVC。完整步骤见根目录 [开发说明.md](开发说明.md)。

```bash
pnpm i
pnpm sidecars          # 生成 sidecar 占位，保证 tauri 构建通过
pnpm dev:tauri         # Vite 2026 + 桌面窗口 + 本地网关
```

日常开发可用三终端模型，前端 HMR 与 `crates/*` 热换载都不断桌面壳：

```powershell
pnpm dev:vite          # 终端 1：前端
pnpm watch:lib         # 终端 2：监听 crates/ 重建网关
pnpm dev:shell         # 终端 3：桌面壳 --no-watch --features reload
pnpm clean:watch       # 终端 4：常驻监听 target/，构建结束后即时回收旧指纹
```

详见 [docs/桌面客户端开发态指南.md](docs/桌面客户端开发态指南.md)。Cargo / Vite 缓存清理与 `pnpm clean:watch` 说明见 [docs/缓存清理指南.md](docs/缓存清理指南.md)。

启动后：

- Windows 发现文件：`%APPDATA%\LocalSeed\runtime.json`
- 健康检查：`GET /api/v1/system/health`（无需 Token）
- 其余接口：`Authorization: Bearer <token>`

对话前请导入 `.gguf`，并把真实 `llama-server` 放到 `%APPDATA%\LocalSeed\runtime\cpu\` 或 PATH。占位 sidecar 不能推理。

## 当前里程碑

已落地 M0 骨架，并接通一部分 M1 能力：

- 随机端口 + Token + `runtime.json`
- OpenAI 兼容 `/v1/models`、`/v1/chat/completions`、`/v1/completions`
- 系统 / 模型导入与加载 / 会话 / 提示词 / 工具 / 审计 / 设置
- 知识库：文本类文档入库与关键词检索
- 插件安装、启用、工具调用（`plugin-hello`）

尚未接通真实运行时的接口会返回明确错误与 `hint`，不会假装成功。ASR/TTS/文生图、完整 Agent 循环、向量嵌入、LoRA 按 PRD 后续里程碑推进。

## 插件

```bash
pnpm plugin:pack
```

然后在「插件」页安装 `examples/plugin-hello` 目录。sidecar 需要本机 Python 3。

## 许可证

本项目采用 [MIT 许可证](./LICENSE) 发布。

Copyright (c) 2026 普菲森德（PFSD）