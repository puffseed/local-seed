# 📌 LocalSeed 技术设计文档

| 项目 | 内容 |
|---|---|
| 项目 | LocalSeed / `local-seed` |
| 版本 | v1.0 |
| 技术栈 | Tauri 2 · Vue 3.5 · Vite 6 · TypeScript 5 · SCSS · Rust 1.82+ · SQLite |
| 关联文档 | 《产品需求文档 PRD.md》 |

---

## 📌 1. 设计目标与原则

**四个必须满足的架构级目标**

| 目标 | 落地约束 |
|---|---|
| **一套内核，双端运行** | 业务逻辑（会话、消息、RAG 编排、参数计算）全部在 `@local-seed/core`（纯 TS，无 DOM、无 IO），桌面端与 Web 端各自注入不同 `Transport` 实现 |
| **密钥不可达前端** | 桌面端：密钥仅存在于 Rust 进程内存 + OS 凭据库；前端可调用的 IPC 中没有任何"读取明文密钥"的命令。Web 端：密钥仅存在于 Gateway |
| **能力可裁剪** | 编译期（`VITE_RUNTIME`）+ 运行期（`invoke('probe_capabilities')`）双重判定，禁止仅 UI 隐藏 |
| **能力可复用** | Rust 侧能力以 crate 发布；前端能力以 npm 包发布；上层应用通过"引用 + 注册"扩展，不 fork |

**五条架构纪律（Code Review 拒绝项）**

1. 前端不得直接 `fetch` 任何大模型厂商接口（必须经 Transport）
2. 前端不得持有明文 API Key、不得把 Key 写入 localStorage / IndexedDB / Pinia 持久化
3. Rust `commands` 层禁止写业务逻辑，只做参数校验 + 转发 `services`
4. WebView 中禁止执行超过 16ms 的同步计算（大文件解析、embedding、切片一律在 Rust / Worker）
5. 禁止使用 Chromium 独有 API（如 `showOpenFilePicker` 之外的私有 API、`chrome.*`），统一走 Tauri Dialog 插件或标准 Web API

---

## 📌 2. 总体架构

### 📌 2.1 分层视图

```
L5  应用层
    知识助手 / 多模型对比台 / 合同审查助手 …（生态应用各自实现业务 UI）
    └─ 只消费 @local-seed/sdk，不直接碰 IPC
         │
L4  表现层
    @local-seed/ui（Vue 组件）+ @local-seed/composables（组合式 API）
    ChatBubble / ModelPicker / ApiKeyForm / RagDocList / StreamRenderer
         │
L3  业务内核   @local-seed/core（纯 TS，零 DOM、零 IO）
    SessionStore · MessageStore · PromptBuilder · ContextTrimmer
    RagOrchestrator · ProviderRegistry · StreamPipe
         │
         ├─ 唯一运行时耦合点：依赖注入 Transport 接口
         ▼
L2  传输适配
    TauriTransport（invoke + listen）  │  HttpSseTransport（fetch + SSE）  │  MockTransport（测试）
         │                                      │
L1  运行时（桌面端）                     L1  运行时（Web 端）
    Rust 后端（本地进程）                   Gateway（axum 服务）
    · local-seed-provider   厂商适配        · local-seed-provider  复用
    · local-seed-inference  本地推理        · local-seed-rag       复用
    · local-seed-rag        解析/切片/检索  · local-seed-vault     服务端主密钥
    · local-seed-vault      系统凭据库      · /v1/chat  /v1/embed  /v1/rag
         │                                      │
L0  外部依赖
    Ollama / llama.cpp / 本地文件           各厂商 API（OpenAI / DeepSeek / 通义 / 智谱 …）
    SQLite + sqlite-vec                     Postgres 或 SQLite + 向量
```

**关键点：L3 内核通过 `Transport` 接口与运行时解耦**。同一份 `ChatEngine.streamChat()` 在桌面端走 `TauriTransport`（invoke + event），在 Web 端走 `HttpSseTransport`（fetch + ReadableStream）。业务组件完全不感知差异。

### 📌 2.2 Transport 接口（架构基石）

```ts
// packages/core/src/transport.ts
export type RuntimeKind = 'tauri' | 'web' | 'mock'

export interface Transport {
  readonly runtime: RuntimeKind
  /** 探测当前运行时实际具备的能力，UI 依据此结果渲染 */
  probe(): Promise<Capabilities>
  /** 发起流式对话，返回可取消句柄 */
  streamChat(req: ChatRequest, sink: StreamSink): Promise<StreamHandle>
  /** 非流式能力（模型列表、连通性检测、embedding） */
  invoke<K extends keyof CommandMap>(cmd: K, args: CommandMap[K]['args']): Promise<CommandMap[K]['result']>
  /** 订阅后端主动事件（下载进度、模型状态、更新提示） */
  on<E extends keyof EventMap>(event: E, cb: (payload: EventMap[E]) => void): Unsubscribe
}

export interface Capabilities {
  localInference: boolean   // 是否支持本地模型
  localFs: boolean          // 是否可读本地文件
  keyVault: 'os' | 'gateway' | 'none'
  tray: boolean
  globalShortcut: boolean
  autoUpdate: boolean
  offlineMode: boolean
}
```

Web 端的 `probe()` 恒定返回 `localInference:false, localFs:false, keyVault:'gateway'`，因此 UI 天然不渲染本地模型入口——**能力由运行时上报，而非硬编码判断**。

---

