# LocalSeed 产品需求文档（PRD）

| 项 | 内容 |
|---|---|
| 产品名称 | LocalSeed |
| 文档版本 | v1.1 |
| 文档类型 | PRD（产品需求文档） |
| 配套文档 | 《LocalSeed 底座 API 设计文档 v1.1》、OpenAPI 3.1 定义 `localseed-api-v1.yaml`（131 个接口，机器可校验）、ADR-001/002《向量后端与运行时分发》、脚手架 `localseed-scaffold` |
| 技术栈 | Vue 3（最新） + TypeScript（最新） + Rust（最新稳定版） + SCSS（最新） + Tauri 2.0 + Vite 6 |
| 交付形态 | 纯桌面端应用（Windows / macOS / Linux），不含 Web 端、移动端、服务端部署形态 |
| 产品定位 | 本机离线开源 AI 应用底座（Base / Runtime），面向二次开发 |

---

## 1. 产品概述

### 1.1 一句话定义

**LocalSeed 是一台"本机 AI 操作系统"**：以 Tauri 2 桌面应用为外壳，以 Rust 编写的本地推理网关 + 模型运行时为内核，把「模型 / 知识库 / Agent / 多模态 / 插件 / 沙箱审计」封装成一套可被第三方二次开发调用的底座，全部能力在本机离线运行、数据不出机。

### 1.2 要解决的问题

| 现状痛点 | 具体表现 |
|---|---|
| 工具碎片化 | 聊天用一个软件、RAG 用一个软件、绘图用一个、语音用一个，模型各存一份，显存互相打架 |
| 无法二次开发 | 大多数本机 AI 客户端是"成品软件"，没有稳定 API、没有插件协议，企业/开发者无法在其上做自己的业务应用 |
| 云端依赖 | 主流方案默认联网，涉密与隐私场景不可用；断网即废 |
| 模型资产管理混乱 | GGUF / Safetensors 来源杂、量化参数不明、重复下载、磁盘膨胀 |
| Agent 不安全 | 本机 Agent 直接执行 Shell / 读写任意路径，缺少审批、路径围栏、审计 |
| 平台割裂 | Electron 体积大、跨平台体验不一致，Linux 支持普遍敷衍 |

### 1.3 产品定位与差异化

LocalSeed **不是"又一个本地聊天客户端"，而是一个可被二次开发的底座**。参照物与差异：

| 对比对象 | 定位 | LocalSeed 差异 |
|---|---|---|
| Ollama | 推理命令行 + 服务 | 有完整桌面 UI、RAG、Agent、沙箱审计、插件体系；提供 OpenAI 兼容 + 原生扩展双层 API |
| LM Studio | 桌面客户端（闭源） | 开源、可二次开发、有插件协议与 SDK、有安全沙箱 |
| AnythingLLM | 单场景 RAG 应用（Electron） | 底座化：RAG 只是其中一个模块，其他场景以插件方式接入 |
| Jan | 本地聊天客户端 | 定位为运行时/底座，强调网关能力与可嵌入性；提供企业策略与审计 |
| Dify / RAGFlow | 服务端平台（Docker） | 单机单进程、零运维、离线、桌面原生体验 |

**核心差异点（护城河）三条：**
1. **双通道 API**：本机 HTTP 网关（`127.0.0.1` + Token）对第三方开放，任何语言、任何进程都能把 LocalSeed 当"本地 OpenAI + 本地 RAG + 本地 Agent 运行时"用；Tauri IPC 只承担宿主能力（窗口/文件/托盘/更新）。
2. **插件化垂直应用**：行业应用（CAD / 医疗文献 / 法律 / 教育 / 工控）不进主程序，全部以插件（sidecar / WASM / UI）形式安装，主程序保持轻。
3. **默认安全**：路径围栏、命令白名单、默认禁网、工具审批、全量审计日志，把"本机 Agent"从玩具变成可交付给企业的能力。

### 1.4 目标用户

| 用户类型 | 典型身份 | 核心诉求 | 关键功能 |
|---|---|---|---|
| 超级个体 AI | 独立开发者、自媒体、设计师、顾问 | 一台笔记本上跑完整 AI 工作流，数据不外泄，能自己改 | 全功能 UI + 插件开发 + SDK |
| 个人创业者 | 小团队创始人、行业解决方案售卖者 | 用底座快速拼出行业产品，白牌交付 | 插件协议 + 白牌构建 + 离线安装包 |
| 中小企业 | 制造业、律所、医院信息科、学校 | 内网离线、合规审计、可控成本 | 企业策略模板 + 审计导出 + 局域网模型库 |
| 二次开发者 | 前端/全栈工程师 | 用 Vue/TS 熟悉的技术栈扩展 UI | Vue 组件扩展点 + TS SDK + 类型生成 |

### 1.5 非目标（明确不做）

- ❌ 不做云端 SaaS、不做账号体系与远程同步（仅可选局域网共享目录）。
- ❌ 不做模型训练平台级能力（只做 LoRA 微调 + 评估，不做全参训练、不做分布式）。
- ❌ 不做视频生成（文生视频显存门槛与体验不匹配桌面端；v1 只做视频"理解"：抽帧 + ASR + VLM 摘要）。
- ❌ 不做在线模型市场交易、不做内容分发。
- ❌ 不内置任何需要联网鉴权的闭源模型。
- ❌ 不做移动端、不做 Web 部署形态。

---

## 2. 产品目标与成功指标

### 2.1 版本目标

| 阶段 | 目标 | 判定标准 |
|---|---|---|
| M1 可用 | 文本 LLM + RAG + 语音双链路打通 | 断网环境下，从安装到"用自己文档问答"全流程无网络请求 |
| M2 好用 | 多模态 + Agent + 插件 | 第三方开发者按文档 1 天内写出一个能跑的工具插件 |
| M3 可交付 | 微调 + 企业策略 + 审计 | 通过一次内部安全评审，可在内网批量部署（MSI + GPO 静默安装） |

### 2.2 关键指标（North Star 与护栏）

| 类别 | 指标 | 目标 |
|---|---|---|
| 北极星 | 周活"二次开发调用次数"（外部进程通过网关调用 API 的次数） | M2 后 ≥ 总调用量 30% |
| 体验 | 冷启动到可交互 | P95 < 3s（不含模型加载） |
| 体验 | 首 Token 延迟 | 7B-Q4、16GB 内存 CPU 机器 ≤ 2.5s |
| 体验 | 生成速度 | 7B-Q4 CPU ≥ 8 tok/s；同模型 GPU ≥ 25 tok/s |
| 体验 | 空闲内存占用（未加载模型） | < 300 MB |
| 质量 | RAG 引用可溯源率 | 100%（每条回答必须带页码/段落定位） |
| 质量 | 索引吞吐 | 100 页 PDF 文本层文档 < 3 min（16 核 CPU） |
| 安全 | 越权文件访问拦截率 | 100%（路径围栏不放过任何相对路径穿越） |
| 安全 | 高危工具默认审批覆盖率 | 100% |
| 稳定 | sidecar 崩溃后自愈成功率 | ≥ 99%，恢复 < 10s |
| 体积 | 安装包（不含模型） | ≤ 80 MB |

