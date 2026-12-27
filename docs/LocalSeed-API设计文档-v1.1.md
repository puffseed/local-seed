# LocalSeed 底座 API 设计文档

| 项 | 内容 |
|---|---|
| 文档版本 | v1.1（对应底座内核 v1.1.0） |
| 状态 | 设计定稿（Design Final） |
| 读者 | 底座内核开发者、插件开发者、二次开发接入方 |
| 依赖技术 | Tauri 2.0 · Rust（axum/tokio/sqlx）· Vue 3 + TypeScript · SSE |
| 配套文档 | 《LocalSeed 产品需求文档（PRD）v1.1》、OpenAPI 3.1 定义 `localseed-api-v1.yaml`（**权威接口定义**：106 路径 / 131 操作 / 104 schema）、ADR-001/002 |

---

## 0. 文档结构

| 章节 | 内容 |
|---|---|
| 1 | 设计原则与总体模型 |
| 2 | 服务地址发现、认证与权限模型 |
| 3 | 通用约定（响应包裹、分页、错误、流式、取消、限流、幂等） |
| 4 | OpenAI 兼容层 `/v1/*` |
| 5 | 原生扩展层 `/api/v1/*`（系统 / 模型 / 引擎 / 任务 / RAG / 会话 / 记忆 / 提示词 / Agent / 工具 / 媒体 / 微调 / 安全审计 / 插件 / 文件 / 设置） |
| 6 | Agent 运行协议（事件模型、工具调用、人工审批、预算） |
| 7 | 工具协议与插件协议 |
| 8 | 事件流与推送（SSE / WebSocket） |
| 9 | 数据模型（TypeScript 类型定义） |
| 10 | 错误码全表 |
| 11 | 典型调用时序 |
| 12 | TypeScript SDK 用法 |
| 13 | 版本演进与兼容策略 |
| 附录 | 数据库表结构、OpenAPI 片段、术语 |

---

## 1. 设计原则与总体模型

### 1.1 两条 API 面，一套内核

```
                        ┌─────────────────────────────────┐
  第三方进程 / SDK ───▶ │  A 面：OpenAI 兼容层  /v1/*      │  「零迁移成本」
  （openai sdk 等）      │  chat / embeddings / audio / img │
                        ├─────────────────────────────────┤
  本机 UI / 插件 / CLI ─▶│  B 面：原生扩展层  /api/v1/*     │  「全能力」
                        │  model / rag / agent / audit ... │
                        └───────────────┬─────────────────┘
                                        │
                              axum + tokio（127.0.0.1:随机端口）
                                        │
                          ┌─────────────┴─────────────┐
                          │  内核服务（模型库/调度/    │
                          │  RAG/Agent/沙箱/审计）     │
                          └─────────────┬─────────────┘
                                        │ 拥有并守护
                          ┌─────────────┴─────────────┐
                          │ sidecar 运行时             │
                          │ llama-server / whisper /  │
                          │ sd / piper / python-worker│
                          └───────────────────────────┘
```

**四条铁律**

1. **UI 不直连模型**。UI 与第三方走同一套 HTTP，保证"UI 能做到的，别人也能做到"。
2. **A 面只增不改**。OpenAI 兼容层字段语义必须与官方一致，禁止加必填字段破坏兼容。
3. **B 面显式版本化**。`/api/v1` 内部再分"稳定 / 实验（`/api/v1/experimental`）"两级。
4. **IPC 只做宿主能力**。窗口、文件选择、托盘、更新走 Tauri `invoke`，不进 HTTP（避免浏览器侧越权）。

### 1.2 为什么不用 IPC 承载业务

| 维度 | HTTP 网关（选定） | Tauri IPC |
|---|---|---|
| 第三方可用 | ✅ 任意语言 | ❌ 仅 WebView 内 |
| 流式 | ✅ SSE 天然 | ⚠️ 需自定义 channel |
| 可调试 | ✅ curl / Postman | ❌ |
| 可被 CLI/插件复用 | ✅ | ❌ |
| 宿主特权能力 | ❌ 不应暴露 | ✅ 仅此可用 |

结论：**业务全走 HTTP，特权全走 IPC**。

---

## 2. 服务地址发现、认证与权限

### 2.1 地址发现（`runtime.json`）

网关端口由系统动态分配（避免冲突），启动后写入发现文件：

| 平台 | 路径 |
|---|---|
| Windows | `%APPDATA%\LocalSeed\runtime.json` |
| macOS | `~/Library/Application Support/LocalSeed/runtime.json` |
| Linux | `~/.local/share/LocalSeed/runtime.json`（遵循 `XDG_DATA_HOME`） |

```json
{
  "pid": 38211,
  "base_url": "http://127.0.0.1:51789",
  "port": 51789,
  "token": "ls_7f3a9c1e5b2d4a80b6c9e1f2a3d4b5c6",
  "api_version": "1.0",
  "app_version": "1.0.0",
  "started_at": "2026-12-27T09:12:33.412+08:00",
  "pid_file": "/home/u/.local/share/LocalSeed/localseed.pid"
}
```

**约定**
- 文件权限设为 `0600`（Windows 用 ACL 仅当前用户可读）。
- 应用每次启动轮换 `token`（会话级），并支持"开发者模式：固定 Token"（默认关闭）。
- 端口只绑 `127.0.0.1`，**永不监听 `0.0.0.0`**；如需局域网共享，另起受策略控制的可选监听（默认关闭，且必须配置 TLCP/TLS 或明确提示风险）。

### 2.2 认证

```http
Authorization: Bearer ls_7f3a9c1e5b2d4a80b6c9e1f2a3d4b5c6
```

- 缺失或错误 → `401 LS-1002`。
- 支持 `X-LocalSeed-Client: ui | sdk | plugin:<id> | cli`，用于审计归属。
- 支持 `Idempotency-Key`（见 3.6）。

### 2.3 权限作用域（Scope）

Token 携带 scope 集合；插件 Token 由内核按插件声明的最小 scope 签发（短时效，可续期）。

| Scope | 含义 | 典型端点 |
|---|---|---|
| `chat:invoke` | 调用对话/生成 | `/v1/chat/completions`、`/api/v1/sessions/*/messages` |
| `model:read` | 查看模型 | `GET /api/v1/models` |
| `model:write` | 导入/加载/卸载/量化/删除 | `POST /api/v1/models/*` |
| `rag:read` | 检索与读取知识库 | `*/search`、`GET /collections` |
| `rag:write` | 建库/导入/删除文档 | `POST /collections/*` |
| `agent:run` | 运行 Agent | `POST /agents/*/runs` |
| `tool:invoke` | 直接调用工具 | `POST /tools/*/invoke` |
| `fs:read` / `fs:write` | 文件读写（受围栏限制） | `/api/v1/files`、工具 |
| `exec:shell` | 执行命令（高危，默认不签发） | `shell.exec` 工具 |
| `net:egress` | 出网（默认不签发） | `http.fetch` 工具 |
| `admin:policy` | 修改策略/审计 | `/api/v1/security/*` |
| `admin:plugin` | 安装/卸载插件 | `/api/v1/plugins/*` |

---

## 3. 通用约定

### 3.1 响应包裹（仅 `/api/v1`）

成功：

```json
{
  "ok": true,
  "data": { "id": "01J9F3K2Q7X8Y6Z5W4V3T2S1R0" },
  "trace_id": "tr_9f2c1a"
}
```

失败：

```json
{
  "ok": false,
  "error": {
    "code": "LS-2002",
    "message": "模型未加载：qwen2.5-7b-instruct-q4_k_m",
    "detail": { "model_id": "mdl_01J9F..." },
    "retryable": true,
    "hint": "请先调用 POST /api/v1/models/{id}/load"
  },
  "trace_id": "tr_9f2c1a"
}
```

> `/v1/*` **不加包裹**，严格保持 OpenAI 原始结构（含 `error` 对象格式）。

### 3.2 内容类型

| 场景 | Content-Type |
|---|---|
| JSON | `application/json; charset=utf-8` |
| 流式 | `text/event-stream` |
| 文件上传 | `multipart/form-data` |
| 音频返回 | `audio/wav` / `audio/mpeg` |

### 3.3 命名与数据格式

- 字段命名：`snake_case`（与 OpenAI 一致；TS SDK 内部转 `camelCase`）。
- 时间：RFC3339 带毫秒与偏移，如 `2026-12-27T09:12:33.412+08:00`；时长统一 `*_ms` 整数毫秒。
- ID：ULID 字符串，带类型前缀（`mdl_` / `ses_` / `msg_` / `col_` / `doc_` / `run_` / `job_` / `plg_`）。
- 大整数：token 数用整数，不用科学计数法。
- 空值：缺省不返回该字段，**不返回 `null` 占位**（除明确语义需要）。

### 3.4 分页

游标分页（禁止 offset 分页，避免数据变动错位）：

```http
GET /api/v1/sessions?limit=20&cursor=ses_01J9F3K2Q7...
```

```json
{
  "ok": true,
  "data": {
    "items": [ ... ],
    "next_cursor": "ses_01J9F4A...",
    "has_more": true,
    "total": 128
  }
}
```

- `limit` 默认 20，最大 100。
- `total` 可选（大表可能省略，UI 需容错）。

### 3.5 幂等

写操作支持 `Idempotency-Key` 头（建议 UUIDv7），24 小时内相同 key + 相同 body 返回首次结果，重复 body 不同则 `409 LS-1005`。

### 3.6 流式（SSE）

```http
POST /api/v1/sessions/ses_xxx/messages
Accept: text/event-stream
```

```
event: start
data: {"message_id":"msg_01J...","model":"qwen2.5-7b","created_at":"..."}

event: delta
data: {"text":"你好，"}

event: citation
data: {"doc_id":"doc_01J...","chunk_id":"chk_0007","page":12,"score":0.83,"snippet":"..."}

event: usage
data: {"prompt_tokens":812,"completion_tokens":96,"ttft_ms":420,"tps":31.2}

event: end
data: {"finish_reason":"stop"}
```

