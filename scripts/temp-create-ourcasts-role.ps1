$ErrorActionPreference = 'Continue'
$psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe"
$adminConn = "postgresql://postgres:QWasZX123!@127.0.0.1:5432/postgres"
$dbConnAdmin = "postgresql://postgres:QWasZX123!@127.0.0.1:5432/ourcasts"
$appConn = "postgresql://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts"

Write-Host "[1/6] Creating role ourcasts (ignore error if exists)" -ForegroundColor Cyan
& $psql $adminConn -c "CREATE ROLE ourcasts WITH LOGIN PASSWORD 'QWasZX123!' CREATEDB;" 2>$null

Write-Host "[2/6] Altering database owner" -ForegroundColor Cyan
& $psql $adminConn -c "ALTER DATABASE ourcasts OWNER TO ourcasts;" 2>$null

Write-Host "[3/6] Granting schema privileges" -ForegroundColor Cyan
& $psql $dbConnAdmin -c "GRANT ALL ON SCHEMA public TO ourcasts;" 2>$null

Write-Host "[4/6] Setting default privileges" -ForegroundColor Cyan
& $psql $dbConnAdmin -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO ourcasts; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO ourcasts;" 2>$null

Write-Host "[5/6] Verifying login as ourcasts" -ForegroundColor Cyan
& $psql $appConn -c "SELECT current_user;" 2>$null

Write-Host "[6/6] Role setup script complete" -ForegroundColor Green