---

## 3. 名词定义

| 术语 | 定义 |
|---|---|
| 底座 / Base | LocalSeed 本体，含宿主壳、本地网关、运行时管理、存储 |
| 运行时（Runtime） | 实际执行推理的子进程，如 llama-server、whisper-server、sd、piper |
| 引擎（Engine） | 对某一类运行时的统一抽象（chat / embedding / rerank / asr / tts / image / vision） |
| 模型库（Model Library） | 本机模型资产仓库，统一元信息、校验和、别名、标签 |
| 集合（Collection） | 知识库的逻辑单元，对应一套切分 + 嵌入 + 索引配置 |
| 工具（Tool） | Agent 可调用的原子能力，有 JSON Schema 入参、风险等级与权限声明 |
| 插件（Plugin） | 第三方行业应用包，向底座注册工具与可选 UI |
| 运行（Run） | 一次 Agent 执行实例，有预算、步骤、事件流、轨迹 |
| 审批（Approval） | 高风险工具调用前由用户确认的机制，可"单次/本会话/永久"授权 |
| 围栏（Jail） | 限定文件、命令、网络访问范围的沙箱策略 |

---

## 4. 产品架构与技术栈

### 4.1 分层架构

```
┌──────────────────────────────────────────────────────────────┐
│ 渲染层  Vue 3 + TypeScript + SCSS + Pinia + Vue Router        │
│        运行于 WebView2(Win) / WKWebView(macOS) / WebKitGTK(Linux)│
│        ├ features: chat / rag / agent / media / model /        │
│        │           finetune / prompt / plugin / settings       │
│        └ @localseed/sdk-ts（fetch + SSE，经本地网关）           │
├──────────────────────────────────────────────────────────────┤
│ 宿主层  Tauri 2.0 (Rust) — LocalSeed 主进程                    │
│        ├ 宿主能力：窗口/托盘/单实例/文件选择/深链/更新/通知      │
│        ├ capabilities 权限声明（最小授权原则）                  │
│        ├ 本地网关 axum：127.0.0.1:<随机端口> /v1 + /api/v1      │
│        ├ 核心服务：模型库·调度器·路由·队列·RAG·Agent·沙箱·审计  │
│        └ 进程守护：sidecar 生命周期、健康探针、重启、日志聚合    │
├──────────────────────────────────────────────────────────────┤
│ 运行时层 sidecar 子进程（崩溃隔离，可独立升级）                  │
│        llama-server(LLM/VLM/embed/rerank) · whisper-server(ASR) │
│        sd(文生图) · piper(TTS) · python-worker(可选：LoRA/解析)  │
└──────────────────────────────────────────────────────────────┘
        存储：SQLite(元数据+会话+审计) · sqlite-vec 或 Qdrant(向量)
```

### 4.2 关键技术决策（及理由）

| 决策 | 选择 | 理由 |
|---|---|---|
| 桌面壳 | Tauri 2.0 | 安装包小（WebView 复用系统）、Rust 侧可承载重逻辑、原生多平台打包 |
| 推理方式 | sidecar 子进程 + 本地 HTTP | 崩溃隔离；不同平台可用不同编译产物（Metal / CUDA / Vulkan / CPU）；运行时独立升级；避免 FFI 版本地狱 |
| 网关实现语言 | Rust（axum + tokio） | 单二进制无 Node 依赖；进程管理/Qt 级别不可用；便于直接接 SQLite、向量扩展、OS 沙箱 API |
| 前端与推理解耦 | 前端只连本地网关，不直接摸模型 | 保证"任何进程都能复用同一底座"，这是底座化的前提 |
| 元数据存储 | SQLite（WAL） | 单文件、可备份、事务、支持 FTS5 全文检索做关键词召回 |
| 向量存储 | 默认 sqlite-vec（嵌入式），可选 Qdrant sidecar | 小规模零运维；大规模（>100 万 chunk）可切 Qdrant |
| 沙箱 | OS 原生：Windows Job Object + 受限令牌；macOS sandbox-exec + entitlements；Linux Landlock + seccomp + bubblewrap | 不自研 VM，成本与收益不匹配 |
| 前端构建 | Vite 6 + TS | 与 Tauri 官方模板一致，HMR 顺畅 |
| 样式 | SCSS + Design Token（CSS 变量） | 主题/白牌定制需要 Token 层，SCSS 只做 mixin 与编译期能力 |

### 4.3 目录结构（已裁剪为"仅桌面端"）

> 已删除：Web 部署配置（Docker / Nginx / Vercel）、移动端（android / ios / mobile 配置）、SSR / Node 服务端入口、PWA 清单与 Service Worker。仅保留桌面构建链路。

```
LocalSeed/
├── apps/
│   └── desktop/                       # 唯一交付形态：桌面应用
│       ├── index.html
│       ├── vite.config.ts             # 端口固定、HMR、TAURI_ENV_* 注入
│       ├── tsconfig.json
│       ├── src/                       # Vue 3 渲染层
│       │   ├── main.ts
│       │   ├── App.vue
│       │   ├── router/
│       │   ├── stores/                # Pinia
│       │   ├── api/                   # @localseed/sdk-ts 实例与拦截器
│       │   ├── components/            # 通用 UI（Button/Table/Markdown/Code/Chart）
│       │   ├── features/
│       │   │   ├── chat/              # 对话与会话
│       │   │   ├── rag/               # 知识库
│       │   │   ├── agent/             # 智能体与运行轨迹
│       │   │   ├── media/             # ASR / TTS / VLM / 文生图
│       │   │   ├── model/             # 模型库与运行时
│       │   │   ├── finetune/          # 数据集与 LoRA
│       │   │   ├── prompt/            # 提示词
│       │   │   ├── plugin/            # 插件管理与插件 UI 宿主
│       │   │   └── settings/          # 设置、策略、审计
│       │   ├── styles/                # SCSS
│       │   │   ├── tokens/_color.scss / _space.scss / _type.scss
│       │   │   ├── mixins/
│       │   │   └── themes/light.scss / dark.scss
│       │   ├── i18n/                  # zh-CN / en-US
│       │   └── utils/
│       └── src-tauri/                 # Rust 宿主
│           ├── Cargo.toml
│           ├── tauri.conf.json
│           ├── capabilities/default.json
│           ├── entitlements/macos.plist
│           ├── icons/
│           ├── binaries/              # sidecar 产物（按 triple 命名）
│           │   ├── llama-server-x86_64-pc-windows-msvc.exe
│           │   ├── llama-server-aarch64-apple-darwin
│           │   └── ...
│           ├── resources/             # 内置提示词模板、工具清单、JSON Schema
│           └── src/
│               ├── main.rs
│               ├── app.rs             # 生命周期/托盘/单实例/深链
│               ├── commands/          # IPC：dialog / fs / window / updater
│               ├── gateway/           # axum 路由 /v1 与 /api/v1
│               ├── runtime/           # 端口分配、token、sidecar 守护
│               ├── models/            # GGUF 解析、库、下载、量化
│               ├── inference/         # 引擎适配层
│               ├── rag/               # 解析、切分、嵌入、检索、重排
│               ├── agent/             # 编排、工具、预算、审批
│               ├── security/          # 围栏、权限、审计、加密
│               └── store/             # SQLite 迁移与仓储
├── crates/                            # 可复用 Rust 库（不依赖 Tauri）
│   ├── ls-core/                       # 通用类型、错误、ID、配置
│   ├── ls-gateway/                    # 网关与 OpenAPI
│   ├── ls-rag/
│   ├── ls-agent/
│   └── ls-store/
├── packages/
│   ├── sdk-ts/                        # 前端/第三方 TS SDK
│   ├── shared-types/                  # JSON Schema → TS 类型（自动生成）
│   └── ui/                            # 内部组件库（可选）
├── scripts/                           # 拉取/构建 sidecar、签名、公证、打包
├── docs/
└── .github/workflows/build.yml        # win / mac / linux 三平台矩阵
```