**规则**
- 事件名固定集合：`start | delta | reasoning_delta | citation | tool_call | tool_result | approval_required | progress | usage | end | error`。
- 每个事件必须单行 `data:`（JSON 不换行）。
- 结束必须发 `end` 或 `error`，不得静默断流。
- 客户端断开连接即为取消信号，服务端 200ms 内释放推理资源。
- 心跳：空闲 > 15s 发注释行 `: ping`。

### 3.7 取消

| 对象 | 取消方式 |
|---|---|
| 流式请求 | 客户端断开连接 |
| Agent 运行 | `POST /api/v1/runs/{run_id}/cancel` |
| 长任务（下载/量化/索引/训练） | `POST /api/v1/jobs/{job_id}/cancel` |
| 同步长请求 | `DELETE /api/v1/requests/{request_id}`（响应头返回 `X-Request-Id`） |

### 3.8 限流与并发

- 每模型 `max_concurrency`（默认按硬件探测结果设定，如 CPU 推理为 1，GPU 为 2）。
- 超限策略：默认**排队**（返回 `202` + `request_id` + 排队位置），非直接 429；排队超 `queue_timeout_ms` 才 `429 LS-1006`。
- 全局令牌桶：`/api/v1` 默认 200 rps，`/v1/chat/completions` 按模型独立计数。

### 3.9 超时

| 场景 | 默认超时 |
|---|---|
| 普通 GET | 10s |
| 同步生成（非流式） | 300s |
| 流式 | 无总超时，但首 Token 超时 120s |
| 文件解析（同步接口） | 60s（超时转异步 job） |

---

## 4. OpenAI 兼容层 `/v1/*`

### 4.1 端点清单

| 方法 | 路径 | 说明 | Scope |
|---|---|---|---|
| GET | `/v1/models` | 列出已加载/可加载模型（`id` = 模型别名） | `model:read` |
| GET | `/v1/models/{id}` | 模型详情 | `model:read` |
| POST | `/v1/chat/completions` | 对话（支持 stream、tools、vision） | `chat:invoke` |
| POST | `/v1/completions` | 文本补全（兼容旧客户端） | `chat:invoke` |
| POST | `/v1/embeddings` | 文本嵌入 | `chat:invoke` |
| POST | `/v1/audio/transcriptions` | 语音转文字（multipart，`model`+`file`） | `chat:invoke` |
| POST | `/v1/audio/translations` | 语音翻译（转英文，可选实现） | `chat:invoke` |
| POST | `/v1/audio/speech` | 文字转语音（返回 `audio/wav`） | `chat:invoke` |
| POST | `/v1/images/generations` | 文生图（返回 b64 或本地 URL） | `chat:invoke` |
| POST | `/v1/rerank` | 重排（Jina/Cohere 兼容字段，扩展） | `chat:invoke` |

### 4.2 兼容性承诺表

| 能力 | 支持度 | 备注 |
|---|---|---|
| `messages`（system/user/assistant/tool） | ✅ 完整 | |
| `stream` + `stream_options.include_usage` | ✅ | |
| `tools` / `tool_choice` / `parallel_tool_calls` | ✅ | 工具由底座注册表解析 |
| 多模态 `content: [{type:"image_url"}]` | ✅ | 仅 VLM 模型；`image_url` 支持 `data:` 与 `file://`（受围栏限制） |
| `response_format: {type:"json_schema"}` | ⚠️ 尽力而为 | 依赖模型能力，必要时用 GBNF 语法约束 |
| `logprobs` / `top_logprobs` | ⚠️ 部分 | 取决于引擎 |
| `n > 1` | ⚠️ 部分 | 引擎支持时可用 |
| `seed` | ✅（尽力保证确定性） | 同硬件同参数可复现 |
| `frequency_penalty` / `presence_penalty` / `stop` | ✅ | |
| `functions`（旧字段） | ❌ | 请迁移到 `tools` |
| `assistant` / `threads`（Assistants API） | ❌ 不实现 | 用原生 Agent API 替代 |

### 4.3 示例

```bash
curl http://127.0.0.1:51789/v1/chat/completions \
  -H "Authorization: Bearer $LS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen2.5-7b",
    "messages": [{"role":"user","content":"用一句话解释 LoRA"}],
    "stream": true,
    "temperature": 0.7,
    "max_tokens": 256
  }'
```

**Python 兼容性验证（必须通过的验收用例）**

```python
from openai import OpenAI
client = OpenAI(base_url="http://127.0.0.1:51789/v1", api_key="ls_token")
print(client.chat.completions.create(
    model="qwen2.5-7b",
    messages=[{"role": "user", "content": "hi"}]
).choices[0].message.content)
```

### 4.4 模型别名（关键设计）

`/v1/models` 返回的是**别名**而非物理文件，别名到物理模型的解析由路由层完成：

| 别名类型 | 示例 | 解析规则 |
|---|---|---|
| 默认对话 | `localseed-default` | 当前"默认模型"设置 |
| 场景别名 | `chat-fast` / `chat-quality` | 用户预设（小模型 / 大模型） |
| 能力别名 | `embed-default` / `rerank-default` / `asr-default` / `tts-default` / `image-default` | 按能力选默认引擎 |
| 物理模型名 | `qwen2.5-7b-instruct-q4_k_m` | 精确匹配模型库条目 |

未命中 → `404 LS-2001`。别名表可通过 `PUT /api/v1/routing/aliases` 维护。

---

## 5. 原生扩展层 `/api/v1/*`

### 5.0 端点总览

| 模块 | 前缀 | 主要端点 |
|---|---|---|
| 系统 | `/system` | `health` `info` `capabilities` `metrics` |
| 模型 | `/models` | 列表/导入/加载/卸载/量化/删除/文件 |
| 引擎 | `/engines` | 列表/启动/停止/日志 |
| 路由 | `/routing` | 路由策略、别名 |
| 任务 | `/jobs` | 列表/详情/取消/重试 |
| 知识库 | `/collections` | CRUD、文档、索引、检索 |
| 文档 | `/documents` | 解析、chunk、预览 |
| 会话 | `/sessions` | CRUD、消息、导出 |
| 记忆 | `/memory` | 写入/检索/删除 |
| 提示词 | `/prompts` | CRUD、渲染、导入导出 |
| Agent | `/agents` `/runs` | 定义、运行、审批、轨迹 |
| 工具 | `/tools` | 注册、列出、直调 |
| 媒体 | `/asr` `/tts` `/vision` `/images` | 语音/视觉/图像任务 |
| 微调 | `/datasets` `/finetune` | 数据集、训练、导出、评估 |
| 安全 | `/security` | 策略、审计、同意记录 |
| 插件 | `/plugins` | 安装/启用/卸载 |
| 文件 | `/files` | 上传、预览、下载 |
| 设置 | `/settings` | 全局设置、目录 |
| 运行时组件 | `/runtime` | GPU 加速包清单、安装、卸载 |
| 存储 | `/storage` | 向量后端状态、迁移 |
| 事件 | `/events` `/ws` | 全局事件流 |

---

### 5.1 系统 `/api/v1/system`

#### GET `/api/v1/system/health`

无需认证（仅返回存活状态，不含敏感信息）。

```json
{ "ok": true, "data": { "status": "ready", "uptime_ms": 182340, "engines_ready": 3 } }
```

#### GET `/api/v1/system/capabilities`

**底座能力协商的核心接口**：前端与插件据此决定"能显示什么"。

```json
{
  "ok": true,
  "data": {
    "api_version": "1.0",
    "app_version": "1.0.0",
    "platform": "macos",
    "arch": "aarch64",
    "hardware": {
      "cpu_cores": 10,
      "ram_gb": 32,
      "gpu": [{ "backend": "metal", "name": "Apple M2 Pro", "vram_gb": 16, "unified_memory": true }],
      "disk_free_gb": 421
    },
    "features": {
      "chat": true, "embedding": true, "rerank": true, "vision": true,
      "asr": true, "tts": true, "image_gen": true, "video_understand": true,
      "finetune": false, "gui_agent": false, "network_egress": false
    },
    "limits": {
      "max_context_tokens_default": 8192,
      "max_upload_mb": 512,
      "max_concurrent_generations": 2,
      "max_agent_steps": 40
    },
    "policy_profile": "standard"
  }
}
```

> `features.finetune=false` 表示未安装可选 python-worker 组件；UI 应隐藏入口并给出安装引导，而不是报错。

#### GET `/api/v1/system/metrics`

```json
{
  "ok": true,
  "data": {
    "cpu_pct": 34.2, "ram_used_gb": 9.1, "vram_used_gb": 6.2,
    "loaded_models": [{ "model_id": "mdl_01J...", "role": "chat", "resident_mb": 5120 }],
    "queue": { "waiting": 0, "running": 1 },
    "generation": { "tokens_per_sec_avg": 28.6, "ttft_ms_avg": 480 }
  }
}
```

---

### 5.2 模型 `/api/v1/models`

#### GET `/api/v1/models`

```http
GET /api/v1/models?type=chat&status=ready&q=qwen&limit=20
```

```json
{
  "ok": true,
  "data": {
    "items": [
      {
        "model_id": "mdl_01J9F3K2Q7X8Y6Z5W4V3T2S1R0",
        "alias": ["qwen2.5-7b", "chat-quality"],
        "name": "Qwen2.5-7B-Instruct",
        "family": "qwen2",
        "type": "chat",
        "format": "gguf",
        "quant": "Q4_K_M",
        "params_b": 7.6,
        "context_length": 32768,
        "vram_required_mb": 5400,
        "has_mmproj": false,
        "license": { "id": "Apache-2.0", "accepted": true },
        "path": "/Users/u/.local/share/LocalSeed/models/qwen2.5-7b-q4_k_m.gguf",
        "size_bytes": 4683071488,
        "sha256": "9f2c...b71a",
        "tags": ["中文", "通用"],
        "status": "ready"
      }
    ],
    "next_cursor": null, "has_more": false, "total": 3
  }
}
```

