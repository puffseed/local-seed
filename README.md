# 🌱 LocalSeed · `local-seed`

> **本机种下，长出生态。** 一套 local-first 的 AI 应用开源底座：Tauri 2 + Vue 3.5 + Rust，同一套业务内核同时驱动**桌面离线端**（多厂商 API Key + 本地 GGUF 模型）与**网页在线端**（仅多厂商 API Key）。

**名字的含义**：`seed` 是种子——底座本身不长成一个完整产品，它被播在每一台机器上，长出普菲森德后续的一个个 AI 应用；`local` 限定它生长的地方：本机。模型、密钥、文档、对话都在本机，出网只在用户明确选择的厂商请求上发生。

## 📚 文档索引

| 文档 | 内容 | 读者 |
|---|---|---|
| [docs/PRD.md](docs/PRD.md) | 产品定位、用户场景、功能清单与验收标准、双端能力矩阵、版本规划、开源策略、风险 | 产品 / 决策者 |
| [docs/TECH_DESIGN.md](docs/TECH_DESIGN.md) | 分层架构、Transport 抽象、Provider 设计、IPC 协议表、密钥安全模型、RAG 管线、数据模型、前端工程、Gateway、构建发布、测试与里程碑 | 架构师 / 开发 |
| [docs/桌面客户端开发态指南.md](docs/桌面客户端开发态指南.md) | 桌面端开发态启动、热更新行为与加速方案、常见问题排查 | 开发 |
| [docs/Windows开发环境安装教程.md](docs/Windows开发环境安装教程.md) | MSVC C++ Build Tools、winget 安装 rustup、镜像安装 Rust 1.100 工具链 | 开发 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 本地开发与贡献约束 | 贡献者 |

文档统一收口在 [docs/](docs/) 目录（历史原稿已清理，docs 内为唯一版本）。

## 🗂️ 项目目录（一眼结构）

```
local-seed/                        # pnpm workspace + Cargo workspace 并列的 monorepo
│
├─ packages/                       # ── 前端共享包（TypeScript，按层依赖，逐层向上 ──）
│  ├─ types/                       #   @local-seed/types        纯类型 + 错误码，零依赖（provider/chat/rag/ipc/error/runtime）
│  ├─ core/                        #   @local-seed/core         业务内核，纯 TS 零 DOM 零 IO
│  │   └─ src/                     #     transport/（接口 + Tauri/HttpSse/Mock 三实现 + SSE 解析）
│  │     │                         #     engine/（ChatEngine · StreamPipe 流式节流 · ContextTrimmer 上下文裁剪）
│  │     │                         #     store/（runtimeStore，框架无关运行态）
│  ├─ composables/                 #   @local-seed/composables  Vue 组合式 API（useChat/useProviders/useCapabilities…）
│  ├─ ui/                          #   @local-seed/ui           Vue 组件（shell/AppShell · chat/ChatPane · provider/ProviderPane · common/）
│  └─ sdk/                         #   @local-seed/sdk          对外唯一入口：createSeedApp 工厂 + 全量 re-export
│
├─ apps/                           # ── 应用载体（同一内核，注入不同 Transport）──
│  ├─ desktop/                     #   Tauri 2 桌面端（全能力）
│  │  ├─ src/                      #     Vue 前端（shims-host 注入桌面能力，styles 全局样式）
│  │  └─ src-tauri/                #     Rust 壳：tauri.conf.json · capabilities/ 权限清单 · commands/
│  ├─ web/                         #   Web SPA（无本地能力，构建期剔除 tauri 分支）
│  │  └─ src/                      #     main.ts · bootstrap.ts（注入 HttpSse/Mock Transport）· shims-host/
│  └─ gateway/                     #   密钥中转网关（Rust + axum，Web 端 Key 加密托管 + /v1/chat SSE 透传）
│
├─ crates/                         # ── Rust 复用核心（独立 crate，可被任何 Rust 项目复用）──
│  ├─ local-seed-types/            #   领域模型 + 错误码（零业务依赖）
│  ├─ local-seed-provider/         #   厂商适配（OpenAI 兼容 + 特化 + 连通性探测）
│  ├─ local-seed-inference/        #   本地推理（Ollama 优先，llama.cpp 规划中）
│  ├─ local-seed-rag/              #   解析 / 切片 / embedding / 检索（v0.5）
│  ├─ local-seed-store/            #   SQLite 持久化 + 迁移（含 migrate bin，pnpm db:migrate）
│  ├─ local-seed-vault/            #   凭据（OS 凭据库 / 服务端加密，明文永不出 Rust）
│  └─ local-seed-core/             #   门面 crate（re-export 以上全部，供生态应用一站式引用）
│
├─ docs/                           # PRD / 技术设计 / 开发态指南 / 环境安装教程
├─ .cargo/config.toml              # rust-lld 链接加速（dev 态）；镜像在开发者本机全局配置
├─ .github/workflows/ci.yml        # CI：typecheck → test → web 构建断言（产物禁含 @tauri-apps/api）+ cargo test
├─ .cnb.yml                        # CNB → GitHub 镜像同步流水线
├─ package.json                    # 根脚本：dev / dev:desktop / dev:web / dev:gateway / typecheck / test / db:migrate
├─ pnpm-workspace.yaml             # pnpm 包清单 + 构建脚本放行（coding-kit 等）
├─ Cargo.toml                      # cargo workspace 根（dev profile 已做开发态加速）
└─ vitest.config.ts                # 前端单测（Transport 契约测试为双端一致性的核心保障）
```