**结构约束（工程红线）**
1. `crates/*` 不得依赖 `tauri`，保证核心逻辑可被 CLI、测试、未来其他壳复用。
2. `apps/src-tauri` 不得包含业务算法，只做装配与适配。
3. 前端不得直接 `fetch` 外部网络，所有出网必须经 Rust 侧策略校验（默认全禁）。
4. 任何 sidecar 的路径只能通过 `runtime/` 模块的统一解析获取，禁止硬编码。

---

## 5. 功能需求

> 优先级：P0 = M1 必须有；P1 = M2；P2 = M3。
> 每条需求含验收标准（AC），作为测试与验收依据。

### 5.1 桌面宿主与运行时（FR-HOST）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-HOST-01 | 三平台纯桌面构建，产物仅：`.msi` / `.exe`(NSIS) / `.dmg` / `.deb` / `.rpm` | P0 | 三平台 CI 各产出对应包；安装后在目标系统可启动、可卸载 |
| FR-HOST-02 | 单实例运行 + 托盘常驻 + 关闭到托盘 | P0 | 二次启动唤起已有窗口；托盘菜单含"打开主界面/暂停推理/退出" |
| FR-HOST-03 | 首次启动引导：硬件探测（CPU/内存/GPU 后端/显存）→ 推荐可跑模型 → 选择数据目录 | P0 | 探测结果与系统信息一致；推荐不高于显存/内存容量 |
| FR-HOST-04 | 离线全链路可用：断网完成安装→对话→文档问答→语音转写 | P0 | 全程抓包零外发请求（除用户显式允许的域名） |
| FR-HOST-05 | 运行时守护：sidecar 退出/崩溃自动重启，最大重试 N 次后 UI 明确降级提示 | P0 | 手动 kill 进程后 10s 内自动恢复；重试超限有明确错误页 |
| FR-HOST-06 | 离线更新：支持导入本地离线更新包，校验签名后升级 | P1 | 断网环境可完成升级；签名不符拒绝安装 |
| FR-HOST-07 | 深链 `localseed://` 打开指定会话/知识库/插件 | P2 | 系统浏览器点击链接能跳转到应用内指定页面 |
| FR-HOST-08 | 崩溃上报（本地文件 + 用户可选导出，不联网） | P1 | 崩溃后生成可读 dump 摘要，用户可一键打包诊断包 |

### 5.2 模型工程配套（FR-MODEL）— 底座必备

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-MODEL-01 | 模型导入：本地文件/目录、拖拽、局域网共享路径 | P0 | 导入后能读出参数规模、量化类型、上下文长度、是否含 mmproj |
| FR-MODEL-02 | 离线下载器：支持"给出模型文件列表 → 从本地镜像/局域网 HTTP 源拉取"，断点续传、SHA256 校验 | P0 | 断网续传成功；校验失败给出明确提示并可重试 |
| FR-MODEL-03 | GGUF 元信息解析（架构、层数、head 数、量化、tokenizer、模板） | P0 | 与 `llama.cpp` 自身解析结果一致 |
| FR-MODEL-04 | 量化转换：FP16/BF16 → Q4_K_M / Q5_K_M / Q8_0 等，转换任务可排队、可取消 | P1 | 转换成功可用；任务失败可看日志 |
| FR-MODEL-05 | 显存/内存调度：自动推荐 GPU offload 层数、模型空闲自动卸载、LRU 淘汰、并发队列 | P0 | 8GB 显存下 7B-Q4 可跑；切换模型不 OOM |
| FR-MODEL-06 | 模型资产治理：别名、标签、收藏、体积统计、重复文件检测、一键清理 | P1 | 重复模型可识别并合并引用 |
| FR-MODEL-07 | 模型许可证提示：识别并展示模型许可（Apache-2.0 / Llama 社区协议 / 自定义），首次使用需确认 | P0 | 使用受限模型时弹窗展示条款摘要 |
| FR-MODEL-08 | Safetensors 导入：识别为"需转换"，引导使用可选 Python 组件或提示下载 GGUF 版本 | P1 | 不支持的格式给出明确出路，不静默失败 |
| FR-MODEL-09 | 推理后端组件包：安装包只内置 CPU 版 runtime；GPU 后端（Metal / CUDA / Vulkan / DirectML）作为独立组件包按需安装，支持在线下载与 `.lspkg` 离线导入 | P1 | 安装成功后引擎切换到新后端；启动失败自动回退 CPU 并明确告知原因 |
| FR-MODEL-10 | 组件包清单与兼容性：清单含 `min_driver`、`min_vram_gb`、`sha256`、签名；不满足门槛时不推荐安装 | P1 | 驱动版本过低时该包显示"不可用"而非安装后崩溃 |
| FR-MODEL-11 | 后端回退：CPU 运行时永不删除，作为兜底层 | P0 | 任何 GPU 异常场景都能在 10s 内以 CPU 恢复可用 |

### 5.3 推理服务网关（FR-GW）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-GW-01 | OpenAI 兼容端点：`/v1/chat/completions`、`/v1/completions`、`/v1/embeddings`、`/v1/models`、`/v1/audio/transcriptions`、`/v1/audio/speech`、`/v1/images/generations` | P0 | 直接用官方 `openai` SDK（`base_url` 指向本机）即可跑通对话与嵌入 |
| FR-GW-02 | 原生扩展端点 `/api/v1/*`：模型、RAG、会话、Agent、工具、审计、策略 | P0 | 见 API 设计文档，接口可用且类型完整 |
| FR-GW-03 | 多引擎注册与路由：按能力（chat/embed/asr…）+ 模型别名 + 优先级 + 失败降级 | P1 | 别名请求可命中指定模型；主模型失败自动切备用并留痕 |
| FR-GW-04 | 队列与限流：按模型并发上限、令牌桶、排队超时、请求取消 | P0 | 并发超限请求进入队列而非直接 500；客户端断开即释放资源 |
| FR-GW-05 | 本地鉴权：启动时生成随机 Token 写入 `runtime.json`，外部调用需携带 | P0 | 无 Token 请求返回 401；Token 不出现在日志明文 |
| FR-GW-06 | 用量统计：按模型/会话/日期统计 token 与耗时，本地可见可导出 | P1 | 数据与响应 `usage` 字段一致 |
| FR-GW-07 | 流式输出：SSE，支持 `[DONE]`、中途取消、错误事件 | P0 | 断流不悬挂，UI 能显示"已停止" |