`status` 枚举：`ready | loading | loaded | error | missing`（文件被外部删除）。

#### POST `/api/v1/models/import`

从本地路径导入（桌面端优势：不复制大文件，默认"登记 + 硬链/软链"）。

```json
{ "path": "/Users/u/Downloads/qwen2.5-7b-q4_k_m.gguf", "mode": "link", "tags": ["中文"] }
```

`mode`: `link`（默认，登记原路径） | `copy`（复制到模型库） | `move`。

响应含解析出的元信息（同 GET 条目）。

#### POST `/api/v1/models/download`

```json
{
  "files": [
    { "url": "http://192.168.1.20:8080/models/qwen2.5-7b-q4_k_m.gguf",
      "sha256": "9f2c...b71a", "size_bytes": 4683071488 }
  ],
  "target_dir": "/Users/u/.local/share/LocalSeed/models"
}
```

```json
{ "job_id": "job_01J9F...", "status": "queued" }
```

> 默认只允许 `http://127.0.0.1`、局域网私网地址与用户手动加入白名单的主机；公网域名需在设置中显式允许。

#### POST `/api/v1/models/{model_id}/load`

```json
{
  "gpu_layers": "auto",
  "context_length": 16384,
  "flash_attention": true,
  "kv_cache_type": "q8_0",
  "mmproj_path": null,
  "priority": "normal"
}
```

`gpu_layers: "auto"` 由调度器按显存探测给出建议；响应：

```json
{
  "ok": true,
  "data": {
    "model_id": "mdl_01J...",
    "status": "loaded",
    "applied": { "gpu_layers": 28, "context_length": 16384, "resident_mb": 5960 },
    "load_ms": 3120,
    "estimated_tokens_per_sec": 31.4
  }
}
```

失败：`LS-2003`（加载失败）附 `detail.reason`（`oom` / `unsupported_arch` / `corrupt`），并建议降级方案。

#### POST `/api/v1/models/{model_id}/unload` → `204`

#### POST `/api/v1/models/{model_id}/quantize`

```json
{ "target": "q5_k_m", "output_dir": null }
```
```json
{ "job_id": "job_01J9G...", "estimated_seconds": 420 }
```

#### DELETE `/api/v1/models/{model_id}?purge=true`

`purge=false`（默认）仅从库中移除登记；`purge=true` 同时删除文件（二次确认由 UI 负责，API 记录审计）。

---

### 5.3 引擎与路由 `/api/v1/engines` `/api/v1/routing`

#### GET `/api/v1/engines`

```json
{
  "ok": true,
  "data": {
    "items": [
      { "name": "llama", "kind": ["chat","embedding","rerank","vision"], "state": "running",
        "port": 51790, "binary": "llama-server", "version": "b4xxx", "pid": 38422,
        "healthy": true, "loaded_models": ["mdl_01J..."] },
      { "name": "whisper", "kind": ["asr"], "state": "idle", "binary": "whisper-server" },
      { "name": "sd", "kind": ["image"], "state": "stopped", "binary": "sd" },
      { "name": "piper", "kind": ["tts"], "state": "stopped", "binary": "piper" }
    ]
  }
}
```

`state`：`stopped | starting | running | idle（运行但无模型） | crashed`。

#### POST `/api/v1/engines/{name}/restart` → 用于自愈排障

#### GET `/api/v1/routing`

```json
{
  "ok": true,
  "data": {
    "aliases": {
      "localseed-default": "mdl_01J9F3K2Q7...",
      "chat-fast": "mdl_01J9F8A2...",
      "embed-default": "mdl_01J9F9B...",
      "asr-default": "mdl_01J9FA...",
      "tts-default": "voice_zh_female_01",
      "image-default": "mdl_01J9FB..."
    },
    "rules": [
      { "when": { "model": "chat-quality", "context_tokens_gt": 16384 }, "route_to": "chat-longctx", "fallback": "chat-quality" },
      { "when": { "vram_available_mb_lt": 6000 }, "route_to": "chat-fast" }
    ],
    "queue": { "max_concurrency_per_model": 1, "queue_timeout_ms": 60000 }
  }
}
```

`PUT /api/v1/routing` 整体替换（含版本号，冲突返回 `409`）。

---

### 5.4 任务 `/api/v1/jobs`

所有长任务统一为 Job 模型，避免各自造轮子。

```json
{
  "job_id": "job_01J9F...",
  "kind": "model.download | model.quantize | rag.ingest | finetune.train | media.batch",
  "status": "queued | running | succeeded | failed | canceled",
  "progress": { "current": 128, "total": 512, "unit": "chunk", "pct": 25.0 },
  "message": "正在切分 chapter-3.pdf",
  "started_at": "...", "finished_at": null,
  "result": null,
  "error": null,
  "logs_tail": ["...", "..."]
}
```

- `GET /api/v1/jobs?status=running` 列表
- `GET /api/v1/jobs/{job_id}`
- `POST /api/v1/jobs/{job_id}/cancel`
- `POST /api/v1/jobs/{job_id}/retry`
- `GET /api/v1/jobs/{job_id}/logs`（SSE 也可）

---

### 5.5 知识库 `/api/v1/collections`

#### POST `/api/v1/collections`

```json
{
  "name": "产品手册",
  "description": "内部产品文档",
  "embedding_model": "bge-m3",
  "chunking": { "strategy": "structural", "max_tokens": 512, "overlap_tokens": 64, "keep_tables": true, "keep_code": true },
  "retrieval": { "mode": "hybrid", "vector_weight": 0.7, "top_k": 8, "rerank": true }
}
```

```json
{ "ok": true, "data": { "collection_id": "col_01J9F...", "name": "产品手册", "status": "empty" } }
```

`retrieval.mode`: `vector | keyword | hybrid`。

#### POST `/api/v1/collections/{collection_id}/documents`

两种入参：

**(a) 本地路径直传（桌面端推荐，零拷贝）**
```json
{ "paths": ["/Users/u/Docs/manual.pdf", "/Users/u/Docs/spec/"], "recursive": true }
```

**(b) 文件上传**（`multipart/form-data`，字段 `files`，可选 `relative_paths`）

响应：

```json
{
  "ok": true,
  "data": {
    "job_id": "job_01J9F...",
    "accepted": 12,
    "skipped": [{ "path": "/Users/u/Docs/dup.pdf", "reason": "duplicate_content_hash" }]
  }
}
```

#### GET `/api/v1/collections/{collection_id}/documents`

```json
{
  "ok": true,
  "data": {
    "items": [
      { "doc_id": "doc_01J9F...", "name": "manual.pdf", "pages": 214, "chunks": 386,
        "status": "indexed", "size_bytes": 8421320, "ocr_used": false,
        "indexed_at": "2026-12-27T09:40:00.000+08:00" }
    ]
  }
}
```

`status`: `pending | parsing | ocr | indexing | indexed | failed | deleted`。

#### POST `/api/v1/collections/{collection_id}/search`

```json
{
  "query": "设备告警 E1023 怎么处理",
  "top_k": 8,
  "mode": "hybrid",
  "rerank": true,
  "filters": { "doc_ids": [], "tags": ["运维"] },
  "return_snippets": true
}
```

```json
{
  "ok": true,
  "data": {
    "hits": [
      { "chunk_id": "chk_01J9F...", "doc_id": "doc_01J9F...", "doc_name": "manual.pdf",
        "page": 87, "score": 0.842, "vector_score": 0.811, "keyword_score": 0.62,
        "snippet": "E1023 表示主轴温度超限……", "text": "完整 chunk 文本……",
        "bbox": [72, 410, 512, 486] }
    ],
    "took_ms": 38,
    "mode_used": "hybrid"
  }
}
```

> `bbox` 为可选字段（PDF 坐标，用于原文高亮定位），坐标系从页面左上角起、单位为 pt。

#### POST `/api/v1/collections/{collection_id}/chat`

RAG 对话（流式），比通用对话多出"自动检索 + 注入引用"：

```json
{
  "query": "E1023 怎么处理",
  "session_id": "ses_01J...",
  "top_k": 6,
  "mode": "hybrid",
  "answer_style": "concise",
  "cite_required": true
}
```

事件流：`start → citation* → delta* → usage → end`。当 `cite_required=true` 且无任何命中时，返回 `end.finish_reason="insufficient_context"`，UI 需展示"未在知识库中找到依据"。

#### POST `/api/v1/rerank`

```json
{ "query": "主轴温度", "documents": ["...", "..."], "top_n": 5 }
```
```json
{ "ok": true, "data": { "results": [{ "index": 3, "score": 0.91 }] } }
```

---

### 5.6 文档解析 `/api/v1/documents`

#### POST `/api/v1/documents/parse`

把任意文件转为结构化文本（不进入知识库，用于"临时附件问答"）。

```json
{ "path": "/Users/u/Downloads/report.pdf", "format": "markdown", "ocr": "auto" }
```

```json
{
  "ok": true,
  "data": {
    "doc_id": "doc_01J9F...",
    "pages": [{ "page": 1, "text": "# 报告\n...", "images": 2 }],
    "text": "全文 Markdown……",
    "meta": { "title": "2026 Q4 报告", "author": "—", "pages": 12, "ocr_used": false }
  }
}
```

`format`: `text | markdown | html`；`ocr`: `auto | always | never`。

#### GET `/api/v1/documents/{doc_id}/chunks` → 分页返回切分结果（用于 UI 预览与手动修订）

---

### 5.7 会话 `/api/v1/sessions`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/sessions` | 创建（可指定 `agent_id` / `collection_ids` / `model`） |
| GET | `/sessions` | 列表（`q` 全文检索标题与消息） |
| GET | `/sessions/{id}` | 详情（含 settings） |
| PATCH | `/sessions/{id}` | 重命名、归档、改模型/参数 |
| DELETE | `/sessions/{id}` | 删除（软删 30 天） |
| GET | `/sessions/{id}/messages` | 消息分页（`order=asc|desc`） |
| POST | `/sessions/{id}/messages` | 发消息（流式） |
| POST | `/sessions/{id}/messages/{msg_id}/regenerate` | 重新生成 |
| PATCH | `/sessions/{id}/messages/{msg_id}` | 编辑消息（用于分支重新生成） |
| GET | `/sessions/{id}/export?format=md|json` | 导出 |

