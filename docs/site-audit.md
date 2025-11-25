# Site Audit — Results (shallow/deep)

Date: 2025-11-24

This document summarizes the audit I ran on the local copy of `CastStream` (branch `main`). It includes static TypeScript check output, server status, quick smoke-tests of common endpoints, and recommended next steps.

## Summary:
- Type system: `npx tsc --noEmit` produced errors in a template file and two broken route files.
- Server process: A Node process is listening on `0.0.0.0:5000` (dev/prod server appears to be running).
- Smoke tests: Root page responded `200 OK`. Several API endpoints returned `500 Internal Server Error`. `GET /api/auth/whoami` returned `404 Not Found`.

## TypeScript check (errors found)
Run command: `npx tsc --noEmit`

Errors (truncated):
- `client/src/pages/templates/ENHANCED_TEMPLATE.tsx` — contains template placeholders like `{{ComponentName}}` causing parse/type errors. (6 errors)
- `server/routes/testing-reports-routes-broken-backup.ts` — unterminated template literal reported.
- `server/routes/testing-reports-routes-broken.ts` — parser errors likely caused by an unmatched `{`/`}` pair; file contains broken or incomplete test route code.

Files with errors (from tsc):
- `client/src/pages/templates/ENHANCED_TEMPLATE.tsx`
- `server/routes/testing-reports-routes-broken-backup.ts`
- `server/routes/testing-reports-routes-broken.ts`

These appear to be developer/test/template files that contain intentionally broken placeholders or leftover debugging code. They cause the type-check to fail across the repo.

## Server status
- `node` process found listening on port `5000`.

## Smoke tests (quick):
Command used (PowerShell):

```
$urls = @('http://localhost:5000/','http://localhost:5000/api/creeks','http://localhost:5000/api/lures','http://localhost:5000/api/notifications','http://localhost:5000/api/auth/whoami');
foreach ($u in $urls){ try{ $r=Invoke-WebRequest -Uri $u -UseBasicParsing -Method GET -TimeoutSec 10; Write-Output "$u -> $($r.StatusCode)" } catch { Write-Output "$u -> ERROR: $($_.Exception.Message)" } }
```

Observed results:
- `http://localhost:5000/` -> 200
- `http://localhost:5000/api/creeks` -> 500 Internal Server Error
- `http://localhost:5000/api/lures` -> 500 Internal Server Error
- `http://localhost:5000/api/notifications` -> 500 Internal Server Error
- `http://localhost:5000/api/auth/whoami` -> 404 Not Found

Notes:
- 500 responses indicate runtime exceptions in server route handlers or missing dependencies/configuration. The TypeScript errors above do not directly explain runtime 500s but indicate some files in `server/routes` may be malformed or contain broken code (see `testing-reports-routes-broken*` files).
- `whoami` returning 404 suggests either the auth route path is different in this build, or route registration skipped an auth endpoint. Confirm `server/routes.ts` and any conditional route registration.

## Immediate next steps (recommended)
1. Inspect server logs when the 500s occur. Start the server in a visible terminal (not background) to capture stack traces:

   Powershell example:

   ```powershell
   $env:NODE_ENV='production'; node dist/index.js
   ```

   Then reproduce the failing endpoint(s) and capture the stack trace.

2. Fix or temporarily move broken test/template files that are failing the TypeScript check:
   - `client/src/pages/templates/ENHANCED_TEMPLATE.tsx` contains template placeholders — replace with a valid component or move to `archive/` if it's only a scaffolding template.
   - `server/routes/testing-reports-routes-broken*.ts` appear to be intentionally broken backups; move them to `archive/` or wrap exports in guards so they do not get parsed by TypeScript and do not register broken routes at runtime.

3. Re-run `npx tsc --noEmit` and the dev/prod build after fixing the above; then re-run smoke tests.

4. Optional: add a small automated smoke-check script to `scripts/` that runs basic endpoint checks and records HTTP status + response time.

## Artifacts created during audit
- `docs/departments-and-features.md` and `docs/departments-and-features.pdf` (inventory of site departments/features)
- `docs/site-audit.md` (this file)

---

If you want, I can now:
- Start the `dist` server in the foreground to capture stack traces for the 500 errors and attach the logs here; or
- Move the broken template and testing-route files into `archive/` and re-run `npx tsc --noEmit` and the smoke tests automatically.

Tell me which you prefer and I'll proceed.