### 5.4 知识库 / RAG（FR-RAG）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-RAG-01 | 文档导入：PDF、DOCX、PPTX、XLSX、CSV、TXT、MD、HTML、EPUB、代码文件；支持整目录批量 | P0 | 各格式均可解析出文本；表格保留行列结构 |
| FR-RAG-02 | 扫描件：文本层缺失时自动 OCR（本地 OCR 引擎，VLM OCR 可选） | P1 | 扫描版 PDF 可检索；OCR 置信度低的段落标注 |
| FR-RAG-03 | 切分策略：按标题结构 / 按固定 token + overlap / 自定义正则；代码块与表格不截断 | P0 | 切分结果可预览并手动调整 |
| FR-RAG-04 | 嵌入：本地嵌入模型（bge-m3 / nomic-embed / jina 系列），批量、可中止、失败重试 | P0 | 1000 chunk 嵌入可完成且内存不爆 |
| FR-RAG-05 | 检索：向量检索 + SQLite FTS5 关键词 + 混合融合 + 可选 rerank | P0 | 混合检索在自测集上召回优于单向量 |
| FR-RAG-06 | 引用溯源：回答内每条引用可跳转到原文页码/段落并高亮 | P0 | 点击引用定位到正确页与段落 |
| FR-RAG-07 | 增量索引：文档修改/删除后索引同步更新；重复导入去重（内容哈希） | P0 | 同一文件重复导入不产生重复 chunk |
| FR-RAG-08 | 知识库级配置：切分参数、嵌入模型、检索模式、top_k、融合权重 | P1 | 变更后新建索引任务并可回滚到旧索引 |
| FR-RAG-09 | 索引任务可观测：进度、已处理页数、失败文件清单、一键重试失败项 | P0 | 中断后可续跑 |
| FR-RAG-10 | 向量后端策略：默认嵌入式 sqlite-vec（零进程、随库备份）；达到阈值时**提示**可切换 Qdrant，**不自动迁移** | P0 | 达到阈值时出现带实际数据依据的提示卡片；用户可忽略且不再重复打扰 |
| FR-RAG-11 | 后端迁移：分批 upsert + 抽样比对（Jaccard ≥ 0.95）+ 原子切换；旧索引保留 7 天可回滚 | P1 | 迁移中断不切换，旧索引继续服务；回滚后查询结果与迁移前一致 |
| FR-RAG-12 | 备份语义：导出知识库只含源文档 + chunk 文本 + 配置，**不含向量** | P0 | 导出包约为索引体积的 1/5–1/10；导入后可确定性地重建索引 |
| FR-RAG-13 | 存储健康提示：展示 chunk 数、索引体积、近 7 天检索 P95 延迟，作为是否升级后端的判断依据 | P1 | 三个指标在存储页可见并可复制为诊断信息 |

#### 5.4.1 向量后端决策（内化自 ADR-001）

**默认 sqlite-vec，Qdrant 为可选 sidecar；切换由用户触发。** 三条硬规则：

1. **SQLite 是唯一真源**：chunk 文本、元数据、文件哈希全在 `localseed.db`，Qdrant 只存"向量 + chunk_id 映射"，任何时刻可从 SQLite 重建。
2. **不自动迁移**：达到阈值只提示，绝不偷偷搬动数 GB 数据。
3. **迁移可验证可回滚**：预检 → 分批 upsert → 抽样比对 → 原子切换 → 7 天回滚窗口。

> 关键事实：sqlite-vec 的 `vec0` 是**精确 kNN（分块线性扫描）**，不是 HNSW，延迟近似 O(N×dim)。因此阈值必须保守。

| chunk 数（1024 维 f32） | 向量原始体积 | 单次查询延迟（量级） | 结论 |
|---|---|---|---|
| 1 万 | 40 MB | 1–3 ms | 完全够用 |
| 10 万 | 400 MB | 10–30 ms | 体验良好 |
| 50 万 | 2 GB | 60–150 ms | 仍可用，进入提示区 |
| 100 万 | 4 GB | 150–400 ms | 明显影响交互 |
| 300 万+ | 12 GB+ | 秒级 | 必须换引擎 |

**提示触发条件（任一成立）**

| 条件 | 阈值 | 理由 |
|---|---|---|
| 单库 chunk 数 | > 500,000 | 延迟进入 100ms+ 区间 |
| 全库 chunk 总数 | > 1,000,000 | 内存与冷启动成本过高 |
| 检索 P95 延迟（近 7 天） | > 300 ms | 体验红线 |
| 并发检索 | > 4 路 | 线性扫描下 CPU 争抢 |
| 需要多租户/多库混合过滤 | 任意规模 | payload 过滤用 Qdrant 更省事 |

**备份语义**：导出知识库时导出"源文档 + chunk 文本 + 配置"，**不导出向量**——向量可由嵌入模型确定性重建，导出向量会让备份膨胀 5–10 倍，且更换嵌入模型后立即失效。UI 必须写清这一点，否则用户会误以为导出后可直接离线检索。

### 5.5 对话与会话（FR-CHAT）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-CHAT-01 | 多会话管理：新建/重命名/搜索/归档/删除；会话内消息全文检索 | P0 | 搜索命中并高亮 |
| FR-CHAT-02 | 流式对话、停止生成、重新生成、编辑上轮后重发、分支对话 | P0 | 分支不污染主线 |
| FR-CHAT-03 | 附件问答：图片（VLM）、PDF（临时 RAG）、音频（先 ASR 再答） | P1 | 三类附件均可参与本轮回答 |
| FR-CHAT-04 | 模型预设：温度/top_p/top_k/max_tokens/系统提示 保存为预设 | P1 | 切换预设立即生效并显示当前参数 |
| FR-CHAT-05 | 思考过程展示（推理模型）：可折叠、可关闭 | P1 | 不污染最终答案复制内容 |
| FR-CHAT-06 | 会话导出：Markdown / JSON（含引用与用量） | P1 | 导出内容可读、引用可追溯 |