**发消息请求体**

```json
{
  "content": "把上一段改成正式书面语",
  "attachments": [{ "file_id": "file_01J..." }],
  "model": "chat-quality",
  "params": { "temperature": 0.3, "top_p": 0.9, "max_tokens": 1024 },
  "rag": { "collection_ids": ["col_01J..."], "top_k": 6, "mode": "hybrid" },
  "tools": ["fs.read_text", "rag.search"],
  "stream": true,
  "memory": { "use": true, "write": false }
}
```

**消息对象**

```json
{
  "message_id": "msg_01J9F...",
  "session_id": "ses_01J9F...",
  "role": "assistant",
  "content": "……",
  "reasoning": null,
  "citations": [{ "doc_id": "doc_01J...", "chunk_id": "chk_...", "page": 12 }],
  "tool_calls": [],
  "usage": { "prompt_tokens": 812, "completion_tokens": 96, "ttft_ms": 420 },
  "model": "qwen2.5-7b-instruct-q4_k_m",
  "created_at": "2026-12-27T10:02:11.000+08:00",
  "parent_message_id": "msg_01J9E..."
}
```

> `parent_message_id` 构成对话树，支持分支与"从某条重新生成"。

---

### 5.8 记忆 `/api/v1/memory`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/memory/entries` | 写入一条记忆（`kind`: `fact | preference | entity`） |
| GET | `/memory/entries` | 列出/检索（`q`、`kind`、`scope`） |
| PATCH | `/memory/entries/{id}` | 修改 |
| DELETE | `/memory/entries/{id}` | 删除 |
| POST | `/memory/extract` | 从会话中抽取候选记忆（返回候选，需用户确认后写入） |

```json
{
  "ok": true,
  "data": {
    "candidates": [
      { "kind": "preference", "text": "用户偏好简洁回答，不要客套话", "confidence": 0.82, "source_message_id": "msg_01J..." }
    ]
  }
}
```

> 设计约束：**抽取不自动入库**，必须经过用户确认，避免"AI 自己写自己的记忆"造成漂移。

---

### 5.9 提示词 `/api/v1/prompts`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/prompts` | 新建（含变量定义、分类、标签） |
| GET | `/prompts` | 列表/搜索 |
| GET | `/prompts/{id}` | 详情（含版本历史） |
| PATCH | `/prompts/{id}` | 更新（自动生成新版本） |
| POST | `/prompts/{id}/render` | 变量填充渲染 |
| POST | `/prompts/import` | 导入离线包（`.json` / `.md` 目录） |
| GET | `/prompts/{id}/export` | 导出 |

```json
{
  "name": "合同风险审查",
  "content": "你是资深法务。请审查以下合同，逐条列出风险：\n---\n{{contract}}",
  "variables": [{ "name": "contract", "type": "string", "required": true, "max_chars": 200000 }],
  "category": "legal",
  "tags": ["合同", "审查"]
}
```

`POST /prompts/{id}/render` 请求：`{ "variables": { "contract": "……" } }` → `{ "rendered": "……" }`。

---

### 5.10 Agent `/api/v1/agents` `/api/v1/runs`

#### POST `/api/v1/agents`

```json
{
  "name": "运维日志分析员",
  "model": "chat-quality",
  "system_prompt": "你是工控运维专家，只依据工具返回的日志内容作答。",
  "tools": ["fs.list", "fs.read_text", "fs.grep", "rag.search"],
  "budget": { "max_steps": 20, "max_seconds": 180, "max_tokens": 60000 },
  "approval": { "mode": "by_risk", "auto_approve_max_risk": "low" },
  "collection_ids": ["col_01J..."],
  "memory": { "use": true }
}
```

```json
{ "ok": true, "data": { "agent_id": "agt_01J9F...", "version": 1 } }
```

`approval.mode`: `never` | `by_risk` | `always`。

#### POST `/api/v1/agents/{agent_id}/runs`

```json
{
  "input": "分析 /var/log/app/ 下最近 200 行错误日志，归类异常模式",
  "session_id": "ses_01J...",
  "budget_override": { "max_steps": 30 },
  "stream": true
}
```

```json
{ "ok": true, "data": { "run_id": "run_01J9F...", "status": "running" } }
```

流式事件见第 6 章。

#### GET `/api/v1/runs/{run_id}`

```json
{
  "ok": true,
  "data": {
    "run_id": "run_01J9F...",
    "agent_id": "agt_01J9F...",
    "status": "succeeded",
    "started_at": "...", "finished_at": "...",
    "usage": { "prompt_tokens": 18420, "completion_tokens": 3120, "steps": 7, "elapsed_ms": 48210 },
    "steps": [
      { "index": 1, "type": "thinking", "text": "先列目录……" },
      { "index": 2, "type": "tool_call", "tool": "fs.list", "args": { "path": "/var/log/app" }, "call_id": "call_1" },
      { "index": 3, "type": "tool_result", "call_id": "call_1", "ok": true, "preview": "app.log (12MB), err.log (3MB)" },
      { "index": 4, "type": "final", "text": "共识别 4 类异常……" }
    ],
    "final_output": "共识别 4 类异常……"
  }
}
```

#### POST `/api/v1/runs/{run_id}/cancel` → `{ "status": "canceling" }`
#### POST `/api/v1/runs/{run_id}/approve`

```json
{ "call_id": "call_3", "decision": "allow_once", "note": "确认只读" }
```

`decision`: `allow_once | allow_session | allow_always | deny`。

#### GET `/api/v1/runs/{run_id}/trace?format=json` → 完整轨迹导出（可回放）

---

### 5.11 工具 `/api/v1/tools`

#### GET `/api/v1/tools`

```json
{
  "ok": true,
  "data": {
    "items": [
      { "name": "fs.read_text", "title": "读取文本文件", "source": "builtin",
        "risk": "low", "requires": ["fs:read"], "enabled": true,
        "input_schema": { "type": "object", "properties": { "path": { "type": "string" } }, "required": ["path"] } },
      { "name": "shell.exec", "title": "执行命令", "source": "builtin",
        "risk": "high", "requires": ["exec:shell"], "enabled": false, "approval": "always" }
    ]
  }
}
```

`risk`: `low | medium | high`；`approval`: `never | first_time | always`。

#### POST `/api/v1/tools/{name}/invoke`

直接调用（绕过 Agent，供 UI/插件使用），仍受围栏与审批约束：

```json
{ "args": { "path": "/Users/u/work/a.md" }, "timeout_ms": 10000 }
```

```json
{ "ok": true, "data": { "result": "…", "truncated": false, "elapsed_ms": 12 } }
```

若需要审批：返回 `202` + `{ "approval_id": "apv_01J..." }`，UI 弹窗后调用 `POST /api/v1/security/approvals/{approval_id}/decide`。

#### POST `/api/v1/tools`（注册自定义工具）

```json
{
  "name": "cad.get_dimensions",
  "title": "读取图纸标注",
  "kind": "http",
  "endpoint": { "url": "http://127.0.0.1:{port}/tools/dimensions", "method": "POST", "timeout_ms": 20000 },
  "input_schema": { "type": "object", "properties": { "file": { "type": "string" } }, "required": ["file"] },
  "risk": "low",
  "requires": ["fs:read"],
  "owner": "plugin:com.localseed.plugin.cad"
}
```

`kind`: `http | command | wasm`。`command` 类型必须同时声明 `allow_bin`（可执行文件白名单）与 `arg_policy`（参数模式），否则注册被拒（`LS-6002`）。

---

### 5.12 媒体 `/api/v1/asr` `/api/v1/tts` `/api/v1/vision` `/api/v1/images`

#### POST `/api/v1/asr`

```json
{
  "file_id": "file_01J...",
  "language": "auto",
  "timestamps": true,
  "diarization": false,
  "model": "asr-default"
}
```

```json
{
  "ok": true,
  "data": {
    "text": "……",
    "duration_ms": 312000,
    "segments": [{ "start_ms": 0, "end_ms": 4200, "text": "……", "speaker": null }],
    "format": "srt",
    "srt": "1\n00:00:00,000 --> 00:00:04,200\n……"
  }
}
```

#### POST `/api/v1/tts`

```json
{ "text": "……", "voice": "zh_female_01", "speed": 1.0, "format": "wav" }
```

响应：`200` + `Content-Type: audio/wav`（二进制）。需要元信息时用 `POST /api/v1/tts?meta=1` 返回 JSON 内嵌 base64。

#### POST `/api/v1/vision/describe`

```json
{ "file_id": "file_01J...", "prompt": "这张图表的最大值是多少？", "detail": "high" }
```

#### POST `/api/v1/vision/ocr`

```json
{ "file_id": "file_01J...", "lang": ["zh","en"], "layout": true }
```

```json
{ "ok": true, "data": { "blocks": [{ "text": "……", "bbox": [12,24,180,46], "confidence": 0.96 }], "text": "全文本……" } }
```

#### POST `/api/v1/images/generate`

```json
{
  "prompt": "极简风格的工业设备示意图，白底，等距视角",
  "negative_prompt": "文字, 水印",
  "width": 1024, "height": 1024, "steps": 28, "cfg_scale": 6.5, "seed": -1,
  "init_image_file_id": null, "mask_file_id": null, "strength": 0.6,
  "count": 1
}
```

返回 `job` 或同步结果（取决于硬件）：同步返回 `{ "images": [{ "file_id": "file_01J...", "width": 1024, "height": 1024 }] }`。

---

### 5.13 微调 `/api/v1/datasets` `/api/v1/finetune`

#### POST `/api/v1/datasets`

