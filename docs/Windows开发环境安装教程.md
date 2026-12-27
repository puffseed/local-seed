# 🪟 Windows 开发环境安装教程

> 读者：第一次在 Windows 上编译 `local-seed` 桌面端 / Gateway 的普通开发者。  
> 目标：按本文从第 0 步做到第 6 步，就能在本机跑通 Rust 编译。  
> 覆盖：**MSVC C++ Build Tools**、**winget 安装 rustup**、**镜像安装 Rust stable 工具链**。  
> 版本：项目要求 Rust **1.82+**；仓库跟随 `stable`。本文示例输出按当时实测的 Rust 1.100 编写，小版本可以不同。

只跑网页端 `pnpm dev:web` 时，可以不装下面这些。只要执行 `cargo ...`、`pnpm dev:desktop`、`pnpm dev:gateway`，就必须装齐。

请严格按顺序做：**先 MSVC，再 rustup，再工具链，最后验证**。不要跳步。

---

## 🧭 0. 开始前先搞清这几件事

### 0.1 为什么要装三样东西

| 要装的东西 | 它是干什么的 | 不装会怎样 |
|---|---|---|
| MSVC C++ Build Tools | 提供 Windows 上的 C/C++ 编译器和链接器 `link.exe` | 编译时报 `link.exe not found` |
| rustup | Rust 官方安装器，负责安装 / 切换 `rustc`、`cargo` | 终端提示找不到 `cargo` |
| Rust 工具链 | 真正用来编译项目的编译器，跟随仓库的 `stable` | `rustup` 装了但 `rustc` 仍不可用 |

注意：

- **Visual Studio Code 不是** Visual Studio，也不是 Build Tools。只装了 VS Code / Cursor **不能**代替 MSVC。
- 完整 Visual Studio IDE 不是必须的。装 **Build Tools** 即可。

### 0.2 准备环境

| 项 | 要求 |
|---|---|
| 系统 | Windows 10 或 Windows 11，64 位 |
| 权限 | 安装 MSVC 时需要管理员 |
| 磁盘空闲 | 至少 10 GB（MSVC 大约 6–8 GB） |
| 网络 | 能访问 winget、微软下载站；国内建议同时准备 rustup 镜像 |
| Node.js | 22 或更高 |
| pnpm | 12 或更高 |

### 0.3 怎么打开 PowerShell

后面所有命令都在 **PowerShell** 里执行，不要用 CMD，除非某一步特别说明。

打开方式任选一种：

1. 按 `Win` 键，输入 `PowerShell`
2. 普通步骤：直接点 **Windows PowerShell**
3. 需要管理员的步骤：右键 **Windows PowerShell** → **以管理员身份运行**

看到窗口标题类似 `Windows PowerShell`，并且可以输入命令，就可以继续。

### 0.4 先确认本机已有工具

在**普通** PowerShell 中逐条执行：

```powershell
winget --version
node -v
pnpm -v
```

怎样算成功：

| 命令 | 成功时大概会看到 |
|---|---|
| `winget --version` | `v1.x.x` 这类版本号 |
| `node -v` | `v22.x.x` 或更高 |
| `pnpm -v` | `12.x.x` 或更高 |

失败时：

| 现象 | 处理 |
|---|---|
| `winget` 不是内部或外部命令 | 打开 Microsoft Store，安装或更新 **应用安装程序（App Installer）**，然后重开 PowerShell |
| `node` 不是内部或外部命令 | 先安装 Node.js 22+：https://nodejs.org/ ，安装时勾选加入 PATH |
| `pnpm` 不是内部或外部命令 | 执行 `npm install -g pnpm`，然后重开 PowerShell |

### 0.5 确认 WebView2（桌面窗口需要）

Tauri 桌面窗口依赖 Microsoft Edge WebView2。Windows 11 通常已经自带。

执行：

```powershell
Get-ItemProperty "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" |
  Select-Object name, pv
```

- 如果看到 `Microsoft Edge WebView2 Runtime` 和版本号：这一步完成。
- 如果没有任何输出：执行下面命令安装，装完再查一次。

```powershell
winget install --id Microsoft.EdgeWebView2Runtime -e --accept-package-agreements --accept-source-agreements
```

---

## 🧱 1. 安装 MSVC C++ Build Tools

这一步只做一件事：让系统拥有 `link.exe`。  
预计耗时：10–30 分钟，取决于网速。期间不要关机。

### 1.1 用管理员身份打开 PowerShell

1. 按 `Win` 键，输入 `PowerShell`
2. 右键 **Windows PowerShell**
3. 选择 **以管理员身份运行**
4. 弹出“是否允许此应用对你的设备进行更改”时，点 **是**