### 5.6 Agent / 智能体（FR-AGENT）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-AGENT-01 | Agent 定义：模型、系统提示、工具白名单、最大步数、时长与 token 预算、审批策略 | P1 | 配置可保存为模板并复用 |
| FR-AGENT-02 | 运行与实时事件流：思考、工具调用、工具结果、引用、审批、结束 | P1 | UI 实时展示每一步，可中止 |
| FR-AGENT-03 | 工具审批：按风险等级触发，支持"仅本次/本会话/永久信任" | P1 | 拒绝后 Agent 能收到拒绝原因并调整策略 |
| FR-AGENT-04 | 预算控制：步数/时间/token 任一超限即终止并给出原因 | P1 | 超限有明确终止事件与提示 |
| FR-AGENT-05 | 轨迹记录与回放：完整记录每步输入输出，可导出 JSON | P1 | 回放能复现步骤序列 |
| FR-AGENT-06 | 多 Agent 编排：顺序 / 并行 / DAG（如"调研→撰写→审校"） | P2 | 至少 3 节点 DAG 可运行，失败节点可单独重试 |
| FR-AGENT-07 | 桌面 GUI Agent：截屏理解 + 有限操作（点击/输入），默认关闭，需显式开启并逐次审批 | P2 | 默认状态下不可用；开启后每步可见可中止 |

### 5.7 工具与安全沙箱（FR-TOOL / FR-SEC）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-TOOL-01 | 内置工具集：文件读写/列目录/glob/grep、SQLite 查询、文档解析、知识库检索、语音转写、图像理解、剪贴板、时间/计算 | P0 | 工具清单在 UI 可见，可逐项开关 |
| FR-TOOL-02 | 自定义工具：HTTP 工具（本地/局域网）、命令工具（白名单内）、WASM 工具 | P1 | 三种方式的示例均可注册并调用成功 |
| FR-TOOL-03 | 路径围栏：工具只能访问"工作区 + 显式授权的目录"，拦截 `..` 穿越与符号链接逃逸 | P0 | 构造穿越路径测试全部返回 6001 拒绝 |
| FR-TOOL-04 | 命令白名单：默认仅允许只读命令集；Shell 执行需审批；禁止 `rm -rf`、`curl|sh` 等模式 | P0 | 危险命令被拦截并记录审计 |
| FR-TOOL-05 | 网络策略：默认全部禁止出网；可按域名/IP 白名单放行，Agent 侧与插件侧分别管控 | P0 | 默认环境下工具无法发起外网请求 |
| FR-TOOL-06 | 资源限制：单工具超时、内存上限、输出大小截断（防 token 爆炸） | P0 | 超时与截断均有明确事件 |
| FR-TOOL-07 | 审计日志：记录工具调用人（会话/Agent）、参数摘要、结果状态、耗时、是否审批 | P0 | 可按时间/类型筛选并导出 CSV/JSON |
| FR-TOOL-08 | 策略模板：严格（全部审批+禁网+只读）/ 标准（写操作审批）/ 宽松（仅审计） | P1 | 一键切换模板并可见差异 |

### 5.8 多模态（FR-MM）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-MM-01 | ASR：本地转写，输出带时间戳的分段文本，支持中英混说，导出 SRT/TXT/MD | P0 | 1 小时会议录音可转写，分段与时间戳对齐 |
| FR-MM-02 | TTS：本地合成，可选音色/语速，导出 WAV；支持长文本分段合成后拼接 | P1 | 1000 字文本合成无中断，拼接处无爆音 |
| FR-MM-03 | VLM 图像理解：图片问答、截图解释、图表读数、文档拍照识别 | P1 | 图表数值读取可人工核对通过 |
| FR-MM-04 | 文生图：尺寸/步数/Seed/负面提示；支持 img2img 与局部重绘 | P1 | 图生图保持原构图；重绘区域过渡自然 |
| FR-MM-05 | 图像后处理工具：超分、去背景、人脸修复（本地模型） | P2 | 处理前后对比可见，可批量 |
| FR-MM-06 | 视频理解（轻量）：抽帧 + 音轨 ASR + VLM 逐帧描述 → 生成摘要与时间轴要点 | P2 | 10 分钟视频 5 分钟内出摘要 |
| FR-MM-07 | 语音对话（端到端）：VAD 断句 → ASR → LLM → TTS 串流，支持打断 | P2 | 端到端延迟（说完到出声）< 2s |

### 5.9 行业垂直插件（FR-PLUGIN）

> 主程序**不内置**任何行业业务逻辑，只提供插件协议与 5 个参考实现，随安装包可选安装。

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-PLUGIN-01 | 插件协议：清单（id/版本/权限/工具/UI 入口/依赖模型）、安装、启用/禁用、卸载、版本兼容校验 | P1 | 一个最小插件（注册 1 个工具 + 1 个页面）可完整走通 |
| FR-PLUGIN-02 | 三种插件形态：sidecar（独立进程）、wasm（沙箱内计算）、ui（仅前端扩展） | P1 | 三种形态均有示例 |
| FR-PLUGIN-03 | 权限声明与运行时校验：插件只能使用声明过的权限，越权即拒绝并审计 | P1 | 未声明 `fs:read` 的插件读写文件被拦截 |
| FR-PLUGIN-04 | 参考插件 A｜CAD / 图纸 AI：图纸（DXF/PDF/PNG）识图、区域标注、方案问答 | P2 | 上传图纸可框选区域提问并返回定位标注 |
| FR-PLUGIN-05 | 参考插件 B｜医疗文献辅助：仅做本地文献检索、摘要、术语解释；**明确不做诊断建议**，输出强制带"仅供研究参考"声明 | P2 | 询问诊断类问题时明确拒答并提示边界 |
| FR-PLUGIN-06 | 参考插件 C｜法律文档：合同条款抽取、风险点标注、法条本地库检索、文书模板生成 | P2 | 合同可输出结构化条款表与风险清单 |
| FR-PLUGIN-07 | 参考插件 D｜教育：本地题库管理、错题解析、按知识点组卷、备课大纲生成 | P2 | 上传题目可自动打知识点标签 |
| FR-PLUGIN-08 | 参考插件 E｜工控运维：日志批量分析、告警文本聚类、故障知识库问答（对接本地文档） | P2 | 10 万行日志可聚类出 Top 异常模式 |

### 5.10 微调底座（FR-FT）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-FT-01 | 数据集：导入 JSONL（alpaca/sharegpt 格式）、字段映射、去重、质量检查、切分训练/验证 | P2 | 导入 1 万条可预览与统计 |
| FR-FT-02 | LoRA 微调：选择基座模型、超参（r/alpha/lr/epoch）、显存预估、任务排队与中止 | P2 | 小数据集（<1000 条）可在消费级 GPU 完成 |
| FR-FT-03 | 训练监控：loss 曲线、步数、耗时、显存占用，支持断点续训 | P2 | 曲线实时刷新 |
| FR-FT-04 | 产物导出：LoRA adapter 导出；可选合并并转换为 GGUF 供推理使用 | P2 | 导出模型可在模型库加载使用 |
| FR-FT-05 | 评估：小样本对比评测（基座 vs 微调后），可自定义评测集 | P2 | 输出并排对比与胜率 |