## 📌 3. 仓库结构

```
local-seed/
├─ package.json                     # pnpm workspace root
├─ pnpm-workspace.yaml
├─ Cargo.toml                       # cargo workspace root
├─ rust-toolchain.toml              # 锁定 Rust 版本
├─ turbo.json                       # 任务编排（build/test/lint）
│
├─ packages/                        # 前端共享包
│  ├─ types/                        # @local-seed/types  纯类型，零依赖
│  │   └─ src/{provider,chat,rag,ipc,error}.ts
│  ├─ core/                         # @local-seed/core   业务内核（纯 TS）
│  │   └─ src/
│  │      ├─ transport/{interface,tauri,http-sse,mock}.ts
│  │      ├─ engine/{chat-engine,stream-pipe,context-trimmer}.ts
│  │      ├─ store/{session,message,model,settings}.ts   # 基于 zustand vanilla，框架无关
│  │      ├─ provider/{registry,adapter-factory,model-catalog}.ts
│  │      └─ rag/{orchestrator,chunker}.ts
│  ├─ composables/                  # @local-seed/composables  Vue 组合式 API（依赖 core）
│  │   └─ src/{useChat,useModels,useProviders,useRag,useCapabilities}.ts
│  ├─ ui/                           # @local-seed/ui   Vue 组件（依赖 composables）
│  │   └─ src/{chat,provider,rag,settings,common}/…
│  └─ sdk/                          # @local-seed/sdk  对外唯一入口（re-export + createApp 工厂）
│      └─ src/index.ts
│
├─ apps/
│  ├─ desktop/                      # Tauri 2 应用
│  │  ├─ src/                       # Vue 前端
│  │  │  ├─ main.ts
│  │  │  ├─ App.vue
│  │  │  ├─ views/{Chat,Knowledge,Models,Providers,Settings}.vue
│  │  │  └─ bootstrap.ts            # 注入 TauriTransport
│  │  ├─ vite.config.ts
│  │  └─ src-tauri/
│  │     ├─ Cargo.toml              # 依赖本地 crates
│  │     ├─ tauri.conf.json
│  │     ├─ capabilities/default.json
│  │     └─ src/{main.rs,lib.rs,commands/,state.rs}
│  ├─ web/                          # Web SPA
│  │  ├─ src/{main.ts,bootstrap.ts,views/…}
│  │  └─ vite.config.ts
│  └─ gateway/                      # 密钥中转服务（axum）
│     └─ src/{main.rs,routes/,middleware/,store/}
│
├─ crates/                          # Rust 复用核心
│  ├─ local-seed-types/                   # 领域模型 + 错误码（零业务依赖）
│  ├─ local-seed-provider/                # 厂商适配（OpenAI 兼容 + 特化）
│  ├─ local-seed-inference/               # 本地推理（Ollama 客户端 / llama.cpp 绑定）
│  ├─ local-seed-rag/                     # 解析、切片、embedding、检索
│  ├─ local-seed-store/                   # SQLite 持久化 + 迁移
│  ├─ local-seed-vault/                   # 凭据（keyring / 服务端加密）
│  └─ local-seed-core/                    # 门面 crate，re-export 以上全部
│
├─ examples/                        # 示例应用（验证底座可用性）
│  ├─ knowledge-assistant/
│  └─ model-compare/
├─ docs/                            # PRD / 技术文档 / 接入指南
└─ tooling/                         # 脚手架 CLI、脚本
```

> **为什么 Rust 侧要独立 crates 而不是全塞 `src-tauri/src`**：后续生态应用可能只需要 `local-seed-provider`（比如一个纯 CLI 工具），不需要整个桌面壳。拆包后 `cargo add local-seed-provider` 即可复用，这是"底座"价值的核心。

---

## 📌 4. 核心模块设计

### 📌 4.1 Provider 抽象（多厂商接入）

**设计要点：以 OpenAI Chat Completions 协议为"标准协议"，厂商差异用适配器吸收。**

```ts
// packages/types/src/provider.ts
export type ProviderKind =
  | 'openai' | 'azure-openai' | 'deepseek' | 'qwen' | 'zhipu'
  | 'moonshot' | 'volcengine' | 'ollama-remote'
  | 'openai-compatible'          // 万能兜底
  | 'local-ollama' | 'local-llama' // 本地，Web 端不出现

export interface ProviderConfig {
  id: string                    // uuid
  kind: ProviderKind
  label: string                 // 用户自定义显示名
  baseUrl?: string              // 自定义端点（openai-compatible 必填）
  authMode: 'bearer' | 'api-key-header' | 'azure' | 'none'
  extraHeaders?: Record<string, string>
  models: ModelEntry[]
  enabled: boolean
  createdAt: number
}

export interface ModelEntry {
  id: string                    // 传给 API 的 model 字段
  displayName: string
  caps: ('chat' | 'vision' | 'embedding' | 'reasoning' | 'tool')[]
  contextWindow?: number
  maxOutput?: number
  pricePerMTok?: { input: number; output: number }
}
```

**Rust 侧抽象**

