# Hello 插件（LocalSeed 最小插件示例）

一个**能跑通全链路**的最小插件：sidecar 进程 + 2 个工具 + 1 个 UI 页面。

## 它演示了什么

| 能力 | 位置 |
|---|---|
| 插件清单（id/版本/权限/入口/UI） | `plugin.json` |
| 工具声明（JSON Schema 入参、风险等级、审批策略、输出上限） | `tools.json` |
| sidecar 协议：`GET /health`、`POST /tools/<name>`、Bearer 鉴权 | `server.py` |
| 插件 UI 调底座：`window.__LOCALSEED__` 注入的 baseUrl + token | `ui/index.html` |
| 调用需要审批的工具时正确处理 `202 + approval_id` | `ui/index.html` |

## 本地先跑起来（不经底座，验证 sidecar 本身）

```bash
python3 server.py --port 18080 --token dev-token

curl -s localhost:18080/health
curl -s -X POST localhost:18080/tools/word_count \
  -H 'Authorization: Bearer dev-token' -H 'Content-Type: application/json' \
  -d '{"text":"LocalSeed 本机离线底座"}'
```

预期：`{"ok":true,"result":{"chars":20,"words":2,"cjk_chars":10,...}}`（数值以实际字符为准）。

## 装进底座

```bash
# 打包成 .lsplugin（zip 结构，plugin.json 在根）
bash scripts/pack-plugin.sh examples/plugin-hello

# 然后在 LocalSeed → 插件 → 安装，选择生成的 hello-plugin-0.1.0.lsplugin
# 开发模式也可以直接安装目录（不打包，改代码后重启插件即可）
```

安装后：

- 「工具」页应出现 `hello.echo`、`hello.word_count`；
- Agent 定义里勾选这两个工具即可让模型调用；
- 插件页出现 "Hello 插件" 标签页。

## 生产化的三个改动

1. **`entry.command` 换成编译产物**：`python3 + server.py` 只为免编译演示；
   正式发布应编译为单文件二进制（PyInstaller / Go / Rust），并随包放进 `bin/`，
   同时把 `plugin.json` 的 `command` 改成 `bin/hello-plugin`。
2. **签名**：正式分发的 `.lsplugin` 应带 `MANIFEST.sig`（Ed25519），
   否则安装时底座会提示「来源未验证」。
3. **端口与 Token 不要复用**：`{port}` 与 `{token}` 由底座每次启动时重新生成，
   插件不得把它们写进日志或磁盘。

## 工具返回值的约定

工具 HTTP 响应体统一为：

```json
{ "ok": true, "result": <任意 JSON> }
```

失败时：

```json
{ "ok": false, "error": "人类可读的原因" }
```

底座会把 `result` 序列化后喂给模型；超过 `max_output_bytes` 会被截断并标记 `truncated: true`。