### 5.11 提示词与会话资产（FR-PROMPT）

| ID | 需求 | 优先级 |
|---|---|---|
| FR-PROMPT-01 | 提示词库：分类、标签、变量占位符、版本历史、导入导出（JSON/MD） | P1 |
| FR-PROMPT-02 | 提示词渲染：变量填写、预览、在对话中一键套用 | P1 |
| FR-PROMPT-03 | 离线"提示词商店"：以离线包形式分发，导入即用，不联网 | P1 |
| FR-PROMPT-04 | 记忆管理：可查看/编辑/删除长期记忆条目，支持"本会话不记忆" | P1 |

### 5.12 企业与管理（FR-ENT）

| ID | 需求 | 优先级 | 验收标准 |
|---|---|---|---|
| FR-ENT-01 | 策略下发：以 JSON 策略文件导入（禁网、工具白名单、审批强制、模型白名单） | P2 | 策略生效后越权操作被拒并审计 |
| FR-ENT-02 | 局域网模型库：指向共享目录/NAS，多机复用同一模型仓 | P2 | 客户端可只读挂载并缓存 |
| FR-ENT-03 | 审计导出与合规报告：按月生成使用与拦截报告（PDF/CSV） | P2 | 报告含调用量、拦截次数、Top 工具 |
| FR-ENT-04 | 本机多用户：账户隔离数据目录与审计 | P2 | 切换账户看不到彼此会话与知识库 |

---

## 6. 核心用户流程

### 6.1 首次使用（离线环境）

1. 安装 → 启动 → 硬件探测（CPU 核数、内存、GPU 后端、显存）→ 展示"你能跑什么"。
2. 选择数据目录（默认 `%APPDATA%/LocalSeed` 等）→ 创建目录结构。
3. 导入模型：从本地文件选择 `.gguf`（或从局域网镜像拉取）→ 解析元信息 → 显示量化/上下文/预估速度。
4. 创建默认会话 → 直接对话（首次加载模型有进度条）。
5. 创建知识库 → 拖入文档 → 索引 → 用文档提问 → 点击引用跳原文。

### 6.2 二次开发者接入（关键场景）

1. 打开"开发者"面板 → 复制 `base_url` 与本地 Token（或直接读 `runtime.json`）。
2. 用 `openai` SDK 把 `base_url` 指向 `http://127.0.0.1:<port>/v1`，跑通对话。
3. 需要 RAG 时调 `/api/v1/collections/{id}/search`；需要 Agent 时调 `/api/v1/agents/{id}/runs` 并消费 SSE。
4. 想做行业应用 → 写插件清单 + 注册工具 → 打包 `.lsplugin` → 拖入安装。

### 6.3 安全敏感场景（律所 / 医院 / 工厂内网）

1. 导入"严格"策略文件 → 自动禁网、全部写操作审批、模型白名单生效。
2. Agent 执行写文件/执行命令 → 弹审批卡（显示完整命令与将影响的路径）→ 用户确认。
3. 月度导出审计报告 → 交付信息科备案。

---

## 7. 非功能需求

| 类别 | 要求 |
|---|---|
| 性能 | 冷启动 P95 < 3s；UI 操作响应 < 100ms；模型切换（同尺寸）< 5s；SSE 首字节 < 200ms（模型已就绪） |
| 资源 | 空闲内存 < 300MB；索引进程内存上限可配；支持"低内存模式"（禁用预加载、降低并发） |
| 离线 | 默认零外发；所有网络行为必须经策略放行并审计；无遥测、无崩溃上报联网 |
| 安全 | 路径围栏、命令白名单、网络默认禁、工具审批、审计全记录；敏感配置（Token、API Key）本地加密存储（系统钥匙串或 AES-GCM + 机器绑定密钥） |
| 隐私 | 会话/知识库/记忆全部本地；导出需用户显式操作；日志脱敏（路径、密钥、用户内容可选不落盘） |
| 兼容 | Windows 10 1809+ / 11（x64、arm64）；macOS 12+（Apple Silicon、Intel）；Ubuntu 20.04+ / Debian 11+ / Fedora 38+（x64） |
| 可靠性 | sidecar 崩溃自愈；数据库 WAL + 定时快照；索引/下载/训练任务可断点续跑 |
| 可维护性 | 前端严格 TS（`strict`），Rust `clippy -D warnings`；核心 crates 单测覆盖关键路径 |
| 可扩展性 | 插件 API 版本化（`apiVersion: "1.x"`），破坏性变更升主版本并保留兼容层至少 1 个小版本 |
| 国际化 | zh-CN / en-US 完整；文案不得硬编码 |
| 无障碍 | 键盘全操作、焦点可见、对比度 ≥ 4.5:1 |
| 体积 | 主安装包 ≤ 80MB（不含模型与 GPU 组件包）；`LocalSeed-full` ≤ 4GB；GPU 组件包 10–400MB 按后端不同 |
| 存储可演进 | 向量后端可在不中断服务的前提下迁移；SQLite 为唯一真源，索引随时可重建；迁移失败不得影响现有检索 |
| 分发可离线 | 组件包与模型均支持 `.lspkg` / 本地路径导入，全流程可在物理隔离网络中完成 |

---

## 8. 桌面端构建与分发（仅桌面，已裁剪）

### 8.1 打包目标矩阵（Tauri 2 bundler 支持的桌面目标）

| 目标平台 | 产物 | 扩展名 | 说明 |
|---|---|---|---|
| Windows | Microsoft Installer | `.msi` | 微软原生安装包，支持组策略（GPO）静默部署 |
| Windows | NSIS 安装程序 | `.exe` | 可执行安装向导，最通用 |
| macOS | 磁盘映像 | `.dmg` | 挂载后拖拽 `.app` 到「应用程序」 |
| Linux | Debian 包 | `.deb` | Debian / Ubuntu 系列（`dpkg` / `apt`） |
| Linux | RPM 包 | `.rpm` | RedHat / Fedora / CentOS 系列（`rpm` / `dnf` / `yum`） |

> **补充说明**
> - Tauri 2 的 bundler target 枚举为 `msi / nsis / dmg / deb / rpm / appimage / app / updater`，**不含 `pkg`**（写入会被 `tauri.conf.json` schema 校验拒绝）。
> - 如确需 macOS `.pkg` 向导安装包，需在 `dmg` 之外另行用第三方工具（如 `pkgbuild`/`productbuild` 脚本）对产物 `.app` 二次封装，**不在 Tauri 流程内**，也不进主 CI。
> - 另外两个可选项：`appimage`（Linux 免安装单文件，可作为"便携版"补充产物）、`updater`（增量更新产物，仅在启用自动更新时需要）。二者为可选，不作为主交付物。
> - 交叉编译不支持：`.msi` 必须在 Windows 构建，`.dmg` 必须在 macOS 构建，`.deb/.rpm` 必须在 Linux 构建。

### 8.2 `tauri.conf.json` 关键配置（示意）

