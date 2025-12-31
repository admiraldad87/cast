$env:DATABASE_URL = 'postgres://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts_restore'
if(-not (Test-Path 'logs')) { New-Item -ItemType Directory -Path 'logs' | Out-Null }
# Start npm dev in a new background process; logs redirected to logs folder
Start-Process -FilePath npm -ArgumentList 'run','dev' -WorkingDirectory 'C:\Users\andre\ourcasts\cast' -RedirectStandardOutput 'C:\Users\andre\ourcasts\cast\logs\dev-out.log' -RedirectStandardError 'C:\Users\andre\ourcasts\cast\logs\dev-err.log' -WindowStyle Hidden
Write-Output 'started-dev-with-ourcasts_restore'