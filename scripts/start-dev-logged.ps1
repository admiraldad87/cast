Param(
  [int]$KeepDays = 3
)

# Ensure logs directory
$logsDir = Join-Path $PSScriptRoot '..\logs' -Resolve
if (-not (Test-Path $logsDir)) { New-Item -ItemType Directory -Path $logsDir | Out-Null }

$timestamp = (Get-Date).ToString('yyyy-MM-dd_HH-mm-ss')
$latest = Join-Path $logsDir 'dev-latest.log'
$rotated = Join-Path $logsDir "dev-$timestamp.log"

# Rotate latest if exists
if (Test-Path $latest) { Copy-Item -Path $latest -Destination $rotated -Force }

# Start npm run dev and redirect output
$npm = 'npm'
$args = @('run','dev')

Write-Output "Starting dev server with logging to $latest"

$startInfo = Start-Process -FilePath $npm -ArgumentList $args -WorkingDirectory (Resolve-Path "$PSScriptRoot\..") -RedirectStandardOutput $latest -RedirectStandardError $latest -NoNewWindow -PassThru

Write-Output "Started PID $($startInfo.Id)"

# Cleanup old logs
Get-ChildItem -Path $logsDir -Filter 'dev-*.log' | Where-Object { ($_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays)) } | Remove-Item -Force -ErrorAction SilentlyContinue

Write-Output "Dev logging running. Use the Log UI at http://localhost:6000/log-ui-client.html to tail logs or view $latest"