```rust
// crates/local-seed-provider/src/lib.rs
#[async_trait]
pub trait ChatProvider: Send + Sync {
    fn kind(&self) -> ProviderKind;
    /// 流式对话；通过回调逐块抛出，返回时表示结束
    async fn stream_chat(
        &self,
        req: ChatRequest,
        sink: &mut dyn ChunkSink,
    ) -> Result<ChatUsage, ProviderError>;
    async fn list_models(&self) -> Result<Vec<ModelEntry>, ProviderError>;
    async fn embed(&self, req: EmbedRequest) -> Result<Vec<Vec<f32>>, ProviderError>;
    /// 连通性探测：最小请求 + 耗时
    async fn probe(&self) -> Result<ProbeReport, ProviderError>;
}

pub trait ChunkSink: Send {
    fn delta(&mut self, text: &str);
    fn reasoning(&mut self, text: &str) {}   // 思维链，默认忽略
    fn tool_call(&mut self, call: &ToolCall) {}
}
```

由 `ProviderRegistry` 按 `ProviderKind` 工厂构造具体实现：

| Kind | 实现要点 |
|---|---|
| `openai` / `deepseek` / `moonshot` / `openai-compatible` | 走 `OpenAiCompatProvider`，仅 baseUrl + 少量字段映射差异 |
| `qwen`（DashScope） | 兼容模式走 OpenAI 端点；原生模式处理 `input/output` 结构 + `enable_search` |
| `zhipu` | 兼容模式；注意 `glm-4v` 视觉消息格式 |
| `volcengine`（方舟） | endpoint-id 作为 model；签名走 API Key header |
| `azure-openai` | `api-key` header + deployment 路径 + `api-version` query |
| `local-ollama` | Ollama `/api/chat`（NDJSON 流），字段 `message.content` |

> **实现建议**：先把 `OpenAiCompatProvider` 做扎实，能覆盖 70% 厂商；特化 Provider 只在协议确实不兼容时新增，避免维护 N 份重复代码。

**SSE 解析统一实现**（Rust 与 TS 各一份，逻辑一致）：

```
逐行读取 → 跳过空行与 ": " 注释行 → 截去 "data: " 前缀
  → 若为 "[DONE]" 结束
  → serde_json 解析 → 提取 choices[0].delta.content / reasoning_content / tool_calls
  → 通过 sink 抛给上层
异常兜底：单块 JSON 解析失败仅记录并跳过，不中断整个流；连续失败 > 5 次判定流异常
```

### 📌 4.2 IPC 协议（Tauri 前后端契约）

**命名规范**：命令 `domain_action` 蛇形；事件 `domain:event` 冒号分隔；错误码 `LS-<DOMAIN>-<NUM>`。

#### 📌 命令表（节选，完整版随代码生成）

| 命令 | 入参 | 返回 | 说明 |
|---|---|---|---|
| `probe_capabilities` | – | `Capabilities` | 启动时调用，驱动 UI 裁剪 |
| `provider_list` | – | `ProviderView[]` | 返回配置，**密钥字段为掩码** |
| `provider_upsert` | `ProviderInput` | `ProviderView` | 新增/更新；`apiKey` 为一次性写入，不回传 |
| `provider_delete` | `{id}` | `void` | 同时清除凭据 |
| `provider_probe` | `{id}` | `ProbeReport` | 连通性检测 |
| `model_list` | `{providerId?}` | `ModelEntry[]` | 含远程拉取结果缓存 |
| `chat_start` | `{sessionId, providerId, model, messages, opts}` | `{streamId}` | 立即返回，流走事件 |
| `chat_abort` | `{streamId}` | `void` | 真正中断后端请求 |
| `chat_regenerate` | `{sessionId, messageId}` | `{streamId}` | 基于历史重发 |
| `session_list/get/upsert/delete` | … | … | 会话 CRUD |
| `message_list` | `{sessionId, cursor, limit}` | `{items, nextCursor}` | 分页，避免全量加载 |
| `local_models_scan` | – | `LocalModel[]` | 扫描模型目录 |
| `local_model_pull` | `{name, source}` | `{taskId}` | 下载，进度走事件 |
| `local_model_remove` | `{name}` | `void` | |
| `local_runtime_status` | – | `RuntimeStatus` | 引擎在线/加载中/显存占用 |
| `rag_doc_import` | `{paths[] \| url, kbId}` | `{taskId}` | 异步解析，进度走事件 |
| `rag_search` | `{kbId, query, topK}` | `Hit[]` | |
| `rag_kb_list/upsert/delete` | … | … | |
| `settings_get/set` | `{key, value?}` | `any` | 非敏感设置 |
| `vault_key_set` | `{providerId, key}` | `{masked}` | 写凭据，仅返回掩码 |
| `vault_key_test` | `{providerId}` | `{ok, latencyMs}` | |
| `offline_mode_set` | `{enabled}` | `void` | 硬离线开关 |

> **注意**：表中没有任何 `vault_key_get`。前端永远无法取出明文密钥——这是硬约束，也是与 Electron 方案的关键差异。

#### 📌 事件表

| 事件 | Payload | 说明 |
|---|---|---|
| `chat:delta` | `{streamId, text, index}` | 逐块文本 |
| `chat:reasoning` | `{streamId, text}` | 思维链（可选渲染） |
| `chat:tool_call` | `{streamId, id, name, args}` | 工具调用 |
| `chat:usage` | `{streamId, promptTokens, completionTokens, cost?}` | 结束时的用量 |
| `chat:done` | `{streamId, finishReason}` | 正常结束 |
| `chat:error` | `{streamId, code, message, retryable}` | 异常结束 |
| `task:progress` | `{taskId, kind, current, total, phase}` | 下载/解析进度 |
| `local:status` | `RuntimeStatus` | 推理引擎状态变化 |
| `update:available` | `{version, notes}` | 自动更新 |