如果没用管理员身份，后面的安装经常会失败，或装完系统找不到编译器。

### 1.2 执行安装命令

把下面整行复制进去，回车：

```powershell
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --accept-package-agreements --accept-source-agreements --override "--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

执行后你会依次看到类似信息：

```
已找到 Visual Studio BuildTools 2022 ...
正在下载 ...
正在启动程序包安装...
```

然后可能会弹出 Visual Studio Installer 进度窗口。请等到它自己结束，不要手动关掉。

这条命令会自动勾选：

- 「使用 C++ 的桌面开发」
- MSVC 编译器
- Windows SDK

不用再进图形界面勾选。

### 1.3 怎样判断安装成功

安装结束后，终端通常会回到可输入状态。如果出现：

```
重启电脑以完成安装。
```

请先保存手头文件，**重启电脑**。不重启时，后面经常会遇到 `link.exe not found`。

重启后，再开一个**普通** PowerShell，执行：

```powershell
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
Test-Path $vswhere
& $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
```

成功时应看到两行结果：

```
True
C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools
```

再执行：

```powershell
Get-ChildItem "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC"
```

成功时会列出一个版本目录，例如：

```
14.44.35207
```

只要 `Test-Path` 为 `True`，并且能列出 MSVC 版本目录，第 1 步完成。

### 1.4 如果 winget 安装失败

按下面做图形界面安装：

1. 浏览器打开：https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. 下载 **Visual Studio Build Tools 2022**
3. 运行下载的 `vs_BuildTools.exe`
4. 在“工作负荷”里勾选 **使用 C++ 的桌面开发**
5. 看右侧“安装详细信息”，确认至少包含：
   - MSVC v143 - VS 2022 C++ x64/x86 生成工具
   - Windows 11 SDK 或 Windows 10 SDK
6. 点右下角 **安装**
7. 装完后如果提示重启，就重启
8. 回到 1.3 再验证一次

### 1.5 第 1 步失败对照

| 现象 | 原因 | 处理 |
|---|---|---|
| 提示需要管理员 | 没用管理员 PowerShell | 按 1.1 重开管理员窗口再执行 |
| winget 提示找不到包 | 源未刷新 | 先执行 `winget source update`，再重试 1.2 |
| 下载很慢或中断 | 网络不稳 | 保持窗口不要关；失败后重新执行 1.2，安装器一般能续装 |
| `Test-Path` 得到 `False` | 没装上，或装到了别的版本目录 | 重新做 1.2 或 1.4 |
| 能看到 BuildTools 目录，但没有 MSVC 版本目录 | 只装了安装器，没装 C++ 工作负载 | 打开开始菜单里的 **Visual Studio Installer** → 修改 → 勾选「使用 C++ 的桌面开发」 |

第 1 步没通过之前，不要开始第 2 步。

---

## 🦀 2. 用 winget 安装 rustup

这一步安装 Rust 官方管理器。装好后，系统才认识 `rustup`、`cargo`、`rustc`。  
预计耗时：3–15 分钟。

### 2.1 安装 rustup

开一个**普通** PowerShell（这一步通常不需要管理员），执行：

```powershell
winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements
```

正常过程类似：

```
已找到 Rustup: the Rust toolchain installer ...
正在下载 https://static.rust-lang.org/rustup/.../rustup-init.exe
已成功验证安装程序哈希
正在启动程序包安装...
```

如果出现许可协议确认，按提示输入 `Y` 或直接同意。  
如果 `rustup-init` 进入文字菜单，选默认项即可：安装 `stable`，主机为 `x86_64-pc-windows-msvc`。

### 2.2 安装完成后必须重开终端

1. 关闭刚才的 PowerShell
2. 再新开一个普通 PowerShell
3. 执行：

```powershell
rustup --version
cargo --version
rustc --version
```

成功示例：

```
rustup 1.29.x
cargo 1.100.x
rustc 1.100.x
```

版本号可以略有不同，但必须同时满足：

- 三条命令都能输出版本号
- `rustc` 版本不低于 `1.82`
- 当前文档按 `1.100` 验收时，看到 `1.100` 即可

### 2.3 如果提示找不到 rustup / cargo / rustc

先不要重装。执行：

```powershell
$env:PATH = "$env:USERPROFILE\.cargo\bin;" + $env:PATH
rustup --version
cargo --version
rustc --version
```

如果这样就能成功，说明只是当前窗口没刷新 PATH。以后每次新开终端一般会自动生效。若新开终端仍然找不到，把下面目录加入当前用户 PATH：

```
C:\Users\<你的用户名>\.cargo\bin
```

查看方法：

1. 按 `Win` 键，输入 `环境变量`
2. 打开 **编辑账户的环境变量**
3. 在用户变量里找到 `Path` → 编辑 → 新建
4. 填入 `%USERPROFILE%\.cargo\bin`
5. 确定后，关闭所有 PowerShell 再重开

### 2.4 winget 安装 rustup 卡住怎么办

如果窗口长时间停在：

```
正在启动程序包安装...
```

超过 10 分钟还没有新输出，按下面处理，不要继续干等：

1. 按 `Ctrl + Shift + Esc` 打开任务管理器
2. 结束这些进程（如果存在）：
   - `winget`
   - `rustup-init`
3. 回到 PowerShell，执行：

```powershell
$env:PATH = "$env:USERPROFILE\.cargo\bin;" + $env:PATH
rustc --version
```

然后按结果分流：

| 结果 | 下一步 |
|---|---|
| 已经能看到 `rustc 1.100.x` | 第 2 步完成，继续第 3 步做镜像加固 |
| 提示找不到命令，或报 `missing manifest in toolchain` | 第 2 步只装上了一半，直接去做第 3 步，用镜像把工具链补齐 |
| `C:\Users\<用户名>\.cargo\bin\rustc.exe` 存在但大小是 0 KB | 同样直接做第 3 步 |

检查文件大小：

```powershell
Get-Item "$env:USERPROFILE\.cargo\bin\rustc.exe" | Select-Object Name, Length
```

正常的 `rustc.exe` 不会是 0 字节。若显示 `Length` 为 `0`，就是安装中断了。

### 2.5 不用 winget 的备用安装

如果公司电脑禁用了 winget，可以手动安装：

1. 浏览器打开：https://win.rustup.rs/x86_64
2. 下载 `rustup-init.exe`
3. 在下载目录打开 PowerShell，执行：

```powershell
.\rustup-init.exe -y --default-toolchain stable --profile minimal
```

4. 关闭并重开 PowerShell
5. 再执行 2.2 的三条版本命令

国内网络下，这一步仍可能很慢。如果下载工具链失败，继续做第 3 步。

---

## 🪞 3. 用镜像安装 Rust 1.100 工具链

国内访问 Rust 官方下载站经常超时。第 2 步如果已经成功看到 `rustc 1.100.x`，第 3 步仍然建议做一遍，这样以后更新工具链、下载依赖会稳定很多。

本步用两个地址：

| 用途 | 镜像地址 |
|---|---|
| 下载 rustc / cargo 工具链 | `https://rsproxy.cn` |
| 下载项目依赖 crates | `https://rsproxy.cn/index/` |