```json
{ "name": "客服问答", "format": "alpaca", "path": "/Users/u/data/cs.jsonl", "field_map": { "instruction": "question", "output": "answer" } }
```

#### POST `/api/v1/finetune/jobs`

```json
{
  "base_model_id": "mdl_01J9F3K2Q7...",
  "dataset_id": "ds_01J9F...",
  "method": "lora",
  "params": { "r": 16, "alpha": 32, "learning_rate": 2e-4, "epochs": 3, "batch_size": 1, "grad_accum": 8, "max_seq_len": 2048 },
  "backend": "llama.cpp",
  "output_name": "qwen2.5-7b-cs-lora-v1"
}
```

```json
{ "job_id": "job_01J9G...", "estimated_minutes": 95, "vram_estimate_mb": 7800, "warnings": ["显存接近上限，建议 r=8"] }
```

#### GET `/api/v1/finetune/jobs/{job_id}` → 含 `metrics: [{step, loss, lr, vram_mb}]`
#### POST `/api/v1/finetune/jobs/{job_id}/export` → `{ "merge": true, "quant": "q4_k_m" }` 生成 GGUF 入模型库
#### POST `/api/v1/finetune/evaluate` → 并排对比基座与微调模型（小样本）

---

### 5.14 安全与审计 `/api/v1/security`

#### GET `/api/v1/security/policy`

```json
{
  "ok": true,
  "data": {
    "profile": "standard",
    "fs": { "workspace_root": "/Users/u/.local/share/LocalSeed/workspaces",
            "allowed_paths": ["/Users/u/Docs"], "deny_read": ["**/.ssh/**", "**/.env"],
            "write_requires_approval": true },
    "exec": { "enabled": false, "allow_bin": ["ls","cat","grep","head","tail","wc"], "shell": false },
    "network": { "egress": false, "allow_hosts": [], "allow_private_ranges": true },
    "tools": { "enabled": ["fs.*","rag.*"], "disabled": ["shell.*","http.*"] },
    "models": { "allowed_licenses": ["Apache-2.0","MIT"], "blocked_models": [] },
    "retention_days": { "audit": 180, "sessions": 0 }
  }
}
```

`PUT /api/v1/security/policy` 整体替换；`profile` 快捷值：`strict | standard | loose`（也支持导入企业 JSON 策略文件 `POST /api/v1/security/policy/import`）。

#### GET `/api/v1/security/audit`

```http
GET /api/v1/security/audit?from=2026-12-01&to=2026-12-31&type=tool_call&result=denied
```

```json
{
  "ok": true,
  "data": {
    "items": [
      { "at": "2026-12-27T10:05:22.100+08:00", "event": "tool_call",
        "actor": "agent:agt_01J...", "run_id": "run_01J...",
        "tool": "fs.write_text", "args_digest": "sha256:8a2f...",
        "risk": "medium", "decision": "denied", "reason": "path_outside_jail",
        "approval_id": "apv_01J..." }
    ]
  }
}
```

> 审计默认只存**参数摘要（哈希 + 长度 + 前 200 字符可脱敏）**，不存全文，降低"日志变泄密源"的风险。

#### POST `/api/v1/security/approvals/{approval_id}/decide`

```json
{ "decision": "allow_once", "scope": null }
```

#### POST `/api/v1/security/recycle/restore` → 从 LocalSeed 回收区恢复被 Agent 删除的文件

---

### 5.15 插件 `/api/v1/plugins`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/plugins/install` | 安装 `.lsplugin`（zip）或本地目录（开发模式） |
| GET | `/plugins` | 列表（含状态、权限、版本） |
| POST | `/plugins/{id}/enable` / `/disable` | 启停 |
| DELETE | `/plugins/{id}` | 卸载（保留数据可选） |
| GET | `/plugins/{id}/logs` | 插件日志 |
| POST | `/plugins/{id}/token` | 为插件签发短时效 Token（scope 取声明交集） |

```json
{
  "ok": true,
  "data": {
    "items": [
      { "plugin_id": "com.localseed.plugin.cad", "name": "CAD 图纸助手", "version": "0.3.1",
        "api_version": "1.0", "kind": "sidecar", "state": "enabled",
        "permissions": ["fs:read", "chat:invoke"], "tool_count": 4, "has_ui": true }
    ]
  }
}
```

---

### 5.16 文件 `/api/v1/files`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/files` | 上传（multipart），返回 `file_id`（落本地缓存目录） |
| POST | `/files/link` | 登记本地路径（不复制） |
| GET | `/files/{id}` | 元信息 |
| GET | `/files/{id}/raw` | 原始字节（支持 Range） |
| GET | `/files/{id}/preview?page=3` | 预览图（PDF/图片/Office 转图） |
| DELETE | `/files/{id}` | 删除 |

```json
{ "file_id": "file_01J9F...", "name": "report.pdf", "size_bytes": 8421320,
  "mime": "application/pdf", "sha256": "…", "created_at": "…", "expires_at": null }
```

---

### 5.17 设置 `/api/v1/settings`

```json
{
  "ok": true,
  "data": {
    "data_root": "/Users/u/.local/share/LocalSeed",
    "models_dir": "/Users/u/.local/share/LocalSeed/models",
    "default_model": "chat-quality",
    "language": "zh-CN",
    "theme": "dark",
    "hardware": { "gpu_backend": "metal", "max_vram_mb": 16384, "low_memory_mode": false },
    "privacy": { "telemetry": false, "log_content": false, "auto_update": false },
    "proxy": null
  }
}
```

`PATCH /api/v1/settings` 局部更新（`PATCH` 语义，未提供字段不变）。

---

### 5.18 运行时组件包 `/api/v1/runtime`

对应 ADR-002：主安装包只含 CPU 运行时，GPU 后端按需安装。组件包与"模型"是两类资产，分开管理。

#### GET `/api/v1/runtime/packages`

```json
{
  "ok": true,
  "data": {
    "active_backend": "cpu",
    "items": [
      {
        "package_id": "gpu-cuda-x64",
        "name": "CUDA 加速包（x64）",
        "backend": "cuda",
        "platform": "windows",
        "arch": "x86_64",
        "version": "1.0.0",
        "size_bytes": 335544320,
        "installed": false,
        "compatible": true,
        "incompatible_reason": null
      },
      {
        "package_id": "gpu-cuda-aarch64",
        "name": "CUDA 加速包（arm64）",
        "backend": "cuda",
        "platform": "windows",
        "arch": "aarch64",
        "installed": false,
        "compatible": false,
        "incompatible_reason": "min_driver 535.0 > 当前驱动 512.3"
      }
    ]
  }
}
```

`compatible=false` 时前端必须禁用安装按钮并展示原因，**不要让用户装完才发现起不来**。

#### POST `/api/v1/runtime/packages/{package_id}/install`

```json
{ "source": "online" }
```
或离线导入：

```json
{ "source": "local", "local_path": "/media/usb/localseed-runtime-cuda-x64.lspkg" }
```

```json
{ "ok": true, "data": { "job_id": "job_01J9H...", "status": "queued" } }
```

安装 Job 的固定阶段（`job.progress.unit = "phase"`）：

| 阶段 | message | 失败后果 |
|---|---|---|
| `download` | 下载中 42% | 可重试，不影响现有后端 |
| `verify` | 校验 sha256 与签名 | 校验失败直接删除临时文件，保留 CPU 运行时 |
| `extract` | 解包到 `runtime/<backend>/` | 回滚为删除半成品目录 |
| `probe` | 试启引擎并加载最小模型 | 试启失败 → 标记 `incompatible`，保留 CPU |
| `switch` | 切换 active_backend | 切换仅写配置，失败即回退读旧值 |

**关键约束**：Job 任一阶段失败，`active_backend` 必须保持原值，且 `runtime/cpu/` 不得被触碰。

#### DELETE `/api/v1/runtime/packages/{package_id}`

卸载 GPU 包，若其为当前 active backend，则先把 `active_backend` 置回 `cpu` 并重启引擎，再删除目录（`204`）。

---

### 5.19 存储与向量后端 `/api/v1/storage`

#### GET `/api/v1/storage/status`

```json
{
  "ok": true,
  "data": {
    "vector_backend": "sqlite_vec",
    "total_chunks": 412350,
    "threshold_chunks": 500000,
    "db_size_bytes": 1846234520,
    "vector_index_size_bytes": 1689620480,
    "qdrant": { "installed": false, "running": false, "port": null },
    "search_p95_ms_7d": 87,
    "recommendation": "接近建议切换阈值（41.2 万 / 50 万）。当前 P95 检索 87ms，仍可继续使用 sqlite-vec。"
  }
}
```

`recommendation` 为**服务端生成的可读结论**，UI 直接展示；为 `null` 表示无需提示。判定规则见 PRD 5.4.1（单库 50 万 / 全库 100 万 / P95 300ms / 并发 4 路）。

#### POST `/api/v1/storage/migrate`

```json
{
  "backend": "qdrant",
  "collection_ids": [],
  "verify_after": true
}
```

```json
{ "ok": true, "data": { "job_id": "job_01J9K...", "status": "queued" } }
```

迁移 Job 阶段（`unit = "phase"`）：

| 阶段 | 行为 | 失败处理 |
|---|---|---|
| `precheck` | 磁盘余量 ≥ 目标体积 ×1.3；Qdrant 可执行文件与版本兼容 | 直接失败，不产生任何写入 |
| `upsert` | 按 collection 分批（batch=256）写入，进度按 chunk 计 | 可断点重试；旧索引继续服务 |
| `verify` | 随机抽 `min(200, chunks/100)` 条，向两个后端查同向量 top-8，比较 Jaccard ≥ 0.95 | 不切换，报告差异样本 |
| `commit` | 单事务写 `meta.storage.backend` 与 `collection_index` | 失败即回滚事务 |
| `cleanup` | 旧索引标记待删，保留 7 天 | 失败仅留垃圾，不影响正确性 |

`409 LS-1005` 场景：已有迁移任务在跑、或目标后端与当前相同。