#### 📌 错误码体系

```ts
// packages/types/src/error.ts
export const ErrorCode = {
  AUTH_INVALID_KEY:      'LS-AUTH-001', // Key 无效/过期
  AUTH_INSUFFICIENT:     'LS-AUTH-002', // 额度不足
  NET_UNREACHABLE:       'LS-NET-001',  // 网络不可达
  NET_TIMEOUT:           'LS-NET-002',
  NET_OFFLINE_MODE:      'LS-NET-003',  // 硬离线模式下被拦截
  MODEL_NOT_FOUND:       'LS-MODEL-001',
  MODEL_OVERLOADED:      'LS-MODEL-002',// 本地显存不足
  CTX_TOO_LONG:          'LS-CTX-001',
  RAG_PARSE_FAILED:      'LS-RAG-001',
  VAULT_UNAVAILABLE:     'LS-VAULT-001',// 系统凭据库不可用
  PROVIDER_UNSUPPORTED:  'LS-PROVIDER-001',
} as const
```

前端统一拦截：`ErrorCode → i18n 文案 + 处理建议（如"去设置页重新填写 Key"）`，禁止直接抛出原始报错给用户。

### 📌 4.3 密钥安全模型（本项目最关键设计）

#### 📌 桌面端链路

```
用户输入 Key
  → Vue: invoke('vault_key_set', {providerId, key})
  → Rust commands::vault_key_set → local_seed_vault::set(providerId, key)
      → keyring::Entry::new("local-seed", providerId)?.set_password(key)
  → 返回 masked（"sk-…" + 后4位）

发起对话
  → Vue: invoke('chat_start', {providerId, model, messages})   // 无 key 字段
  → Rust: local_seed_vault::get(providerId) → 内存中组装 Authorization
  → local_seed_provider::stream_chat(...) → emit("chat:delta")
```

**安全细节**

- 凭据存储：`keyring` crate（Windows Credential Manager / macOS Keychain / Linux Secret Service）
- Linux 无 Secret Service 时降级为**加密文件**（`age` 或 `chacha20poly1305` + 机器绑定密钥），并在 UI 明确提示风险等级
- Key 只在请求构造瞬间存在于 Rust 堆内存，用后 `zeroize` 清零
- 日志脱敏：`tracing` 层实现 `RedactKey` visitor，命中 `sk-`/`Bearer ` 模式替换为 `***`
- IPC 层全局中间件：任何 `Result` 序列化前扫描并屏蔽疑似密钥字符串（防误返回）

#### 📌 Web 端链路

```
浏览器
  → POST /v1/keys {providerId, apiKey}          // TLS
  → Gateway: 用主密钥（LOCAL_SEED_MASTER_KEY，来自环境变量/KMS）AES-256-GCM 加密
  → 存库（user_id, provider_id, ciphertext, nonce, key_version）
  → 返回 masked

对话
  → POST /v1/chat {providerId, model, messages} + 会话 Cookie/JWT
  → Gateway: 解密 → 转发厂商 → SSE 透传（标准 data: 帧，前端用 fetch+ReadableStream 解析）
```

Gateway 附加要求：请求体大小限制、单用户 QPS 限流、`/v1/keys` 强制二次确认（避免误覆盖）、审计日志只记录 provider/耗时/状态码与 token 数。

#### 📌 Capability 配置（桌面端）

```json
// apps/desktop/src-tauri/capabilities/default.json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "windows": ["main", "chat-*"],
  "permissions": [
    "core:default",
    "core:event:default",
    "core:window:allow-start-dragging",
    "dialog:allow-open",
    "dialog:allow-save",
    "fs:allow-appdata-read-recursive",
    "fs:allow-appdata-write-recursive",
    { "identifier": "fs:scope", "allow": ["$APPDATA/**", "$DOCUMENT/LocalSeed/**"] },
    "store:default",
    "global-shortcut:allow-register",
    "global-shortcut:allow-unregister",
    "updater:default",
    "notification:default",
    "opener:allow-open-url"
  ]
}
```

> **不授予** `shell:allow-execute`、`fs:allow-read-text-file`（全盘）、`http:allow-fetch` 任意域名。所有出网走 Rust `local-seed-provider`（reqwest），并在 `services` 层做域名白名单校验：仅允许 `provider.baseUrl` 的 host 加上内置厂商 host 列表。

### 📌 4.4 本地推理集成

**双后端策略**

```rust
// crates/local-seed-inference/src/lib.rs
#[async_trait]
pub trait LocalEngine: Send + Sync {
    async fn status(&self) -> EngineStatus;                        // Online/Offline/Loading{model}
    async fn list_models(&self) -> Result<Vec<LocalModel>>;
    async fn stream_chat(&self, req: ChatRequest, sink: &mut dyn ChunkSink) -> Result<()>;
    async fn pull(&self, name: &str, progress: ProgressFn) -> Result<()>;
    async fn remove(&self, name: &str) -> Result<()>;
    async fn embed(&self, model: &str, texts: &[String]) -> Result<Vec<Vec<f32>>>;
}
```

| 后端 | 阶段 | 实现 |
|---|---|---|
| `OllamaEngine` | MVP | HTTP 客户端：`/api/tags` 列模型、`/api/chat` NDJSON 流、`/api/pull` 拉取、`/api/embed` 嵌入、`/api/ps` 运行态 |
| `LlamaCppEngine` | v0.5 | `llama-cpp-2` crate 绑定；模型路径来自本地目录；线程数/GPU layers 可配；显存不足时回退 CPU 并提示 |

