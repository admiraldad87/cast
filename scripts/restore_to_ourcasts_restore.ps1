$env:PGPASSWORD = 'QWasZX123!'
# Create a fresh database (ignore errors if it exists)
try {
    & createdb -h 127.0.0.1 -p 5432 -U ourcasts ourcasts_restore
} catch {
    Write-Output "createdb returned non-zero code (may already exist): $_"
}

# Restore into the fresh DB without cleaning (avoid DROP errors)
pg_restore -h 127.0.0.1 -p 5432 -U ourcasts -d ourcasts_restore .\oc-local-backup\ourcasts-pg-backup.dump

# Clear password
Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
Write-Output 'restore-script-complete'