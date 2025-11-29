Param(
  [int]$KeepDays = 7
)

$root = Resolve-Path "$PSScriptRoot\.."
$logsDir = Join-Path $root 'logs'
if (-not (Test-Path $logsDir)) { New-Item -ItemType Directory -Path $logsDir | Out-Null }

$timestamp = (Get-Date).ToString('yyyy-MM-dd_HH-mm-ss')
$latest = Join-Path $logsDir 'error.log'
$rotated = Join-Path $logsDir "error-$timestamp.log"

if (Test-Path $latest) { Copy-Item -Path $latest -Destination $rotated -Force }

$env:NODE_ENV = 'production'
$env:NODE_OPTIONS = '--max-old-space-size=8192'

Write-Output "Starting production server; logging to $latest"
$startInfo = Start-Process -FilePath node -ArgumentList 'dist/index.js' -WorkingDirectory $root -RedirectStandardOutput $latest -RedirectStandardError $latest -NoNewWindow -PassThru
Write-Output "Started PID $($startInfo.Id)"

Get-ChildItem -Path $logsDir -Filter 'error-*.log' | Where-Object { ($_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays)) } | Remove-Item -Force -ErrorAction SilentlyContinue

Write-Output "Prod logging running. Check $latest for errors."