`local-seed` 仓库已经配置好 crates 镜像，文件是 [`.cargo/config.toml`](../.cargo/config.toml)。你编译本仓库时不用再手工改这份文件。

### 3.1 在当前窗口启用 rustup 镜像

打开一个普通 PowerShell，执行：

```powershell
$env:PATH = "$env:USERPROFILE\.cargo\bin;" + $env:PATH
$env:RUSTUP_DIST_SERVER = "https://rsproxy.cn"
$env:RUSTUP_UPDATE_ROOT = "https://rsproxy.cn/rustup"
```

这三行只对**当前这个窗口**有效。窗口一关就失效，所以本步后面的命令都在这个窗口里继续执行。

可用下面命令确认镜像变量已经写上：

```powershell
echo $env:RUSTUP_DIST_SERVER
echo $env:RUSTUP_UPDATE_ROOT
```

应分别看到：

```
https://rsproxy.cn
https://rsproxy.cn/rustup
```

### 3.2 如果工具链是正常的

先检查：

```powershell
rustup show
rustc --version
```

如果已经显示：

```
stable-x86_64-pc-windows-msvc (default)
rustc 1.100.x
```

可以再执行一次安装命令，确认组件齐全：

```powershell
rustup toolchain install stable --profile minimal
rustup default stable
```

如果提示 `is up to date`，说明不用重装。

### 3.3 如果工具链损坏或版本不对

出现下面任一情况，就按“先卸载再重装”处理：

- `error: missing manifest in toolchain`
- `rustc` 不是内部或外部命令
- `rustc.exe` 大小为 0
- `rustc --version` 低于 1.82

在 3.1 那个已经设置镜像的窗口里执行：

```powershell
rustup toolchain uninstall stable-x86_64-pc-windows-msvc
rustup toolchain install stable --profile minimal
rustup default stable
```