```json
{
  "productName": "LocalSeed",
  "version": "1.0.0",
  "identifier": "io.localseed.app",
  "build": {
    "beforeDevCommand": "pnpm --filter desktop dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "pnpm --filter desktop build",
    "frontendDist": "../dist"
  },
  "bundle": {
    "active": true,
    "targets": ["msi", "nsis", "dmg", "deb", "rpm"],
    "icon": ["icons/32x32.png", "icons/128x128.png", "icons/icon.icns", "icons/icon.ico"],
    "externalBin": [
      "binaries/llama-server",
      "binaries/whisper-server",
      "binaries/sd",
      "binaries/piper"
    ],
    "resources": ["resources/**/*"],
    "windows": {
      "wix": { "language": ["zh-CN", "en-US"] },
      "nsis": { "installMode": "perMachine", "languages": ["SimpChinese", "English"] }
    },
    "macOS": {
      "minimumSystemVersion": "12.0",
      "entitlements": "entitlements/macos.plist"
    },
    "linux": {
      "deb": { "depends": ["libwebkit2gtk-4.1-0", "libgtk-3-0", "libssl3"] },
      "rpm": { "depends": ["webkit2gtk4.1", "gtk3", "openssl-libs"] }
    }
  },
  "app": {
    "windows": [{ "title": "LocalSeed", "width": 1080, "height": 720, "minWidth": 1080, "minHeight": 720 }],
    "security": { "csp": "default-src 'self'; img-src 'self' asset: http://asset.localhost data: blob:; style-src 'self' 'unsafe-inline'" }
  }
}
```

### 8.3 CI 构建矩阵

| Runner | 目标 | 额外步骤 |
|---|---|---|
| `windows-latest` | `msi` + `nsis` | 安装 WiX 与 NSIS 缓存；Authenticode 签名（EV 证书） |
| `macos-14` | `dmg`（arm64 + x64，或 `universal-apple-darwin`） | Developer ID 签名 + `notarytool` 公证 + `stapler` 装订 |
| `ubuntu-22.04` | `deb` + `rpm` | 安装 `rpm`、`fakeroot`、`libwebkit2gtk-4.1-dev`、`patchelf` |

**sidecar 产物策略**：每个平台 × 每个后端（CPU / Metal / CUDA / Vulkan / DirectML）分别构建，按 `name-<target-triple>` 命名放入 `binaries/`；安装包只带 CPU 版，GPU 加速包作为"运行时组件包"按需获取（详见 8.4）。

**注意**：`.msi` 只能在 Windows 构建、`.dmg` 只能在 macOS 构建、`.deb/.rpm` 只能在 Linux 构建，交叉编译不成立，因此必须使用 runner 矩阵（脚手架 `.github/workflows/build.yml` 已按此实现，Windows 走 `msi,nsis`、macOS 分 arm64/x64、Linux 走 `deb,rpm`）。

### 8.4 GPU 运行时分发（组件包）

**决策：主安装包只含 CPU 运行时（≤80MB），GPU 后端作为"运行时组件包"首次使用时获取；同时提供 `LocalSeed-full` 整合版供离线批量部署。**

#### 8.4.1 体积账（决策依据）

| 组成 | 体积（量级） | 说明 |
|---|---|---|
| Tauri 壳 + 前端资源 | 8–15 MB | WebView 复用系统 |
| `llama-server`（CPU） | 3–12 MB | 视编译选项与 BLAS |
| `whisper-server`（CPU） | 2–5 MB | 不含模型 |
| `sd`（CPU） | 3–8 MB | 不含模型 |
| `piper` + 基础音色 | 10–25 MB | 音色可单独下载 |
| 资源/图标/许可 | < 2 MB | |
| **合计（精简版）** | **30–70 MB** | 落在 80MB 红线内 |

| GPU 组件包 | 体积（量级） | 备注 |
|---|---|---|
| `gpu-metal-aarch64` | 10–25 MB | macOS，随系统 Metal |
| `gpu-vulkan-x64` | 15–30 MB | Win/Linux 通用性最好 |
| `gpu-cuda-x64` | 150–400 MB | 依赖 CUDA runtime，版本敏感 |
| `gpu-directml-x64` | 20–40 MB | Windows 通用 GPU 路线 |

结论：把 CUDA 打进主包会让安装包膨胀 5 倍以上，且 CUDA 版本与驱动强耦合（装错即崩），因此不内置。

#### 8.4.2 分发状态机

```
启动 → 硬件探测（backend 候选 + 驱动版本 + 显存）
     ├─ 无可用 GPU 或显存不足 → 直接用 CPU，不打扰用户
     └─ 有可用 GPU
         ├─ 该后端包已安装 → 直接启用
         └─ 未安装 → 首次加载大模型时提示：
              「检测到 NVIDIA RTX 4060 (8GB)，安装 CUDA 加速包可提速 4–8 倍（下载 320MB）」
              ├─ 在线：下载 → 校验 sha256 + Ed25519 签名 → 原子替换 → 重启引擎
              ├─ 离线：导入 .lspkg（U 盘/内网共享）→ 同上校验 → 安装
              └─ 跳过：继续 CPU，设置页可随时安装
```

失败必须回退：CPU 运行时永不删除；GPU 包安装在 `runtime/<backend>/` 独立目录；引擎启动失败自动降级到 CPU，并在 UI 明确告知原因（不允许静默变慢）。

#### 8.4.3 清单格式（`runtime-packages.json`）

```json
{
  "schema_version": 1,
  "channel": "stable",
  "packages": [
    {
      "package_id": "gpu-cuda-x64",
      "backend": "cuda",
      "platform": "windows",
      "arch": "x86_64",
      "version": "1.0.0",
      "size_bytes": 335544320,
      "sha256": "…",
      "url": "https://cdn.example.com/localseed/1.0.0/llama-cuda-x64.lspkg",
      "min_driver": "535.0",
      "min_vram_gb": 6,
      "provides": ["llama-server"]
    }
  ]
}
```

- `min_driver` 不满足时**不推荐**该包（避免"装上了但起不来"）。
- 清单可离线替换（内网镜像），`url` 支持 `file://` 与局域网 HTTP。

#### 8.4.4 安装包变体

| 变体 | 内容 | 体积 | 适用 |
|---|---|---|---|
| `localseed-<ver>-<platform>` | 壳 + CPU 运行时 | 30–70 MB | 联网可用 |
| `localseed-full-<ver>-<platform>` | 壳 + CPU + 全部 GPU 包 + 默认嵌入/ASR 模型 | 1.5–4 GB | 断网部署、批量装机 |
| `localseed-runtime-<backend>.lspkg` | 单个 GPU 包 | 10–400 MB | 后补安装 |

三者共用同一 `identifier`，升级路径一致，不会产生两套安装状态。`full` 包专为"内网一次性铺开"设计，配合 MSI 的 GPO 静默部署。

#### 8.4.5 磁盘布局