**依赖方向**：`apps/* → sdk → ui → composables → core → types`；Rust 侧 `src-tauri → local-seed-{types,provider,inference,store,vault}`。新增能力先落 crate / 共享包，再经 Transport 上浮到 UI，禁止跨层直调。

## 🧱 一句话架构

```
@local-seed/ui (Vue) → @local-seed/core (纯 TS 内核) → Transport 接口
                                             ├─ TauriTransport → Rust crates（本地推理 / 密钥 / RAG / 厂商请求）
                                             └─ HttpSseTransport → Gateway（密钥中转）→ 厂商 API
```

L3 业务内核只依赖 `Transport` 接口：桌面端走 `TauriTransport`（invoke + 事件流），Web 端走 `HttpSseTransport`（fetch + SSE）或无 Gateway 时降级 `MockTransport`。业务组件完全不感知双端差异。

## 🚫 四条不可破的约束

1. 前端**不直连**厂商 API（一律经 Transport）
2. 前端**不持有**明文密钥（桌面端在 OS 凭据库，IPC 无任何「读明文 Key」命令；Web 端在 Gateway 加密落库）
3. 本地模型 / 文件能力由**运行时探测**决定，Web 端不渲染、不打包（CI 断言产物无 `@tauri-apps/api`）
4. Rust `commands` 层只做校验与转发，业务在 `services`

## ✅ 已拍板的默认选型

1. Gateway：Rust + axum，复用 `local-seed-provider`
2. 本地推理：MVP 仅 Ollama，v0.5 再加 llama.cpp
3. 向量库：SQLite + `sqlite-vec`（RAG 在 v0.5）
4. Web 端不开放自带 Key 直连厂商，统一走 Gateway

## 🚀 本地启动

需要 Node 22+、pnpm 12+。桌面端与 Gateway 另需 Rust 1.82+ 与对应平台 C 工具链；Windows 请先按 [docs/Windows开发环境安装教程.md](docs/Windows开发环境安装教程.md) 安装 MSVC、rustup 与工具链。

```bash
pnpm i
pnpm test           # 前端单测（含 Transport 契约测试）
pnpm dev:web        # 网页端  http://127.0.0.1:8848   默认 MockTransport，不暴露本地模型入口
pnpm dev:desktop    # 桌面端  Vite 8848 + Tauri 窗口（改 Rust 代码自动重编译重启）
pnpm dev:gateway    # 网关    http://127.0.0.1:9873
pnpm db:migrate     # 初始化/迁移本地 SQLite
cargo test --workspace   # Rust 单测
```

当前处于 **M0 骨架**：Transport 契约、双端空壳、模拟流式对话、厂商掩码写入、SQLite 会话表、Gateway 健康检查已落地。真实厂商 SSE 与 Ollama 多轮对话按 M1 / M3 继续推进。

## 🧩 生态应用怎么接

生态应用只消费 `@local-seed/sdk`：`createSeedApp({ transport, appName, plugins })` 一行起壳（路由、能力裁剪、运行态注入全自动），界面用 `@local-seed/ui` 组件拼装；纯 Rust 侧复用则 `cargo add local-seed-core`。新应用**只写业务界面，不重复造轮子**。

## 🗺️ 建议起步顺序

M0 仓库骨架 + `local-seed-types` + `Transport` 定稿 → 打通最小链路（Vue → invoke → Rust → 厂商 SSE → emit → 渲染）→ 横向扩 Provider → 纵向扩 RAG。

> （注：部分内容由豆包 AI 生成）
