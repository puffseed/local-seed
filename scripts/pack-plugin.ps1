param(
  [Parameter(Mandatory = $true)]
  [string]$Src
)
$ErrorActionPreference = "Stop"
if (-not (Test-Path (Join-Path $Src "plugin.json"))) {
  throw "$Src 下没有 plugin.json"
}
$manifest = Get-Content (Join-Path $Src "plugin.json") -Raw | ConvertFrom-Json
$name = "$(Split-Path $manifest.id -Leaf)-$($manifest.version).lsplugin"
$dest = Join-Path (Resolve-Path $Src) $name
if (Test-Path $dest) { Remove-Item $dest -Force }
Compress-Archive -Path (Join-Path $Src "*") -DestinationPath $dest
Write-Host "✓ 已生成 $dest"