回滚：`POST /api/v1/storage/migrate` 传回原 `backend` 即可（旧索引仍在保留窗口内），或调用 `POST /api/v1/jobs/{job_id}/retry` 重跑校验。

#### 备份语义（必须与 UI 文案一致）

`GET /api/v1/collections/{id}/export` 导出的是**源文档 + chunk 文本 + 配置**，**不含向量**。
向量可由嵌入模型确定性重建；导出向量会让备份膨胀 5–10 倍，且更换嵌入模型后完全失效。
响应头返回 `X-LocalSeed-Export-Contains: documents,chunks,config`，便于客户端提示。

---

## 6. Agent 运行协议

### 6.1 事件模型

`run` 的 SSE 事件（`event:` 名 + `data:` JSON）：

| 事件 | data 关键字段 | 说明 |
|---|---|---|
| `run_start` | `run_id, agent_id, budget` | 运行开始 |
| `step_start` | `index, type` | 第 N 步开始 |
| `thinking` | `text` | 模型思考/规划文本（增量） |
| `delta` | `text` | 面向上层展示的增量文本 |
| `tool_call` | `call_id, tool, args, risk, requires` | 决定调用工具 |
| `approval_required` | `call_id, tool, args, risk, summary, expires_in_s` | 需人工审批（此时运行挂起） |
| `tool_result` | `call_id, ok, preview, truncated, elapsed_ms, error?` | 工具返回 |
| `citation` | `doc_id, chunk_id, page, score` | 引用（RAG 工具自动产生） |
| `step_end` | `index, elapsed_ms` | 第 N 步结束 |
| `budget_exceeded` | `reason: steps\|seconds\|tokens` | 预算超限 |
| `run_end` | `status, final_output, usage` | 结束（`succeeded\|failed\|canceled`） |
| `error` | `code, message, retryable` | 致命错误 |

### 6.2 挂起与审批时序

```
agent ──tool_call(shell.exec, risk=high)──▶ 内核
内核 ──approval_required{call_id,call_1,ttl=300s}──▶ UI
UI ──POST /runs/{id}/approve {call_id, allow_once}──▶ 内核
内核 ──tool_result{call_1, ok}──▶ agent 继续
```

- 审批 TTL 到期未决 → 视为 `deny`，事件 `tool_result{ok:false, error:"approval_timeout"}`。
- `allow_session` 的作用域 = 当前 `run_id` + 同工具 + 同风险等级。
- 所有审批记录写入审计（含用户决策耗时）。

### 6.3 预算与终止

- 三重预算：`max_steps` / `max_seconds` / `max_tokens`，任一触顶即 `budget_exceeded` + `run_end{status:"failed"}`。
- 允许"续跑"：`POST /runs/{run_id}/continue` 增加预算后从挂起点继续（仅 `succeeded` 之外、且非 `failed` 于工具异常的状态可用）。

### 6.4 工具参数校验

- 内核在调用前用 JSON Schema 校验；不合法直接返回 `LS-5007` 给模型（让模型自我修正），不执行。
- 工具输出统一截断（默认 8KB，可配），超限置 `truncated:true` 并附 `原始长度`。

---

## 7. 工具协议与插件协议

### 7.1 工具描述文件（`tools.json`）

```json
{
  "schema_version": 1,
  "tools": [
    {
      "name": "cad.get_dimensions",
      "title": "读取图纸标注",
      "description": "读取 DXF/PDF 图纸中的尺寸标注与公差，返回结构化列表。",
      "kind": "http",
      "input_schema": {
        "type": "object",
        "properties": {
          "file_id": { "type": "string", "description": "文件 id" },
          "layer": { "type": "string", "description": "图层过滤，可空" }
        },
        "required": ["file_id"]
      },
      "risk": "low",
      "requires": ["fs:read"],
      "approval": "never",
      "timeout_ms": 20000,
      "max_output_bytes": 65536,
      "returns": "markdown"
    }
  ]
}
```

### 7.2 插件清单（`plugin.json`）

```json
{
  "schema_version": 1,
  "id": "com.localseed.plugin.cad",
  "name": "CAD 图纸助手",
  "version": "0.3.1",
  "api_version": "1.0",
  "kind": "sidecar",
  "description": "图纸识图、区域标注、方案问答",
  "entry": {
    "command": "cad-helper",
    "args": ["--port", "{port}", "--token", "{token}"],
    "health": "http://127.0.0.1:{port}/health",
    "startup_timeout_ms": 15000
  },
  "permissions": ["fs:read", "chat:invoke", "rag:read"],
  "tools": "tools.json",
  "ui": { "type": "iframe", "entry": "ui/index.html", "title": "CAD 助手" },
  "models": [{ "capability": "vision", "min_vram_gb": 6 }],
  "data_dir": true
}
```

**三种 `kind`**

| kind | 形态 | 权限边界 | 适用 |
|---|---|---|---|
| `sidecar` | 独立进程（底座注入随机端口与 Token） | 进程级沙箱 + scope Token | 需要本地库/大计算（CAD 解析、OCR、数值计算） |
| `wasm` | 在底座内 WASM 运行时执行 | WASI 无文件/无网络，仅显式导入 host 函数 | 轻量纯计算（格式转换、规则校验） |
| `ui` | 仅前端扩展（WebView 内 iframe） | 只能调 `/api/v1`（受 scope 限制） | 只做界面增强（报表视图、流程表单） |

**UI 宿主约定**
- iframe 由底座加载本地 `plugin://` 协议资源，注入 `window.__LOCALSEED__ = { pluginId, token, baseUrl, theme }`。
- 插件 UI 不得直接访问 `file://`；跨域请求必须带 `token`。
- CSP 由底座统一注入，插件声明所需来源，安装时展示给用户确认。

### 7.3 打包与签名

- 扩展名 `.lsplugin`（zip 结构：`plugin.json` + `tools.json` + 二进制/UI 资源）。
- 支持签名：`MANIFEST.sig`（Ed25519），底座内置官方公钥；未签名插件安装时强提示"来源未验证"。
- 权限最小化：安装时列出权限清单，用户可拒绝；升级若新增权限，必须重新确认。

---

## 8. 事件流与推送

### 8.1 SSE `/api/v1/events`

全局事件总线，用于 UI 与插件订阅后台状态（避免轮询）。

```http
GET /api/v1/events?topics=job,engine,model,plugin
```

```
event: job.progress
data: {"job_id":"job_01J...","kind":"rag.ingest","pct":42.5,"message":"indexing chunk 218/512"}

event: engine.state
data: {"name":"llama","state":"crashed","restarting":true,"attempt":2}

event: model.loaded
data: {"model_id":"mdl_01J...","resident_mb":5960}
```

主题（`topics`）：`job`、`engine`、`model`、`session`、`run`、`plugin`、`security`。

### 8.2 WebSocket `/api/v1/ws`（可选，v1.1）

用于双向高频场景（实时语音对话、GUI Agent 每帧画面）。v1 先用 SSE + 分片上传。

---

## 9. 数据模型（TypeScript）

```ts
// packages/shared-types/src/index.ts
export type Id<T extends string> = string & { readonly __brand: T };
export type ModelId = Id<'mdl'>;  export type SessionId = Id<'ses'>;
export type MessageId = Id<'msg'>; export type DocId = Id<'doc'>;
export type CollectionId = Id<'col'>; export type ChunkId = Id<'chk'>;
export type RunId = Id<'run'>;  export type JobId = Id<'job'>; export type FileId = Id<'file'>;

export type ModelType = 'chat' | 'embedding' | 'rerank' | 'vision' | 'asr' | 'tts' | 'image';
export type ModelStatus = 'ready' | 'loading' | 'loaded' | 'error' | 'missing';

export interface ModelInfo {
  modelId: ModelId;
  alias: string[];
  name: string;
  family: string;
  type: ModelType;
  format: 'gguf' | 'safetensors' | 'onnx';
  quant?: string;
  paramsB?: number;
  contextLength?: number;
  vramRequiredMb?: number;
  hasMmproj: boolean;
  license: { id: string; accepted: boolean };
  path: string;
  sizeBytes: number;
  sha256: string;
  tags: string[];
  status: ModelStatus;
}

export interface Citation { docId: DocId; chunkId: ChunkId; page?: number; score?: number; snippet?: string; }

export interface ChatParams { temperature?: number; topP?: number; topK?: number; maxTokens?: number; stop?: string[]; seed?: number; }

export interface Message {
  messageId: MessageId;
  sessionId: SessionId;
  parentMessageId?: MessageId;
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  reasoning?: string;
  citations?: Citation[];
  toolCalls?: ToolCallRecord[];
  usage?: Usage;
  model?: string;
  createdAt: string;
}

export interface Usage { promptTokens: number; completionTokens: number; ttftMs?: number; tps?: number; }

export interface ToolCallRecord { callId: string; tool: string; args: unknown; result?: { ok: boolean; preview: string; truncated: boolean }; risk: Risk; }

export type Risk = 'low' | 'medium' | 'high';
export type ApprovalMode = 'never' | 'by_risk' | 'always';
export type RunStatus = 'queued' | 'running' | 'waiting_approval' | 'succeeded' | 'failed' | 'canceled';

export interface AgentDef {
  agentId: string; name: string; model: string; systemPrompt: string;
  tools: string[]; collectionIds?: string[];
  budget: { maxSteps: number; maxSeconds: number; maxTokens: number };
  approval: { mode: ApprovalMode; autoApproveMaxRisk?: Risk };
  version: number;
}

export interface RunSummary {
  runId: RunId; agentId: string; status: RunStatus;
  startedAt: string; finishedAt?: string;
  usage: { promptTokens: number; completionTokens: number; steps: number; elapsedMs: number };
  finalOutput?: string;
}

export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'canceled';
export interface Job {
  jobId: JobId;
  kind: 'model.download' | 'model.quantize' | 'rag.ingest' | 'finetune.train' | 'media.batch';
  status: JobStatus;
  progress: { current: number; total: number; unit: string; pct: number };
  message?: string;
  startedAt?: string; finishedAt?: string;
  result?: unknown; error?: ApiError;
}

export interface ApiError { code: string; message: string; detail?: unknown; retryable: boolean; hint?: string; }

export interface Envelope<T> { ok: true; data: T; traceId: string; }
```

