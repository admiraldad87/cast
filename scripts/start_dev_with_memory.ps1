$env:DATABASE_URL = 'postgres://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts_restore'
$env:NODE_OPTIONS = '--max-old-space-size=4096'
if(-not (Test-Path 'logs')) { New-Item -ItemType Directory -Path 'logs' | Out-Null }
Start-Process -FilePath 'C:\Program Files\nodejs\npm.cmd' -ArgumentList 'run','dev' -WorkingDirectory 'C:\Users\andre\ourcasts\cast' -RedirectStandardOutput 'C:\Users\andre\ourcasts\cast\logs\dev-out.log' -RedirectStandardError 'C:\Users\andre\ourcasts\cast\logs\dev-err.log' -WindowStyle Hidden
Write-Output 'started-dev-with-memory'