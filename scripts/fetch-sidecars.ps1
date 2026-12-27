# 在 Windows 上生成占位 sidecar（PowerShell）
# 用法： pwsh -File scripts/fetch-sidecars.ps1
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$binDir = Join-Path $root "apps/src-tauri/binaries"
New-Item -ItemType Directory -Force -Path $binDir | Out-Null

if (-not (Get-Command rustc -ErrorAction SilentlyContinue)) {
    throw "未找到 rustc，请先安装 Rust 工具链（https://rustup.rs）"
}

$triple = (rustc -vV | Select-String '^host:').ToString().Split(' ')[1]
$ext = if ($triple -like "*windows*") { ".exe" } else { "" }

foreach ($name in @("llama-server", "whisper-server", "sd", "piper")) {
    $target = Join-Path $binDir "$name-$triple$ext"
    if (Test-Path $target) {
        Write-Host "· 已存在: $target"
        continue
    }
    Set-Content -Path $target -Value "@echo off`r`necho LocalSeed sidecar placeholder: $name 1>&2`r`nexit /b 78" -NoNewline
    Write-Host "✓ 生成占位: $target"
}

Write-Host ""
Write-Host "真实运行时请替换为 llama.cpp / whisper.cpp / sd.cpp / piper 的 release 二进制。"