**并发保护**：`Arc<tokio::sync::Semaphore>` 限制本地推理并发 = 1（在 settings 可调），排队时前端显示"等待模型空闲"。

**硬离线模式**：在 `local-seed-provider` 的 HTTP 客户端外层加 `OfflineGuard` 中间件，检查全局 `AtomicBool`，为 true 时所有出网请求直接返回 `NET_OFFLINE_MODE`。

### 📌 4.5 RAG 管线

```
导入 → 解析 → 清洗 → 切片 → 向量化 → 入库 → 检索 → 重排 → 拼装 Prompt
```

| 阶段 | 实现 | 备注 |
|---|---|---|
| 解析 | PDF: `pdfium-render` / `lopdf`；DOCX: `docx-rs`；MD/TXT: 直读；HTML: `scraper`；XLSX: `calamine` | 扫描版 PDF 走 OCR（v0.5，`tesseract` 或云 OCR 可选） |
| 清洗 | 去页眉页脚重复行、合并断行、保留标题层级标记 `#` | 纯规则，无模型 |
| 切片 | 按标题层级递归切，超长段落按 token 二分；`chunk_size=512, overlap=64` 默认 | token 用 `tiktoken-rs`（cl100k 近似） |
| 向量化 | 在线：厂商 embedding API；离线：本地 embedding 模型（默认 `bge-small-zh-v1.5`，512 维） | 维度不一致的库版本隔离 |
| 存储 | SQLite + `sqlite-vec` 扩展（vec0 虚拟表） | 单一 db 文件，便于备份/迁移 |
| 检索 | 向量 topK=20 → 可选 BM25 融合（RRF） → 可选重排 topN=5 | MVP 仅向量 |
| 拼装 | system 中注入检索片段，带 `[1][2]` 标号，要求模型引用标号 | 前端把标号渲染为可点击来源 |

**增量与失效**：文档按 `(path, mtime, size, hash)` 判定变更；变更则删旧 chunk 重切。删除知识库即 `DROP` 虚拟表。

### 📌 4.6 数据模型（SQLite）

```sql
-- 会话
CREATE TABLE session (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  provider_id TEXT, model_id TEXT,
  kb_ids TEXT,                      -- JSON 数组
  system_prompt TEXT,
  params TEXT,                      -- JSON: temperature/max_tokens/top_p
  parent_id TEXT,                   -- 会话分支
  pinned INTEGER DEFAULT 0,
  created_at INTEGER, updated_at INTEGER
);
CREATE INDEX idx_session_updated ON session(updated_at DESC);

-- 消息
CREATE TABLE message (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES session(id) ON DELETE CASCADE,
  parent_id TEXT,                   -- 分支树
  role TEXT NOT NULL,               -- system/user/assistant/tool
  content TEXT NOT NULL,
  reasoning TEXT,
  attachments TEXT,                 -- JSON: [{type,path,mime}]
  citations TEXT,                   -- JSON: RAG 命中
  usage TEXT,                       -- JSON: {prompt,completion,cost}
  status TEXT DEFAULT 'ok',         -- ok/streaming/aborted/error
  created_at INTEGER
);
CREATE INDEX idx_message_session ON message(session_id, created_at);

-- 厂商配置（不含密钥）
CREATE TABLE provider (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, label TEXT,
  base_url TEXT, auth_mode TEXT, extra TEXT, enabled INTEGER, created_at INTEGER
);
CREATE TABLE model_entry (
  provider_id TEXT NOT NULL, model_id TEXT NOT NULL,
  display_name TEXT, caps TEXT, ctx_window INTEGER, max_output INTEGER,
  price TEXT, PRIMARY KEY(provider_id, model_id)
);

-- 知识库
CREATE TABLE kb (id TEXT PRIMARY KEY, name TEXT, embed_model TEXT, dim INTEGER, created_at INTEGER);
CREATE TABLE kb_doc (
  id TEXT PRIMARY KEY, kb_id TEXT, path TEXT, title TEXT,
  mtime INTEGER, size INTEGER, hash TEXT, status TEXT, error TEXT
);
CREATE TABLE kb_chunk (
  id TEXT PRIMARY KEY, doc_id TEXT, kb_id TEXT, ord INTEGER,
  text TEXT, page INTEGER, heading TEXT
);
CREATE VIRTUAL TABLE kb_vec USING vec0(chunk_id TEXT PRIMARY KEY, embedding FLOAT[512]);

-- 设置与审计
CREATE TABLE setting (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, kind TEXT, detail TEXT);
```

- 启用 `PRAGMA journal_mode=WAL; synchronous=NORMAL; foreign_keys=ON`
- 迁移：`local-seed-store/src/migrations/` 下按版本号顺序 SQL，`PRAGMA user_version` 追踪，启动时自动升级（前先备份 db 副本）

---

## 📌 5. 前端工程设计

### 📌 5.1 技术选型

