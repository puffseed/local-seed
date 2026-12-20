# LocalSeed

**LocalSeed** 是普菲森德开源面向后续开源产品的**本机离线 AI 应用开发底座**。参考 LocalOrator 的技术架构，保留其 AI 能力（本机 GGUF 推理 + OpenAI 兼容接入 + coding-ui / coding-rules），去除主持稿业务，内置【自然语言问答】业务（日常 / 专业两档场景），供二次开发在此底座上快速孵化产品。

> 许可证：本项目沿用 [PolyForm Noncommercial 1.0.0](./LICENSE)（仅限非商业用途）；商业使用需另行授权。

## 技术栈

- Vue 3 + TypeScript + Vite + SCSS
- UI：coding-ui（本仓内组件库）+ coding-rules（ui-variables Token 底座）
- 桌面端：Electron（win / mac / linux），主进程 `node-llama-cpp` 直接加载本机 GGUF 流式推理
- 测试：Vitest + jsdom

## 快速开始

```bash
npm install
npm run dev              # Web 开发服务 http://localhost:5173
npm run electron:dev     # Electron 开发模式（本机离线推理）
npm run typecheck        # 类型检查
npm run test             # 单元测试
npm run build            # 产物构建
npm start                # 本机预览 http://127.0.0.1:4173
```

## 内置业务：自然语言问答

- 两档场景：**日常**（轻松自然的随口问答）/ **专业**（严谨、结构化、可复核）
- 会话历史按场景隔离，本机 localStorage 持久化（最多 100 条）
- 流式输出、Markdown 渲染、复制回答、停止生成
- 场景配置唯一事实源：`src/config/scenarios.ts`（系统提示词 + 建议问题）

## AI 接入（底座通用层）

- **本机离线模型**（桌面端）：「模型管理 → 本机离线模型」下载 GGUF 到本机并启用，推理全程在本机，提示词与问答内容不上传服务器
- **API Key**（网页端 / 桌面端）：支持任意 OpenAI 兼容接口，密钥仅保存在本机浏览器
- 统一流式入口 `src/api/aiClient.ts`：本机模型优先，自动回落 API Key
- 桌面端本机推理实现：`electron/main/localInference.cjs`（上下文分级回退、抗重复采样、按 requestId 中止）

## 目录地图

```
src/
  api/            aiClient / localModelClient / tokenUsage —— AI 接入通用层
  composables/    useLocalApiKey / useLocalOfflineModel / useQaSessions —— 本机状态层
  config/         app / scenarios / offlineModels / vendors / pendingSignals —— 常量与配置
  views/          QaView —— 问答业务页
  components/     QaMessage / QaSidebar / ModelManagerDialog / LocalOfflineModelPanel
  utils/          markdown / clipboard
coding-ui/        UI 组件库（含 Token 五件套自动装载）
coding-rules/     规则与界面变量底座
electron/         主进程（窗口 / IPC / 本机推理 / 离线模型下载）
```

## 二次开发

本底座刻意把「业务」与「底座能力」解耦，后续产品可按需扩展：

1. **新增业务场景**：在 `src/config/scenarios.ts` 增加 `ScenarioConfig`，在 `src/views/` 增加业务页并在 `src/router/index.ts` 注册路由；AI 能力直接复用 `streamChatCompletion`。
2. **替换品牌**：修改 `src/config/app.ts` 的 `APP_NAME` / `STORAGE_PREFIX`、`index.html` 标题、`electron-builder.yml` 的 `productName` / `appId`。
3. **扩展 AI 能力**：AI 调用统一走 `src/api/aiClient.ts`，新增服务商只需在 `src/config/vendors.ts` 登记；本机模型目录在 `src/config/offlineModels.ts`。
4. **保留的规则**：改动 `coding-ui` / `coding-rules` / `AGENTS.md` 需按组织规范镜像同步；业务代码（`src/`）无需同步。

## 门禁命令

```bash
npm run typecheck && npm run test && npm run build
```
