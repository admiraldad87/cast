$ErrorActionPreference = 'Stop'
Write-Host "Setting DATABASE_URL for ourcasts role" -ForegroundColor Cyan
$Env:DATABASE_URL = "postgres://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts"
Write-Host "DATABASE_URL=$Env:DATABASE_URL" -ForegroundColor Yellow
Write-Host "Testing ourcasts connectivity" -ForegroundColor Cyan
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" "postgresql://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts" -c "SELECT current_user;" | Write-Host
Write-Host "Running drizzle migrations (db:push)" -ForegroundColor Cyan
npm run db:push
Write-Host "Migration script finished" -ForegroundColor Green