| 项 | 选择 | 理由 |
|---|---|---|
| 框架 | Vue 3.5（`<script setup>` + TS） | 团队熟悉、生态成熟、SFC 组织清晰 |
| 构建 | Vite 6 | Tauri 官方首选，HMR 快 |
| 状态 | Zustand vanilla（在 `core` 内，框架无关）+ Vue 适配 | 内核不依赖 Vue，Web/未来其他框架可复用 |
| 路由 | Vue Router 4（`createWebHashHistory`，避免 Tauri 协议路径问题） | |
| UI 基础 | Naive UI（按需引入） | 体积可控、TS 友好 |
| 样式 | **SCSS**（SFC `scoped` 样式，BEM 命名）+ Tailwind CSS 4（仅布局与原子类） | 组件级样式可控、可复用，主题可配置；原子类只处理布局，避免与样式表职责重叠 |
| Markdown | `markdown-it` + `shiki` + `katex` + `mermaid` | 按需异步加载高亮语言 |
| 虚拟列表 | `vue-virtual-scroller` | 长会话必备 |
| 图标 | `@iconify/vue`（按需） | |
| i18n | `vue-i18n` 9 | 中/英 |
| 测试 | Vitest（单元）+ Playwright（E2E） | |

**SCSS 使用约定（团队规范，Code Review 检查项）**

| 项 | 约定 |
|---|---|
| 编译器 | `sass-embedded`（比纯 JS 版快数倍），由 Vite 直接加载，无需额外 loader |
| 目录 | `src/styles/_tokens.scss`（编译期常量：断点、层级、缓动）、`_mixins.scss`（媒体查询、文本截断、滚动条）、`_reset.scss`；业务样式一律写在 SFC 的 scoped SCSS 样式块内（`lang="scss" scoped`） |
| 变量分工 | **运行时主题色用 CSS 自定义属性**（`--local-seed-color-primary` 等，支持换肤）；**SCSS 变量只做编译期常量**（断点、z-index 层级、动画时长），不要用 SCSS 变量承载主题色 |
| 导入语法 | 统一 `@use` / `@forward`，禁用已废弃的 `@import`；公共变量通过 Vite 注入，避免每个文件重复写 |
| 嵌套 | 最多 3 层，禁止超过；采用 BEM（`&__element` / `&--modifier`），不做"标签选择器层层嵌套" |
| 与 Tailwind 分工 | Tailwind 只负责布局与间距（flex/grid/gap/padding）；颜色、字号、圆角、阴影、动效一律走 SCSS + CSS 变量，防止两套体系互相覆盖 |
| 三方组件覆盖 | 覆盖 Naive UI 等组件内部样式用 `:deep()`，并限定在组件根类下，禁止全局裸选择器 |
| 体积控制 | 不引入完整 CSS 框架；mixin 按需 `@use`；生产构建开启 `css.devSourcemap: false` |

Vite 侧最小配置：

```ts
// vite.config.ts
css: {
  preprocessorOptions: {
    scss: {
      api: 'modern-compiler',
      additionalData: `@use "@/styles/_tokens.scss" as *;`,
    },
  },
}
```

> 注意：`additionalData` 注入的是纯变量/mixin 文件，**不得包含任何实际 CSS 输出规则**，否则每个组件都会重复打包一份。

### 📌 5.2 关键实现细节

**流式渲染节流**（必须做，否则 WKWebView 卡顿）

```ts
// packages/core/src/engine/stream-pipe.ts
// 后端可能 50+ chunk/s，直接 per-chunk 触发 Vue 更新会掉帧
class StreamPipe {
  private buf = ''
  private raf = 0
  push(text: string) {
    this.buf += text
    if (this.raf) return
    this.raf = requestAnimationFrame(() => {
      this.raf = 0
      const out = this.buf; this.buf = ''
      this.emit(out)          // 每帧最多提交一次
    })
  }
  flush() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.emit(this.buf); this.buf = '' }
}
```

**上下文裁剪**

```ts
// 预算 = contextWindow - maxOutput - systemTokens - safetyMargin(256)
// 策略：保留 system + 最近 K 轮完整消息；超出预算的早期消息做"折叠摘要占位"（v0.5 接入 LLM 摘要）
// 附件与 RAG 片段单独计费，超限优先裁剪 RAG 片段数量
```

**会话消息增量加载**：首屏只取最近 50 条，向上滚动分页（cursor = `created_at`）。

**i18n 与错误映射**：所有 UI 文案走 key；`ErrorCode → { title, hint, action }`。

### 📌 5.3 双端差异的工程化处理

```ts
// packages/sdk/src/createApp.ts
export function createApp(options: { transport: Transport; appName: string; features?: Feature[] }) {
  // 依据 transport.runtime 与 probe() 结果，注册可用功能模块
  // 每个 feature 自带 route / nav item / component，未注册则不渲染
}

// apps/web/src/bootstrap.ts
createApp({
  transport: new HttpSseTransport({ baseUrl: import.meta.env.VITE_GATEWAY_URL }),
  features: [chatFeature, ragRemoteFeature, providerKeyFeature], // 无 local 相关
})

// apps/desktop/src/bootstrap.ts
createApp({
  transport: new TauriTransport(invoke, listen),
  features: [chatFeature, ragLocalFeature, localModelFeature, providerKeyFeature, trayFeature],
})
```

**构建期剔除**：`apps/web/vite.config.ts` 中 `define: { __RUNTIME__: '"web"' }`，本地模型相关模块用动态 `import()` + `if (__RUNTIME__ === 'tauri')` 包裹，由 Rollup tree-shake 移除。CI 中检查 web 产物不得出现 `@tauri-apps/api` 字样。

---

## 📌 6. Gateway 设计

**技术选型**：Rust + axum 0.7 + tower 中间件 + sqlx（SQLite/Postgres 可切）+ `tower-http`（CORS、限流、请求追踪）。

