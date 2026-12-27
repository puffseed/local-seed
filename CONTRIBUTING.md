# 贡献指南

LocalSeed 是本机离线 AI 应用底座。提交前请确认改动落在底座能力内。

## 开发

需要 Node.js 22+、pnpm 12+、Rust 1.82+。详见根目录 [开发说明.md](开发说明.md)。

```bash
pnpm i
pnpm sidecars
pnpm dev:tauri
```

日常改前端或 `crates/*` 时，可用三终端：`pnpm dev:vite`、`pnpm watch:lib`、`pnpm dev:shell`。详见 [docs/桌面客户端开发态指南.md](docs/桌面客户端开发态指南.md)。

## 硬约束

1. UI 与第三方走同一套本地 HTTP，不直连模型
2. IPC 只做宿主能力
3. `crates/*` 不依赖 Tauri
4. 网关只监听 `127.0.0.1`
5. 默认禁网，出网必须经策略放行并审计
6. 只使用 pnpm，不混用 npm / yarn

接口以 `docs/localseed-api-v1.yaml` 为准。

本仓库以 [MIT 许可证](./LICENSE) 发布。提交即表示你同意按该许可证提供贡献内容。