下载过程中应能看到 `syncing channel updates`、`downloading` 之类输出。请等到出现：

```
stable-x86_64-pc-windows-msvc installed - rustc 1.100.1
```

版本号末尾的小版本可以不同，但必须是 `1.82` 或更高。

### 3.4 验证工具链

仍在同一个窗口执行：

```powershell
rustup show
rustc --version
cargo --version
```

成功标准：

1. `rustup show` 里能看到 `stable-x86_64-pc-windows-msvc`
2. `rustc --version` 输出 `rustc 1.82` 或更高
3. `cargo --version` 能输出 cargo 版本
4. 不再出现 `missing manifest`

再到项目目录确认仓库会使用这套工具链。把路径换成你自己的仓库位置：

```powershell
cd F:\普菲森德顶级组织\local-seed
rustc --version
cargo --version
```

因为仓库里有 `rust-toolchain.toml`，这里应继续使用 `stable`。

### 3.5 把镜像设成长期有效（推荐）

如果你这台电脑以后还要经常装 / 更新 Rust，执行：

```powershell
[System.Environment]::SetEnvironmentVariable("RUSTUP_DIST_SERVER", "https://rsproxy.cn", "User")
[System.Environment]::SetEnvironmentVariable("RUSTUP_UPDATE_ROOT", "https://rsproxy.cn/rustup", "User")
```

然后：

1. 关闭所有 PowerShell 窗口
2. 重新打开一个新窗口
3. 执行：

```powershell
echo $env:RUSTUP_DIST_SERVER
rustup --version
```

新窗口里也能看到 `https://rsproxy.cn`，就说明长期配置成功。

### 3.6 依赖下载镜像不用你再配仓库

进入 `local-seed` 后，Cargo 会自动读取仓库里的 `.cargo/config.toml`，从 rsproxy 下载依赖。  
如果你还希望这台电脑上的**其他** Rust 项目也走同一镜像，再新建或编辑：

```
C:\Users\<你的用户名>\.cargo\config.toml
```

写入：

```toml
[source.crates-io]
replace-with = "rsproxy-sparse"

[source.rsproxy-sparse]
registry = "sparse+https://rsproxy.cn/index/"
```

只开发 `local-seed` 的话，这一小步可以不做。

### 3.7 第 3 步失败对照

| 现象 | 处理 |
|---|---|
| `rustup` 不是内部或外部命令 | 回到 2.3，先把 PATH 修好 |
| 设置了镜像仍然下载失败 | 检查能否打开 https://rsproxy.cn ；不行就换网络后重试 3.3 |
| 卸载时报 toolchain 不存在 | 忽略，直接执行 `rustup toolchain install stable --profile minimal` |
| 装完仍是旧版本 | 执行 `rustup update stable`，再 `rustc --version` |
| 提示 `toolchain 'stable-...' is not installed` | 执行 3.3 的安装命令 |

---

## ✅ 4. 三样都装好后，做一次总验收

请新开一个 PowerShell，按顺序执行。任何一步失败，先停下来按第 5 节排查，不要跳到下一步。

### 4.1 验收编译器

```powershell
rustc --version
cargo --version
rustup show
```

通过标准：三条都成功，且 `rustc` ≥ 1.82。

### 4.2 验收 MSVC

```powershell
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
& $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
```

通过标准：输出 `BuildTools` 或 Visual Studio 的安装路径，而不是空白。

### 4.3 验收项目能编译

```powershell
cd F:\普菲森德顶级组织\local-seed
pnpm i
pnpm test
cargo test --workspace --exclude local-seed-desktop
cargo check -p local-seed-desktop
```

通过标准：

- `pnpm test` 显示测试通过
- `cargo test` 最后出现 `test result: ok`
- `cargo check -p local-seed-desktop` 最后出现 `Finished`

第一次执行 `cargo test` / `cargo check` 会下载并编译很多依赖，可能要几分钟到十几分钟。只要窗口还在持续输出 `Compiling` / `Checking`，就是正常的，不要关闭。

### 4.4 可选：启动 Gateway 和桌面端

开第一个 PowerShell：

```powershell
cd F:\普菲森德顶级组织\local-seed
cargo run -p gateway
```

看到：

```
gateway listening on 127.0.0.1:9873
```

再开第二个 PowerShell：

```powershell
curl.exe http://127.0.0.1:9873/v1/health
```

应返回：

```
{"ok":true,"service":"local-seed-gateway"}
```

桌面端另开一个 PowerShell：

```powershell
cd F:\普菲森德顶级组织\local-seed
pnpm dev:desktop
```