| 端点 | 方法 | 说明 |
|---|---|---|
| `/v1/health` | GET | 存活探测 |
| `/v1/auth/login` | POST | 用户名密码 → JWT（复用现有账号体系可替换为 OIDC） |
| `/v1/keys` | GET/POST/DELETE | 用户密钥 CRUD（只返回掩码） |
| `/v1/providers` | GET | 可用厂商清单（服务端白名单，屏蔽 local-*） |
| `/v1/models` | GET | 模型目录 |
| `/v1/chat` | POST (SSE) | 对话流式透传 |
| `/v1/embed` | POST | 向量化 |
| `/v1/rag/docs` / `/v1/rag/search` | POST | 服务端知识库 |

**SSE 透传关键**：Gateway 用 `axum::response::sse`，把 `local_seed_provider` 的 `ChunkSink` 回调整理为 `Sse<Event>`，并注入心跳 `: ping` 每 15s 防代理断连；客户端断开时通过 `oneshot` 通知上游取消，避免厂商侧继续烧 token。

**反代注意**：需关闭 Nginx 缓冲（`proxy_buffering off`）、提高 `proxy_read_timeout`，否则流式会被攒包。

---

## 📌 7. 构建、发布与质量

### 📌 7.1 本地开发

```bash
pnpm i                                   # 安装前端全部 workspace
pnpm dev:desktop                         # tauri dev（Vite 8848 + Rust 热重启）
pnpm dev:web                             # 仅 Web SPA，:8848
pnpm dev:gateway                         # cargo run -p gateway
pnpm db:migrate                          # 本地初始化 SQLite
pnpm test / pnpm test:e2e
cargo test --workspace
```

### 📌 7.2 打包

| 平台 | 产物 | 要点 |
|---|---|---|
| Windows | `.msi` + NSIS `.exe` | 需 WebView2 bootstrapper（Win10 旧版兼容）；内嵌 VC++ 运行时 |
| macOS | `.dmg`（universal） | Hardened Runtime + 公证（notarize）；需 Universal 编译 `aarch64-apple-darwin` + `x86_64-apple-darwin` |
| Linux | `.deb` + `.AppImage` | 依赖 `libwebkit2gtk-4.1`；避免打包 `libssl` 冲突 |

**体积控制手段**（目标 ≤ 20MB）：`strip` + `lto="fat"` + `codegen-units=1` + `opt-level="z"`；前端 gzip 后主包 ≤ 500KB；shiki 语言包按需加载；图标只打用到的尺寸。

**自动更新**：`tauri-plugin-updater` + 自建静态分发（对象存储），签名公钥内置应用；更新清单分 `stable`/`beta` 通道。

### 📌 7.3 测试策略

| 层级 | 手段 | 覆盖重点 |
|---|---|---|
| Rust 单元 | `cargo test` | SSE 解析、切片算法、Provider 字段映射、错误码映射 |
| Rust 集成 | `wiremock` 模拟厂商 | 流式中断、超时、4xx/5xx、异常分块 |
| 前端单元 | Vitest | StreamPipe 节流、ContextTrimmer 预算、Transport 契约测试（同一套用例跑三个 Transport） |
| E2E | Playwright（Web）+ tauri-driver（桌面冒烟） | 配置 Key → 对话 → 停止 → 重生成 → 导入文档 → 检索命中 |
| 兼容矩阵 | Win10/Win11/macOS14/macOS15/Ubuntu22 | 首屏、长列表、Markdown/公式/Mermaid 渲染一致 |
| 安全 | 自动化脚本 | 断言 web 产物无 tauri 引用；断言 IPC 返回值无密钥；断言硬离线时无网络请求 |

**Transport 契约测试**是核心手段：同一个 `ChatEngine` 用例集，分别注入 `TauriTransport`（连 mock Rust 后端）、`HttpSseTransport`（连 mock Gateway）、`MockTransport`，保证双端行为一致。

### 📌 7.4 CI/CD

```
PR → lint(eslint+rustfmt+clippy -D warnings) → typecheck → unit → 契约测试 → web build 断言
main → 上述 + 三平台构建（矩阵） → 上传制品 → 触发 beta 通道
tag v* → 三平台签名公证 → 发布 release + updater 清单 → npm/crates 发布
```

依赖治理：`pnpm audit` / `cargo audit` 纳入 CI；`cargo-deny` 限制 License 白名单（Apache-2.0/MIT/BSD/ISC）。

---

## 📌 8. 可扩展点（供后续生态应用）

| 扩展点 | 机制 | 应用方需要做的 |
|---|---|---|
| Provider 扩展 | 实现 `ChatProvider` trait，注册到 `ProviderRegistry` | 新建 crate，`register_provider!` 宏注册 |
| UI 主题 | CSS 变量 token（`--local-seed-color-primary` 等）+ `pfsd.config.ts` | 覆写变量，无需改组件 |
| 功能模块 | `createApp({ features })`，每个 feature 提供 route/nav/组件 | 新增 feature 对象 |
| 工具调用 / MCP | `ToolRegistry` + 权限声明；MCP server 配置化接入 | 声明工具 + 权限说明 |
| 独立页面 | `@local-seed/ui` 组件 + `@local-seed/sdk` 直接组合成新应用 | 只需业务页面，底座能力开箱可用 |
| Rust 能力复用 | `local-seed-core` 门面 crate | `cargo add local-seed-core`，可做 CLI/服务端 |

