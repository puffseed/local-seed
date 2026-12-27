# 图标说明

`source.png` 是仓库自带的 1024×1024 占位源图（纯代码生成，仅用于让脚手架开箱可构建）。

生成 Tauri 需要的全套图标（`32x32.png` / `128x128.png` / `128x128@2x.png` / `icon.icns` / `icon.ico`）：

```bash
pnpm --filter @localseed/desktop tauri icon src-tauri/icons/source.png
```

换成正式品牌图时，替换 `source.png` 后重跑上面这条命令即可。
注意：`tauri.conf.json` 的 `bundle.icon` 引用了 `32x32.png` 等文件，缺文件会直接导致打包失败。