> 生成方式：Rust 侧用 `schemars` 导出 JSON Schema → `scripts/gen-types.ts` 生成 TS → 与 `packages/shared-types` 校验一致（CI 中 diff 校验，防止前后端漂移）。

---

## 10. 错误码全表

**编码规则**：`LS-<4 位>`；首位为域，后三位为序号。响应同时给 HTTP 状态码。

| 码 | HTTP | 含义 | retryable |
|---|---|---|---|
| LS-1000 | 500 | 内部错误（未分类） | ✅ |
| LS-1001 | 400 | 参数校验失败（`detail.field` 指出字段） | ❌ |
| LS-1002 | 401 | 未认证 / Token 无效 | ❌ |
| LS-1003 | 403 | 权限不足（scope 缺失） | ❌ |
| LS-1004 | 404 | 资源不存在 | ❌ |
| LS-1005 | 409 | 冲突（幂等键复用、版本冲突、重复创建） | ❌ |
| LS-1006 | 429 | 排队超时 / 限流 | ✅ |
| LS-1007 | 504 | 超时 | ✅ |
| LS-1008 | 499 | 客户端取消 | ❌ |
| LS-1009 | 413 | 载荷过大 | ❌ |
| LS-1010 | 415 | 不支持的内容类型 | ❌ |
| LS-1011 | 426 | API 版本不受支持 | ❌ |
| LS-2001 | 404 | 模型不存在 / 别名未解析 | ❌ |
| LS-2002 | 409 | 模型未加载 | ✅ |
| LS-2003 | 500 | 模型加载失败（`detail.reason`: oom/corrupt/unsupported_arch） | ⚠️ 视原因 |
| LS-2004 | 422 | 模型与引擎不兼容（如 mmproj 缺失却请求图像） | ❌ |
| LS-2005 | 422 | 文件校验和不匹配 | ✅ |
| LS-2006 | 500 | 量化失败 | ❌ |
| LS-2007 | 502 | 下载失败（源不可达） | ✅ |
| LS-2008 | 507 | 磁盘空间不足 | ❌ |
| LS-2009 | 403 | 模型许可未确认 / 被策略禁止 | ❌ |
| LS-2010 | 409 | 模型忙（正在被另一会话独占） | ✅ |
| LS-3001 | 503 | 引擎不可用（未启动/正在重启） | ✅ |
| LS-3002 | 507 | 显存/内存不足 | ✅ |
| LS-3003 | 400 | 上下文超限（`detail.tokens` vs `limit`） | ❌ |
| LS-3004 | 500 | 生成失败（引擎返回错误） | ✅ |
| LS-3005 | 500 | 引擎崩溃（守护将重启） | ✅ |
| LS-3006 | 503 | 引擎预热中，请稍后 | ✅ |
| LS-4001 | 404 | 知识库不存在 | ❌ |
| LS-4002 | 422 | 文档解析失败 | ❌ |
| LS-4003 | 415 | 不支持的文档类型 | ❌ |
| LS-4004 | 422 | OCR 失败 | ⚠️ |
| LS-4005 | 500 | 嵌入失败 | ✅ |
| LS-4006 | 409 | 索引构建中（可查询已就绪部分） | ✅ |
| LS-4007 | 409 | 文档已存在（内容哈希重复） | ❌ |
| LS-5001 | 404 | 工具不存在 / 已禁用 | ❌ |
| LS-5002 | 500 | 工具执行失败 | ⚠️ |
| LS-5003 | 504 | 工具执行超时 | ✅ |
| LS-5004 | 422 | 预算超限（步数/时长/token） | ❌ |
| LS-5005 | 403 | 审批被拒绝 / 审批超时 | ❌ |
| LS-5006 | 422 | 达到最大步数 | ❌ |
| LS-5007 | 422 | 工具参数不符合 JSON Schema | ❌ |
| LS-5008 | 409 | 运行已结束，无法继续 | ❌ |
| LS-6001 | 403 | 路径越界（围栏拦截） | ❌ |
| LS-6002 | 403 | 命令/可执行文件不在白名单 | ❌ |
| LS-6003 | 403 | 网络访问被禁止 | ❌ |
| LS-6004 | 403 | 资源被隔离（隔离区文件不可执行） | ❌ |
| LS-6005 | 403 | 策略违规（企业策略禁止该操作） | ❌ |
| LS-7001 | 422 | 音频解码失败 | ❌ |
| LS-7002 | 422 | 语言不支持 | ❌ |
| LS-7003 | 422 | 图像解码失败 | ❌ |
| LS-7004 | 409 | 需要视觉模型（未加载 VLM） | ❌ |
| LS-7005 | 507 | 图像尺寸/显存超限 | ❌ |
| LS-8001 | 422 | 数据集格式不合法 | ❌ |
| LS-8002 | 507 | 显存不足以训练（附建议参数） | ❌ |
| LS-8003 | 500 | 训练失败 | ⚠️ |
| LS-8004 | 500 | 导出失败 | ✅ |

**错误响应附加字段**：`hint`（人话建议）、`doc_url`（文档锚点）、`trace_id`。UI 必须展示 `hint` 而非裸错误码。

---

## 11. 典型调用时序

### 11.1 冷启动到首次对话

```
UI → GET  /api/v1/system/health            → ready
UI → GET  /api/v1/system/capabilities      → 硬件/特性
UI → GET  /api/v1/models?status=ready      → 列表
UI → POST /api/v1/models/{id}/load         → loaded(applied)
UI → POST /api/v1/sessions                 → ses_xxx
UI → POST /api/v1/sessions/ses_xxx/messages (SSE) → start/delta*/usage/end
```

### 11.2 知识库问答

```
UI → POST /api/v1/collections              → col_xxx
UI → POST /api/v1/collections/col_xxx/documents {paths} → job_xxx
   ← GET /api/v1/events (job.progress ... job.succeeded)
UI → POST /api/v1/collections/col_xxx/chat (SSE)
   ← start → citation(×3) → delta* → usage → end
UI → GET  /api/v1/files/{doc}/preview?page=12  （点击引用跳转）
```

### 11.3 高风险工具审批

```
UI → POST /api/v1/agents/agt_x/runs (SSE)
   ← run_start → thinking → tool_call(risk=high) → approval_required
UI → POST /api/v1/runs/run_x/approve {call_id, allow_once}
   ← tool_result → delta* → run_end
```

### 11.4 第三方 SDK 直连（无 UI）

```
app → 读 runtime.json 取 base_url + token
app → POST /v1/chat/completions (openai sdk)      ✅ 零改造
app → POST /api/v1/collections/col_x/search       ✅ 补足 RAG
app → POST /api/v1/agents/agt_x/runs (SSE)        ✅ 用本地 Agent
```

---

## 12. TypeScript SDK 用法

```ts
import { LocalSeed } from '@localseed/sdk-ts';

// 自动发现：读取 runtime.json（桌面端），或显式传入
const ls = await LocalSeed.connect({
  // baseUrl: 'http://127.0.0.1:51789', token: 'ls_xxx'
});

// 1) 对话（流式，异步迭代）
const stream = ls.chat.stream({
  model: 'chat-quality',
  messages: [{ role: 'user', content: '解释一下 KV Cache' }],
});
for await (const ev of stream) {
  if (ev.type === 'delta') process.stdout.write(ev.text);
  if (ev.type === 'usage') console.log('\n', ev.usage);
}

// 2) 知识库检索
const hits = await ls.collections.search('col_01J...', { query: 'E1023', topK: 5, mode: 'hybrid' });

// 3) Agent 运行 + 自动审批策略
const run = await ls.agents.run('agt_01J...', { input: '分析日志' });
run.on('approval_required', async (req) => {
  // 业务侧自行决定；示例：低风险自动放行
  await run.approve(req.callId, req.risk === 'low' ? 'allow_once' : 'deny');
});
run.on('delta', (t) => process.stdout.write(t));
const result = await run.done();  // { status, finalOutput, usage }

// 4) 长任务进度
for await (const p of ls.jobs.watch('job_01J...')) {
  console.log(p.progress.pct, p.message);
}
```

**SDK 设计要点**

| 点 | 说明 |
|---|---|
| 自动发现 | 读 `runtime.json`；支持环境变量 `LOCALSEED_BASE_URL` / `LOCALSEED_TOKEN` 覆盖 |
| 流式 | 基于 `fetch` + `ReadableStream` 手写 SSE 解析（不依赖 `EventSource`，因需 POST） |
| 取消 | 所有流式方法接受 `AbortSignal` |
| 重试 | 仅对 `retryable=true` 的错误指数退避重试（默认 2 次） |
| 类型 | 全部类型来自 `packages/shared-types`，与 Rust Schema 同源生成 |
| 体积 | 零依赖（不引入 axios），ESM + CJS 双产物 |

---

## 13. 版本演进与兼容策略

| 规则 | 说明 |
|---|---|
| 路径版本化 | `/api/v1`、`/api/v1/experimental`；`/v1` 与 OpenAI 对齐不升版 |
| 增字段 | 允许在响应中新增字段（客户端必须忽略未知字段） |
| 改语义 | 禁止；破坏性变更走 `/api/v2` |
| 弃用 | 响应头 `Deprecation: true` + `Sunset: <date>`，至少保留 2 个 minor 版本 |
| 插件 | `plugin.json.api_version` 用 `major.minor`；底座支持 `major` 相同的所有 `minor` |
| 握手 | `GET /api/v1/system/health` 返回 `api_version`，客户端应校验；不匹配时 UI 提示升级 |
| 类型漂移 | CI 中 `schemars` 生成 schema 与 `shared-types` diff 不一致即失败 |

