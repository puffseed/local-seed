<#
.SYNOPSIS
  注册 / 查询 / 卸载 LocalSeed 缓存清理计划任务（Windows 任务计划程序，当前用户级别，无需管理员）。

.DESCRIPTION
  定期执行 `node scripts/clean-cache.mjs --yes --days <Days> --keep <Keep>`，清理 Cargo 旧构建指纹、
  增量缓存、flycheck 临时目录与 Vite .vite 缓存，不触碰源码与 .git。

.PARAMETER Days
  仅清理最近 N 天未更新的旧指纹；0 表示不限时间（默认 2，保守安全）。

.PARAMETER Keep
  每个 crate/pkg 保留最新 N 份构建指纹/增量目录（默认 2）。

.PARAMETER Time
  执行时间 HH:mm（默认 12:00）。

.PARAMETER Schedule
  DAILY 或 WEEKLY（默认 WEEKLY）。

.PARAMETER DayOfWeek
  WEEKLY 模式下的星期（默认 SUNDAY）。

.PARAMETER DryRun
  计划任务仅预览不删除（调试用）。

.PARAMETER Unregister
  卸载名为 LocalSeed-CacheClean 的计划任务。

.PARAMETER RunNow
  注册后立即执行一次（使用当前参数）。

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-task.ps1
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-task.ps1 -Schedule DAILY -Time 04:30 -Days 0
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/register-clean-task.ps1 -Unregister
#>
param(
  [int]$Days = 2,
  [int]$Keep = 2,
  [string]$Time = '12:00',
  [ValidateSet('DAILY', 'WEEKLY')]
  [string]$Schedule = 'WEEKLY',
  [ValidateSet('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')]
  [string]$DayOfWeek = 'SUNDAY',
  [switch]$DryRun,
  [switch]$Unregister,
  [switch]$RunNow
)

$ErrorActionPreference = 'Stop'
$TaskName = 'LocalSeed-CacheClean'
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = (Resolve-Path (Join-Path $ScriptDir '..')).Path
$CleanScript = Join-Path $RepoRoot 'scripts\clean-cache.mjs'

if ($Unregister) {
  $existing = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if ($existing) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
    Write-Host "[clean-task] 已卸载计划任务：$TaskName"
  } else {
    Write-Host "[clean-task] 计划任务不存在：$TaskName"
  }
  exit 0
}

if (-not (Test-Path $CleanScript)) {
  throw "未找到清理脚本：$CleanScript"
}
$node = (Get-Command node -ErrorAction Stop).Source
$cleanArgs = @("`"$CleanScript`"", '--yes', '--days', "$Days", '--keep', "$Keep")
if ($DryRun) { $cleanArgs += '--dry-run' }
$argLine = $cleanArgs -join ' '

$action = New-ScheduledTaskAction -Execute $node -Argument $argLine -WorkingDirectory $RepoRoot
if ($Schedule -eq 'DAILY') {
  $trigger = New-ScheduledTaskTrigger -Daily -At $Time
} else {
  $trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek $DayOfWeek -At $Time
}
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew
$desc = "LocalSeed 缓存清理：每周/每日执行 clean-cache.mjs（days=$Days, keep=$Keep），清理旧 Cargo 构建指纹/增量缓存与 .vite 缓存。"

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description $desc -Force | Out-Null
Write-Host "[clean-task] 已注册计划任务：$TaskName"
Write-Host "[clean-task] 执行命令：`"$node`" $argLine"
Write-Host "[clean-task] 工作目录：$RepoRoot ($Schedule $Time)"

if ($RunNow) {
  Write-Host '[clean-task] 立即执行一次…'
  Start-ScheduledTask -TaskName $TaskName
  Write-Host "[clean-task] 已触发；可用 Get-ScheduledTaskInfo -TaskName $TaskName 查看 LastTaskResult。"
}
