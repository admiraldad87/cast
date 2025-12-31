$env:PGPASSWORD = 'QWasZX123!'
Write-Output '=== creeks columns ==='
psql -h 127.0.0.1 -p 5432 -U ourcasts -d ourcasts_restore -c "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='creeks' ORDER BY ordinal_position;"
Write-Output '=== creators columns ==='
psql -h 127.0.0.1 -p 5432 -U ourcasts -d ourcasts_restore -c "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='creators' ORDER BY ordinal_position;"
Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
Write-Output 'inspect-complete'