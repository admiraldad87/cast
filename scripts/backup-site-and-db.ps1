$root = 'C:\Users\andre\ourcasts\cast'
Set-Location $root
$backupDir = Join-Path $root 'oc-local-backup'
if(-not (Test-Path $backupDir)) { New-Item -ItemType Directory -Path $backupDir | Out-Null; Write-Output 'Created oc-local-backup directory' } else { Write-Output 'oc-local-backup already exists' }

$paths = @()
foreach($p in @('server','public','src','migrations','package.json','drizzle.config.ts','db','database-import')) {
    $full = Join-Path $root $p
    if(Test-Path $full) { $paths += $full }
}

if($paths.Count -eq 0) {
    Write-Output 'No site files found to archive'
} else {
    Write-Output ('Archiving: {0}' -f ($paths -join ', '))
    Compress-Archive -Path $paths -DestinationPath (Join-Path $backupDir 'site-backup.zip') -Force
    Write-Output "Site archive created: $backupDir\site-backup.zip"
}

$conn = 'postgres://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts'
Write-Output 'Attempting pg_dump to create DB dump (if pg_dump is available)...'
try {
    & pg_dump $conn -Fc -f (Join-Path $backupDir 'ourcasts-db.dump')
    Write-Output ('pg_dump completed: {0}' -f (Join-Path $backupDir 'ourcasts-db.dump'))
} catch {
    Write-Output ('pg_dump failed: {0}' -f $_.Exception.Message)
    $fallback = Join-Path $root 'database-import\full-backup-2025-12-07.sql'
    if(Test-Path $fallback) {
        Copy-Item $fallback (Join-Path $backupDir 'full-backup-2025-12-07.sql') -Force
        Write-Output 'Copied fallback SQL backup to oc-local-backup'
    } else {
        Write-Output 'No fallback SQL backup found to copy'
    }
}

Write-Output 'Backup script finished.'