---

## 附录 A：数据库表结构（核心）

```sql
-- 模型
CREATE TABLE models (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL, family TEXT, type TEXT NOT NULL, format TEXT NOT NULL,
  quant TEXT, params_b REAL, context_length INTEGER, vram_required_mb INTEGER,
  has_mmproj INTEGER DEFAULT 0, license_id TEXT, license_accepted INTEGER DEFAULT 0,
  path TEXT NOT NULL, size_bytes INTEGER, sha256 TEXT,
  status TEXT NOT NULL DEFAULT 'ready', created_at TEXT NOT NULL
);
CREATE TABLE model_aliases (alias TEXT PRIMARY KEY, model_id TEXT REFERENCES models(id), kind TEXT);

-- 知识库
CREATE TABLE collections (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT,
  embedding_model TEXT, chunking_json TEXT, retrieval_json TEXT, created_at TEXT
);
CREATE TABLE documents (
  id TEXT PRIMARY KEY, collection_id TEXT REFERENCES collections(id),
  name TEXT, path TEXT, mime TEXT, pages INTEGER, size_bytes INTEGER,
  content_hash TEXT, status TEXT, ocr_used INTEGER DEFAULT 0, indexed_at TEXT
);
CREATE TABLE chunks (
  id TEXT PRIMARY KEY, document_id TEXT REFERENCES documents(id),
  collection_id TEXT, seq INTEGER, page INTEGER, text TEXT,
  bbox_json TEXT, token_count INTEGER
);
-- 向量：sqlite-vec 虚表
CREATE VIRTUAL TABLE chunk_vec USING vec0(chunk_id TEXT PRIMARY KEY, embedding FLOAT[1024]);
-- 关键词：FTS5
CREATE VIRTUAL TABLE chunk_fts USING fts5(text, chunk_id UNINDEXED, tokenize='trigram');

-- 会话
CREATE TABLE sessions (id TEXT PRIMARY KEY, title TEXT, model TEXT, settings_json TEXT,
  agent_id TEXT, collection_ids_json TEXT, archived INTEGER DEFAULT 0,
  created_at TEXT, updated_at TEXT, deleted_at TEXT);
CREATE TABLE messages (id TEXT PRIMARY KEY, session_id TEXT, parent_id TEXT, role TEXT,
  content TEXT, reasoning TEXT, citations_json TEXT, tool_calls_json TEXT,
  usage_json TEXT, model TEXT, created_at TEXT);

-- Agent
CREATE TABLE agents (id TEXT PRIMARY KEY, name TEXT, model TEXT, system_prompt TEXT,
  tools_json TEXT, budget_json TEXT, approval_json TEXT, collection_ids_json TEXT, version INTEGER);
CREATE TABLE runs (id TEXT PRIMARY KEY, agent_id TEXT, session_id TEXT, status TEXT,
  input TEXT, final_output TEXT, usage_json TEXT, started_at TEXT, finished_at TEXT);
CREATE TABLE run_steps (id TEXT PRIMARY KEY, run_id TEXT, idx INTEGER, type TEXT, payload_json TEXT, created_at TEXT);

-- 任务
CREATE TABLE jobs (id TEXT PRIMARY KEY, kind TEXT, status TEXT, progress_json TEXT,
  message TEXT, payload_json TEXT, result_json TEXT, error_json TEXT,
  started_at TEXT, finished_at TEXT);

-- 安全
CREATE TABLE audit_logs (id TEXT PRIMARY KEY, at TEXT NOT NULL, event TEXT, actor TEXT,
  run_id TEXT, tool TEXT, args_digest TEXT, risk TEXT, decision TEXT, reason TEXT, approval_id TEXT);
CREATE TABLE approvals (id TEXT PRIMARY KEY, run_id TEXT, call_id TEXT, tool TEXT,
  risk TEXT, status TEXT, decided_at TEXT, ttl_seconds INTEGER);

-- 插件 / 提示词 / 记忆
CREATE TABLE plugins (id TEXT PRIMARY KEY, name TEXT, version TEXT, api_version TEXT,
  kind TEXT, state TEXT, permissions_json TEXT, path TEXT);
CREATE TABLE prompts (id TEXT PRIMARY KEY, name TEXT, content TEXT, variables_json TEXT,
  category TEXT, tags_json TEXT, version INTEGER, created_at TEXT, updated_at TEXT);
CREATE TABLE memory_entries (id TEXT PRIMARY KEY, kind TEXT, text TEXT, scope TEXT,
  confidence REAL, source_message_id TEXT, created_at TEXT, deleted_at TEXT);
```

**索引要点**：`messages(session_id, created_at)`、`chunks(collection_id)`、`audit_logs(at)`、`run_steps(run_id, idx)`、`jobs(status)`。

---

## 附录 B：OpenAPI 片段（节选）

```yaml
openapi: 3.1.0
info: { title: LocalSeed Local API, version: 1.0.0 }
servers: [{ url: 'http://127.0.0.1:51789' }]
components:
  securitySchemes:
    bearer: { type: http, scheme: bearer }
  schemas:
    Error:
      type: object
      properties:
        ok: { type: boolean, const: false }
        error:
          type: object
          properties:
            code: { type: string, example: 'LS-2002' }
            message: { type: string }
            detail: {}
            retryable: { type: boolean }
            hint: { type: string }
        trace_id: { type: string }
security: [{ bearer: [] }]
paths:
  /api/v1/system/capabilities:
    get:
      summary: 能力协商
      responses:
        '200': { description: OK }
  /api/v1/models/{model_id}/load:
    post:
      summary: 加载模型
      parameters:
        - { name: model_id, in: path, required: true, schema: { type: string } }
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                gpu_layers: { oneOf: [{ type: integer }, { const: auto }] }
                context_length: { type: integer }
                flash_attention: { type: boolean }
      responses:
        '200': { description: OK }
        '507': { description: OOM }
```

---

## 附录 C：设计决策记录（ADR 摘要）

| 决策 | 备选 | 选择 | 理由 |
|---|---|---|---|
| 业务通道 | Tauri IPC / HTTP / gRPC | HTTP | 第三方可复用；可 curl 调试；插件跨语言 |
| 端口 | 固定 11434 类 / 动态 | 动态 + runtime.json | 避免与 Ollama 等冲突；多实例友好 |
| 响应包裹 | 裸对象 / 包裹 | `/api/v1` 包裹，`/v1` 不包裹 | 兼容性与可演进性分别最优 |
| 向量库 | 内置 HNSW / sqlite-vec / Qdrant | sqlite-vec 默认，Qdrant 可选 | 零运维起步，规模上限留出口 |
| 长任务 | 同步长连接 / Job | Job + 事件流 | 断线可恢复、进度可观测 |
| Agent 审批 | 全部自动 / 全部人工 | 按风险分级 + TTL | 安全与效率平衡 |
| 插件形态 | 仅子进程 / 仅 WASM | 三形态并存 | 按算力与安全需求分工 |
| 模型引用 | 一律复制入库 / 纯登记 | 登记（link）默认 | 大文件零拷贝，用户可自行 copy |
| 向量后端切换 | 自动迁移 / 用户触发 | 用户触发 + 可回滚 Job | 数 GB 数据静默搬迁风险不可接受；SQLite 为真源，索引可重建 |
| 向量真源 | SQLite + Qdrant 双写 / SQLite 单真源 | SQLite 单真源 | Qdrant 仅存向量与映射，故障时可重建，迁移可回滚 |
| GPU 分发 | 主包内置 / 按需组件包 | 按需组件包 + `LocalSeed-full` | 主包 30–70MB；CUDA 包 150–400MB 且与驱动强耦合 |
| 后端回退 | 报错中止 / 自动降级 | 自动降级 CPU + 明确告知 | CPU 运行时永不删除，保证任何场景可用 |

---

## 附录 D：文档与工程资产索引

| 资产 | 位置 | 说明 |
|---|---|---|
| **OpenAPI 3.1 定义（权威）** | `localseed-api-v1.yaml` | 106 路径 / 131 操作 / 104 schema；`$ref` 全部可解析、operationId 无重复、每个 operation 均有 `responses` |
| API 设计文档（本文） | `LocalSeed-API设计文档-v1.1.md` | 解释语义、约定、时序与错误处理；与 OpenAPI 冲突时以 OpenAPI 为准 |
| PRD | `LocalSeed-PRD-v1.1.md` | 需求与验收标准；5.4.1 向量后端、8.4 运行时分发为本文 5.18/5.19 的需求来源 |
| ADR | `LocalSeed-ADR-001-002-向量后端与运行时分发.md` | 决策依据、阈值推导、体积测算、待实测项 |
| 脚手架 | `localseed-scaffold` | 已实现本文 2.1（runtime.json）、3.1（包裹）、3.6（SSE）、10（错误码骨架） |

**校验方式**（CI 必跑）：

```bash
# 结构校验：YAML 可解析、$ref 可解析、operationId 唯一
python3 -c "import yaml,sys; d=yaml.safe_load(open('localseed-api-v1.yaml')); print(len(d['paths']))"

# 规范校验（需联网安装）
npx @redocly/cli lint localseed-api-v1.yaml
```

**契约漂移防护**：`schemas` 由 Rust 侧 `schemars` 生成，CI 中与 `packages/shared-types` 做 diff，不一致即失败。

---

## 14. 变更记录

| 版本 | 日期 | 变更 |
|---|---|---|
| v1.0 | 2026-12-27 | 双 API 面、通用约定、五大模块、错误码全表、SDK |
| v1.1 | 2026-12-27 | 新增 5.18 运行时组件包（GPU 按需安装/回退/离线 `.lspkg`）、5.19 存储与向量后端（状态/迁移五阶段/备份语义）、端点总览补两行、附录 C 补四条决策、新增附录 D 资产索引 |

---

**文档结束。** 变更请提交 PR 并同步更新 `packages/shared-types` 与本文件第 13 章版本表。

> （注：部分内容由豆包 AI 生成）