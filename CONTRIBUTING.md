# 🤝 贡献指南

LocalSeed 是普菲森德开源 AI 应用底座。提交前请确认改动落在底座能力内，而不是上层业务。

## 🧭 开发

Windows 先按 [docs/Windows开发环境安装教程.md](docs/Windows开发环境安装教程.md) 装好 MSVC、rustup 与 Rust 工具链。

```bash
pnpm i
pnpm test
pnpm dev:web
pnpm dev:desktop
pnpm dev:gateway
```

## 🧱 硬约束

1. 前端不直连厂商 API
2. 前端不持有明文密钥
3. 本地能力由运行时探测决定
4. Rust commands 只做校验与转发

大改动请先开 RFC / Issue。
