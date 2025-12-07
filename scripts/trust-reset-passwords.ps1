# Temporary trust auth, reset postgres & ourcasts passwords, revert trust
# MUST be run in elevated PowerShell (Run as Administrator)

$ErrorActionPreference = 'Stop'
$hba = "C:\Program Files\PostgreSQL\16\data\pg_hba.conf"
$psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe"
$targetPassword = "QWasZX123!"

Write-Host "[1/7] Backing up pg_hba.conf" -ForegroundColor Cyan
Copy-Item $hba "$hba.bak_trust" -Force

Write-Host "[2/7] Injecting temporary trust rule" -ForegroundColor Cyan
$original = Get-Content $hba
$trustLine = 'host all all 127.0.0.1/32 trust'
if ($original -notmatch [regex]::Escape($trustLine)) {
  @('# TEMP TRUST START', $trustLine, '# TEMP TRUST END') + $original | Set-Content $hba
  Write-Host "Trust line added" -ForegroundColor Yellow
} else {
  Write-Host "Trust line already present" -ForegroundColor Yellow
}

Write-Host "[3/7] Restarting PostgreSQL service to apply trust" -ForegroundColor Cyan
net stop postgresql-x64-16 | Out-Null
net start postgresql-x64-16 | Out-Null
Write-Host "Service restarted" -ForegroundColor Green

Write-Host "[4/7] Altering role passwords under trust" -ForegroundColor Cyan
& $psql -U postgres -h 127.0.0.1 -p 5432 -d postgres -c "ALTER ROLE postgres WITH PASSWORD '$targetPassword';" | Out-Null
& $psql -U postgres -h 127.0.0.1 -p 5432 -d postgres -c "ALTER ROLE ourcasts WITH PASSWORD '$targetPassword';" | Out-Null
Write-Host "Roles updated" -ForegroundColor Green

Write-Host "[5/7] Reverting pg_hba.conf to original" -ForegroundColor Cyan
$reverted = $original
$reverted | Set-Content $hba

Write-Host "[6/7] Restarting PostgreSQL service to enforce passwords" -ForegroundColor Cyan
net stop postgresql-x64-16 | Out-Null
net start postgresql-x64-16 | Out-Null
Write-Host "Service restarted" -ForegroundColor Green

Write-Host "[7/7] Verifying connections with new password" -ForegroundColor Cyan
& $psql "postgresql://postgres:$targetPassword@127.0.0.1:5432/postgres" -c "SELECT current_user;" | Write-Host
& $psql "postgresql://ourcasts:$targetPassword@127.0.0.1:5432/ourcasts" -c "SELECT current_user;" | Write-Host
Write-Host "Password reset flow complete" -ForegroundColor Green