首次会编译 Tauri，成功后会弹出 LocalSeed 窗口。这个窗口依赖第 0.5 步的 WebView2。

日常开发也可以用三终端，前端热更新和网关热换载都不用关桌面壳：

```powershell
pnpm dev:vite          # 终端 1：前端
pnpm watch:lib         # 终端 2：监听 crates/ 重建网关
pnpm dev:shell         # 终端 3：桌面壳 --no-watch --features reload
pnpm clean:watch       # 终端 4：常驻监听 target/，构建结束后即时回收旧指纹
```

缓存清理命令与自动回收说明见 [`缓存清理指南.md`](./缓存清理指南.md)。三终端细节见 [`桌面客户端开发态指南.md`](./桌面客户端开发态指南.md)。

---

## 🧾 5. 一张清单：做到哪一步算完成

做完一项就勾一项：

- [ ] 能打开 PowerShell，并成功执行 `winget --version`
- [ ] 已安装 Node.js 22+ 和 pnpm 12+
- [ ] WebView2 已安装
- [ ] 已用管理员身份装好 MSVC Build Tools
- [ ] `vswhere` 能输出 Build Tools 路径
- [ ] MSVC 目录下能看到版本号文件夹
- [ ] 如安装程序要求重启，已经重启
- [ ] `rustup` / `cargo` / `rustc` 都能输出版本号
- [ ] `rustc --version` ≥ 1.82
- [ ] 如曾安装中断，已用 rsproxy 镜像重装 `stable`
- [ ] `pnpm test` 通过
- [ ] `cargo test --workspace --exclude local-seed-desktop` 通过
- [ ] `cargo check -p local-seed-desktop` 通过

全部勾完，就可以开始改桌面端和 Gateway 代码。

---

## 🔧 6. 常见报错怎么处理

### 6.1 `link.exe not found`

原因：MSVC 没装好，或装完没重启。

处理：

1. 回到第 1.3 步检查 Build Tools
2. 如果刚装完，先重启电脑
3. 重启后新开 PowerShell，再执行 `cargo check -p local-seed-desktop`

### 6.2 `cargo` / `rustc` / `rustup` 不是内部或外部命令

原因：PATH 还没生效，或 rustup 没装完。

处理：

1. 关闭并重开 PowerShell
2. 仍失败就执行：`$env:PATH = "$env:USERPROFILE\.cargo\bin;" + $env:PATH`
3. 再失败就回到第 2 步或第 3 步

### 6.3 `missing manifest in toolchain`

原因：工具链下载到一半断了。

处理：按第 3.3 步，先卸载再通过镜像重装 `stable`。

### 6.4 下载 crates 超时

现象类似：

```
Failed to connect to index.crates.io
Timeout was reached
transfer too slow
```

处理：

1. 确认当前目录是 `local-seed` 根目录
2. 确认仓库里存在 `.cargo/config.toml`
3. 重新执行刚才的 `cargo` 命令
4. 仍失败时，按 3.6 给用户目录也写一份镜像配置

### 6.5 winget 安装 rustup 一直不结束

处理：按第 2.4 步结束残留进程，再走第 3 步镜像安装。不要同时开两个安装窗口。

### 6.6 安装程序提示重启

处理：重启。重启前不用卸载任何东西。重启后再从第 4 步总验收开始。

### 6.7 杀毒软件导致编译很慢或失败

处理：把下面目录加入杀毒软件排除名单：

```
<你的仓库路径>\local-seed\target
<你的仓库路径>\local-seed\apps\src-tauri\target
```

### 6.8 桌面窗口打不开，但网页端正常

处理：回到第 0.5 步检查 WebView2，安装后重试 `pnpm dev:desktop`。

---

## 📎 7. 相关文件

| 文件 | 作用 |
|---|---|
| [`../rust-toolchain.toml`](../rust-toolchain.toml) | 仓库使用 `stable` 工具链 |
| [`../.cargo/config.toml`](../.cargo/config.toml) | 本仓库的 crates.io 镜像 |
| [`../README.md`](../README.md) | 项目启动命令 |
| [`桌面客户端开发态指南.md`](./桌面客户端开发态指南.md) | 一键启动、三终端开发与网关热换载 |
| [`缓存清理指南.md`](./缓存清理指南.md) | Cargo / Vite 缓存清理与 `pnpm clean:watch` |
| [`TECH_DESIGN.md`](./TECH_DESIGN.md) | 技术栈与构建说明 |

---

*普菲森德开源 · LocalSeed · Windows 桌面 / Gateway 前置环境 · 面向普通开发者逐步安装 · 2026-12-22*