**脚手架**（v1.0）：`pnpm create local-seed-app my-app` → 选择 `desktop | web | both | headless(rust)` → 生成目录 + 依赖注入代码 + 示例页面。

---

## 📌 9. 开发路线与里程碑拆解

| 阶段 | 内容 | 产出 |
|---|---|---|
| **M0（1 周）** | 仓库骨架、workspace 配置、CI、`local-seed-types`、`Transport` 接口 + Mock | 能跑 `pnpm dev` 空壳，契约测试骨架 |
| **M1（2 周）** | `OpenAiCompatProvider` + `ProviderRegistry` + `vault`（keyring）+ 流式事件链 | 桌面端可用自己 Key 完成流式对话 |
| **M2（1 周）** | 会话/消息持久化、多会话、参数面板、虚拟列表、Markdown 渲染 | 可日常使用的聊天客户端 |
| **M3（1.5 周）** | `OllamaEngine` + 本地模型扫描/拉取/状态 + 双模式切换 | 断网可用 |
| **M4（1 周）** | Gateway + `HttpSseTransport` + Web 端裁剪 | 网页端上线 |
| **M5（2 周）** | RAG 全链路（桌面本地 + Web 服务端） | 知识库可用 |
| **M6（1.5 周）** | 托盘/快捷键/自启/更新/设置中心/i18n/三平台打包签名 | 可发布 beta |
| **M7（1 周）** | 脚手架 CLI、crate 拆包发布、文档站、2 个示例应用 | v1.0 开源 |

**关键路径**：M1 的 Provider + Vault + 事件链是全部功能的地基，必须一次做对（协议定稿后再写 UI）。

---

## 📌 10. 已知风险与技术债预案

| 风险 | 表现 | 预案 |
|---|---|---|
| WebView 差异 | macOS WKWebView 下复杂滤镜/Mermaid 大图卡顿 | 建立"三端视觉回归"快照；重组件降级为静态图；mermaid 渲染放 Worker |
| Ollama 未安装 | 用户机器无 Ollama，本地入口点开即失败 | 首次使用引导 + 一键安装指引；v0.5 提供 llama.cpp 内嵌后端作为无需外部依赖的兜底 |
| 密钥库不可用 | Linux 无 Secret Service（如部分精简发行版） | 降级加密文件 + UI 明显风险提示 + 提供"仅本次会话"模式 |
| 打包签名成本 | macOS 公证需要付费账号、Windows 需 EV 证书 | MVP 可先内部分发未签名版，公开发布前补齐 |
| Crate 拆包过细 | `local-seed-*` 七个 crate 编译与发布复杂 | 先单 crate `local-seed-core` 内模块化，v1.0 前再拆；拆包时保持 re-export 兼容 |
| 厂商协议漂移 | 某厂商改字段导致流解析失败 | wiremock 快照测试 + Provider 版本化 + 快速回滚开关（可切兼容模式） |

---

## 📌 11. 附：最小可运行骨架（用于验证架构假设）

**Rust 命令骨架**

```rust
// apps/desktop/src-tauri/src/commands/chat.rs
#[tauri::command]
pub async fn chat_start(
    app: AppHandle,
    state: State<'_, AppState>,
    req: ChatStartReq,
) -> Result<ChatStartResp, LocalSeedError> {
    let provider = state.registry.build(&req.provider_id)?;      // 内部取密钥
    let stream_id = state.next_stream_id();
    let sid = stream_id.clone();
    let app2 = app.clone();

    tauri::async_runtime::spawn(async move {
        let mut sink = EmitSink::new(app2.clone(), sid.clone());
        let res = provider.stream_chat(req.into(), &mut sink).await;
        match res {
            Ok(u)  => { let _ = app2.emit("chat:usage", u); let _ = app2.emit("chat:done", Done{sid}); }
            Err(e) => { let _ = app2.emit("chat:error", e.to_ipc()); }
        }
    });

    Ok(ChatStartResp { stream_id })
}
```

**前端调用骨架**

```ts
// packages/core/src/engine/chat-engine.ts
async streamChat(sessionId: string, userText: string, onDelta: (t: string) => void) {
  const session = this.store.getSession(sessionId)
  const messages = this.prompt.build(session, userText)      // 含 system + 历史 + RAG
  const handle = await this.transport.streamChat(
    { sessionId, providerId: session.providerId, model: session.modelId, messages, opts: session.params },
    { onDelta, onDone: () => this.store.markDone(sessionId), onError: e => this.store.markError(sessionId, e) }
  )
  this.store.setAbortHandle(sessionId, handle)               // 供"停止生成"
}
```

这两段骨架验证了三个关键假设：① 密钥不出 Rust；② 流式走事件、UI 不阻塞；③ 内核只依赖 `Transport` 接口，双端复用成立。

---

## 📌 12. 下一步动作（建议顺序）

1. 确认 PRD 第 9 节四个待决事项（Gateway 语言、本地推理后端、向量库、Web 端是否允许直连）
2. 落地 M0 仓库骨架 + CI，**先把 `Transport` 接口与 `local-seed-types` 定稿**（后续所有代码都依赖它）
3. 先打通"一条最小链路"：Vue 输入 → invoke → Rust → 某厂商 SSE → emit → 渲染，此链路通即架构验证通过
4. 再横向扩展 Provider、纵向扩展 RAG

> （注：部分内容由豆包 AI 生成）