```
<data_root>/
├── runtime/
│   ├── cpu/                    # 随安装包分发，永不删除（兜底层）
│   └── cuda/                   # 按需安装，可卸载
├── packages/                   # .lspkg 缓存（校验后保留，便于回滚/复用）
└── runtime-packages.json       # 清单快照
```

#### 8.4.6 明确不做

1. **不做运行时热切换 GPU 包**：切换必须重启引擎（模型需重新加载），伪热切换会带来显存泄漏与状态不一致。
2. **不让插件自带推理运行时**：插件只能声明"需要哪个 backend"，由底座统一管理，否则每个插件各塞一份 llama.cpp，磁盘直接爆。

### 8.5 签名与分发清单

| 项 | 要求 |
|---|---|
| Windows | Authenticode 签名（EV 证书优先，降低 SmartScreen 拦截）；MSI 支持 GPO 静默部署 `/qn` |
| macOS | Developer ID Application 签名；Hardened Runtime；公证（notarization）； entitlements 仅开 `network.client`（本地回环）、`files.user-selected.read-write`、`device.audio-input` |
| Linux | 包签名（`.deb` 用 `debsig`，`.rpm` 用 GPG 签名）；提供仓库元数据以便 `apt`/`dnf` 内网源分发 |
| 更新 | 默认关闭自动联网更新；提供离线更新包（`.lsu`）导入；隐私优先场景可完全禁用 |

---

## 9. 里程碑与迭代计划

| 里程碑 | 范围 | 关键交付 |
|---|---|---|
| M0 骨架（4 周） | Tauri 2 + Vue3 + Vite6 + SCSS 工程；本地网关骨架；`runtime.json` 发现机制；模型库最小闭环（导入 GGUF + 加载 + 对话） | 三平台安装包可产出；能用本地模型对话 |
| M1 可用（+8 周） | OpenAI 兼容层、RAG 全链路、ASR/TTS、会话与模型管理、审批与审计基础、策略"标准"模板 | 断网全链路可用；100 页 PDF 问答带引用 |
| M2 好用（+10 周） | 多模态（VLM / 文生图）、Agent 编排与工具审批、插件协议 + 2 个参考插件、提示词库、记忆 | 第三方 1 天可写出插件；Agent 轨迹可回放 |
| M3 可交付（+10 周） | LoRA 微调与评估、企业策略与审计报告、局域网模型库、5 个参考插件补齐、白牌构建 | 内网批量部署；审计报告可交付 |

---

## 10. 风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| 模型许可证限制（如 Llama 社区协议） | 商用合规风险 | 模型库展示许可证；首次使用强制确认；企业策略可限制仅允许 Apache/MIT 许可模型 |
| 显存/内存不足导致 OOM | 体验崩塌 | 加载前预估 + 自动降层 + 自动量化建议 + OOM 后自动回退更小模型 |
| 各平台 WebView 差异（Linux WebKitGTK） | UI 不一致 | CI 三平台跑视觉回归；锁定依赖版本；对 WebKitGTK 做特性降级 |
| sidecar 体积与杀软误报 | 安装失败率 | 代码签名、白名单提交、拆分"精简版/整合版" |
| Linux 打包依赖（deb/rpm 依赖声明） | 装不上 | 提供 AppImage 便携版兜底；依赖清单经三发行版实测 |
| 用户误以为是"聊天软件" | 定位失焦 | 首启引导明确"底座"定位；文档突出 SDK 与插件；内置"开发者"入口 |
| Agent 误操作破坏用户文件 | 数据事故 | 默认严格策略；写操作审批；回收站机制（删除先入 LocalSeed 回收区，可恢复） |
| 索引/训练长任务中断 | 数据不一致 | 任务表 + 断点续跑；索引写入用事务与版本号，可回滚 |

---

## 11. 附录：开源组件与许可

| 能力 | 组件 | 许可 |
|---|---|---|
| LLM/VLM 推理 | llama.cpp（`llama-server`） | MIT |
| ASR | whisper.cpp（`whisper-server`） | MIT |
| 文生图 | stable-diffusion.cpp | MIT |
| TTS | Piper | MIT |
| 嵌入/重排 | bge-m3 / bge-reranker（经 llama-server 嵌入端点或 ONNX Runtime） | 模型许可需逐项核对 |
| 向量 | sqlite-vec（默认）/ Qdrant（可选） | Apache-2.0 |
| 桌面 | Tauri 2 | MIT / Apache-2.0 |
| 网关 | axum / tokio | MIT |
| 存储 | SQLite（rusqlite/sqlx） | Public Domain / MIT |
| 沙箱 | Landlock（Linux）/ Job Object（Windows）/ sandbox-exec（macOS） | 系统能力 |

> **许可合规红线**：底座本体（除模型外）必须全部为 MIT / Apache-2.0 / BSD 类宽松许可，避免 AGPL 传染；模型许可单独提示，不与软件许可混谈。

---

## 12. 附录：文档与工程资产索引

| 资产 | 位置 | 用途 | 状态 |
|---|---|---|---|
| OpenAPI 3.1 定义 | `localseed-api-v1.yaml` | 106 路径 / 131 操作 / 104 schema；`$ref` 全部可解析，operationId 无重复 | 机器校验通过 |
| API 设计文档 | `LocalSeed-API设计文档-v1.1.md` | 双 API 面、通用约定、错误码、时序、SDK | 与 OpenAPI 对齐 |
| ADR-001 / 002 | `LocalSeed-ADR-001-002-向量后端与运行时分发.md` | 决策依据、阈值推导、体积测算（本 PRD 5.4.1 与 8.4 为其结论内化） | 已决策 |
| 工程脚手架 | `localseed-scaffold` | Tauri2 + Vite6 + Vue3 + TS + SCSS；随机端口 + Token + runtime.json + 三平台 CI | 可运行 |
| 插件示例 | `plugin-hello` | sidecar + 2 个工具 + UI + 审批 202 处理 | 实机验证通过 |

**文档职责边界**（避免同一份内容三处维护）：

- **PRD（本文）**：决定"做什么、做到什么程度"，只保留结论与验收标准。
- **API 文档**：决定"怎么调用"，以 OpenAPI 为权威定义，文档做解释与示例。
- **ADR**：记录"为什么这么选"，含被否决的备选与待实测项，不重复写需求。

---

## 13. 变更记录

| 版本 | 日期 | 变更 |
|---|---|---|
| v1.0 | 2026-12-27 | 首版：定位、七大应用族、桌面构建矩阵、非功能、里程碑 |
| v1.1 | 2026-12-27 | 内化 ADR-001（向量后端默认 sqlite-vec、50 万 chunk 阈值、迁移与备份语义，新增 5.4.1、FR-RAG-10~13）；内化 ADR-002（GPU 运行时按需分发、`LocalSeed-full`、`.lspkg`、磁盘布局，新增 8.4、FR-MODEL-09~11）；补充 CI 交叉编译约束、体积与存储可演进指标、文档资产索引 |

> （注：部分内容由豆包 AI 生成）