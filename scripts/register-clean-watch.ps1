<#
.SYNOPSIS
  注册 / 卸载 LocalSeed Cargo 旧指纹即时清理守护进程（Windows 任务计划程序，当前用户登录自启，无需管理员）。

.DESCRIPTION
  注册名为 LocalSeed-CleanWatch 的登录自启任务，执行
  `node scripts/clean-watch.mjs --keep <Keep> --grace <Grace> --interval <Interval>`：
  递归监听 target/ 与 apps/src-tauri/target/ 的构建指纹变化，防抖后回收旧指纹（每组保留最新 Keep 份），
  保护窗内的目录视为正在编译而跳过；不触碰源码、.git、node_modules/.vite、dist。

.PARAMETER Keep
  每个 crate/pkg 保留最新 N 份构建指纹（默认 2）。

.PARAMETER Grace
  N 秒内有改动的目录视为活跃暂不清理（默认 30；0 = 关闭保护窗）。

.PARAMETER Interval
  周期兜底扫描间隔秒数（默认 20）。

.PARAMETER LogFile
  可选：守护进程日志追加写入的文件路径（相对路径按仓库根解析）。

.PARAMETER DryRun
  守护进程只预览不删除（调试用）。

.PARAMETER RunNow
  注册后立即启动一次守护进程。

.PARAMETER Unregister
  停止并卸载 LocalSeed-CleanWatch 任务。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-watch.ps1
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-watch.ps1 -Keep 2 -Grace 30 -Interval 20
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-watch.ps1 -RunNow
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-watch.ps1 -Unregister
#>
param(
  [int]$Keep = 2,
  [int]$Grace = 30,
  [int]$Interval = 20,
  [string]$LogFile = '',
  [switch]$DryRun,
  [switch]$RunNow,
  [switch]$Unregister
)

$ErrorActionPreference = 'Stop'
$TaskName = 'LocalSeed-CleanWatch'
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ScriptDir '..')).Path
$WatchScript = Join-Path $RepoRoot 'scripts\clean-watch.mjs'

if ($Unregister) {
  $existing = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if ($existing) {
    if ($existing.State -eq 'Running') {
      Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    }
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    Write-Host "[clean-watch-task] 已卸载计划任务：$TaskName"
  } else {
    Write-Host "[clean-watch-task] 计划任务不存在：$TaskName"
  }
  exit 0
}

if (-not (Test-Path $WatchScript)) {
  throw "未找到即时清理脚本：$WatchScript"
}
$node = (Get-Command node -ErrorAction Stop).Source
$cleanArgs = @("`"$WatchScript`"", '--keep', "$Keep", '--grace', "$Grace", '--interval', "$Interval")
if ($LogFile) {
  $cleanArgs += @('--log', "`"$LogFile`"")
}
if ($DryRun) {
  $cleanArgs += '--dry-run'
}
$argLine = $cleanArgs -join ' '

$action = New-ScheduledTaskAction -Execute $node -Argument $argLine -WorkingDirectory $RepoRoot
$trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME" -RandomDelay (New-TimeSpan -Seconds 20)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
  -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
$desc = "LocalSeed Cargo 旧指纹即时清理守护进程：登录自启，监听 target 变化即时回收旧指纹（keep=$Keep, grace=${Grace}s, interval=${Interval}s）。"

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description $desc -Force | Out-Null
Write-Host "[clean-watch-task] 已注册登录自启任务：$TaskName"
Write-Host "[clean-watch-task] 执行命令：`"$node`" $argLine"
Write-Host "[clean-watch-task] 工作目录：$RepoRoot"

$legacy = Get-ScheduledTask -TaskName 'LocalSeed-CacheClean' -ErrorAction SilentlyContinue
if ($legacy) {
  Write-Host '[clean-watch-task] 检测到旧的定期清理任务 LocalSeed-CacheClean；即时清理已覆盖其职责，可用 scripts/register-clean-task.ps1 -Unregister 卸载（两者并存也不冲突）。'
}

if ($RunNow) {
  Write-Host '[clean-watch-task] 立即启动一次守护进程…'
  Start-ScheduledTask -TaskName $TaskName
  Write-Host "[clean-watch-task] 已触发；可用 Get-ScheduledTask -TaskName '$TaskName' | Format-List * 查看状态。"
}
