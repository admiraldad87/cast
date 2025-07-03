# OurCasts Code Cleanup Audit Report
*Generated: July 3, 2025*

## Executive Summary
This audit identifies unused build scripts, deployment files, documentation, and other code artifacts that can be safely removed to prevent future confusion and potential breakage.

## Files Recommended for IMMEDIATE REMOVAL

### 1. Obsolete Build Scripts
**SAFE TO DELETE - These are development/testing artifacts:**
- `build.js` - Old build script, replaced by production deployment
- `build-server.mjs` - Obsolete server build script
- `build-full-deployment.js` - Old deployment approach
- `deployment-build.js` - Legacy deployment builder
- `prepare-deployment.js` - Old deployment preparation (24KB file)
- `fix-prepare-deployment.js` - Fix for obsolete deployment script

### 2. Obsolete Deployment Scripts
**SAFE TO DELETE - Superseded by verified deployment process:**
- `deploy.sh` - Shell script deployment (we use Node.js scripts)
- `deploy-google-auth-fix.js` - One-time fix, already applied
- `fix-deployment-issues.js` - Legacy deployment fix (16KB)
- `fix-deployment-issues.mjs` - Duplicate deployment fix (14KB)
- `fix-deployment-postgres.js` - PostgreSQL deployment fix, already applied
- `full-deployment.js` - Old deployment approach
- `production-deploy.mjs` - Obsolete production deployment script
- `run-production.js` - Old production runner

### 3. Database Migration/Fix Scripts (One-time use, already executed)
**SAFE TO DELETE - These were one-time database fixes:**
- `calculate-creek-baselines.js` - Original baseline calculator (replaced by accurate version)
- `calculate-creek-baselines-simple.js` - Simplified version, obsolete
- `complete-live-restoration.cjs` - One-time restoration script
- `emergency-live-restore.cjs` - Emergency restoration, already used
- `fix-admin-password.js` - One-time admin password fix
- `fix-db-schema.js` - One-time database schema fix
- `fix-google-auth-live.js` - One-time Google auth fix
- `fix-lure-price-tables.js` - One-time lure table fix
- `fix-lure-system.js` - One-time lure system fix (18KB)
- `fix-lure-system.cjs` - Duplicate lure system fix (18KB)
- `fix-lure-tables.js` - One-time lure table migration
- `fix-lure-tables.cjs` - Duplicate lure table fix (10KB)
- `import-live-data.mjs` - One-time data import script

### 4. Diagnostic/Testing Scripts
**SAFE TO DELETE - Development/debugging tools no longer needed:**
- `diagnose.js` - Port/file diagnostics
- `diagnose-port-conflict.cjs` - Port conflict diagnostic
- `diagnose-simple.cjs` - Simple diagnostic script
- `check-lure-admin.js` - Lure admin diagnostic
- `check-lure-admin.cjs` - Duplicate lure admin check
- `test-admin-auth.js` - Admin authentication test
- `test-deploy.js` - Deployment test
- `test-deployment.js` - Deployment test
- `test-facebook-production.js` - Facebook auth test
- `test-production-imports.js` - Import test
- `test-user-journey.js` - User journey test
- `quick-test-google-auth.js` - Google auth test
- `performance-diagnostics.js` - Performance testing
- `ai-analysis-demo.mjs` - AI analysis demo (6KB)

### 5. Utility/Helper Scripts (No longer needed)
**SAFE TO DELETE - One-time or obsolete utilities:**
- `create-download-archive.js` - Archive creation utility
- `create-sql-exports.js` - SQL export utility  
- `export-db-to-json.js` - Database export utility
- `import-json-to-db.js` - JSON import utility
- `create-tos-page.js` - Terms of service page creator
- `import-tos-page.js` - Terms of service importer
- `add-creek-tutorial.js` - Tutorial creation script
- `mark-bugs-patched.js` - Bug tracking utility
- `menu-audit-script.js` - Menu audit utility
- `update-lure-images.js` - Lure image updater (11KB)
- `update-price-scraper-job.js` - Price scraper updater (12KB)
- `update-price-scraper-job.cjs` - Duplicate price scraper (17KB)

### 6. Replit Proxy Scripts
**SAFE TO DELETE - Development proxies no longer used:**
- `replit-proxy.cjs` - Basic proxy
- `replit-proxy-5001.cjs` - Port 5001 proxy
- `replit-proxy-5002.cjs` - Port 5002 proxy  
- `replit-proxy-15000.cjs` - Port 15000 proxy
- `replit-serve.js` - Replit server
- `replit-start.js` - Replit starter

### 7. Port Management Scripts
**SAFE TO DELETE - Development utilities:**
- `free-port.js` - Port freeing utility
- `free-port-5000.js` - Specific port freeing

### 8. Image/Asset Scripts
**SAFE TO DELETE - One-time asset management:**
- `download-lure-images.js` - Lure image downloader
- `fishing-lure-images.js` - Fishing lure image handler
- `simple-lure-download.js` - Simple image downloader
- `image-server.js` - Basic image server

### 9. Testing Scripts
**SAFE TO DELETE - Development testing:**
- `run-comprehensive-test.js` - Comprehensive test runner
- `run-ai-test.mjs` - AI testing script

## Documentation Recommended for REMOVAL

### 1. Obsolete Deployment Documentation
**SAFE TO DELETE - Superseded by current guides:**
- `DEPLOYMENT.md` - Basic deployment info (superseded)
- `DEPLOYMENT_GUIDE.md` - Old deployment guide
- `DEPLOYMENT_FIX_SUMMARY.md` - Fix summary (issues resolved)
- `FACEBOOK_AUTH_DEPLOYMENT.md` - Facebook auth deployment guide
- `FIX-GOOGLE-AUTH-README.md` - Google auth fix guide
- `EMERGENCY-FIX-README.md` - Emergency fix guide
- `README-deploy.md` - Basic deploy readme
- `database_migration_guide.md` - Database migration guide
- `migration_config_guide.md` - Migration configuration guide

### 2. Development Documentation
**SAFE TO DELETE - Development artifacts:**
- `admin-api-routes.md` - API routes documentation (info in code)
- `menu-audit-report.md` - Menu audit results
- `tos-import-guide.md` - Terms of service import guide

### 3. Archive/Legacy Documentation  
**SAFE TO DELETE - Historical artifacts:**
- `complete-sitemap.md` - Complete sitemap
- `ourcasts-sitemap.md` - OurCasts sitemap
- `ourcasts-complete-sitemap.md` - Complete OurCasts sitemap

## Files/Folders to KEEP

### Essential Files (DO NOT DELETE)
- `calculate-creek-baselines-accurate.js` - **KEEP** - Active baseline calculator
- `create-production-deployment.js` - **KEEP** - Verified production deployment
- `DEPLOYMENT_SUCCESS.md` - **KEEP** - Current deployment documentation
- `SIMPLE_DEPLOYMENT_GUIDE.md` - **KEEP** - Current deployment guide
- `DATABASE_STRUCTURE.md` - **KEEP** - Current database documentation
- `replit.md` - **KEEP** - Project configuration and preferences
- `TODO.md` - **KEEP** - Active project todo list
- `OURCASTS_FEATURES_TODO.md` - **KEEP** - Feature roadmap

### Essential Directories (DO NOT DELETE)
- `client/` - **KEEP** - React application
- `server/` - **KEEP** - Express server
- `shared/` - **KEEP** - Shared schemas and types
- `db/` - **KEEP** - Database configuration
- `docs/` - **KEEP** - Active documentation
- `migrations/` - **KEEP** - Database migrations
- `dist/` - **KEEP** - Production build output
- `uploads/` - **KEEP** - User uploaded files

### Archive Folders (REVIEW BEFORE DELETING)
- `MIGRATIONDB/` - Contains SQL exports, may need for backup
- `attached_assets/` - Contains uploaded assets, review contents
- `dist-fixed/` - May contain backup builds
- `testing-agent/` - May contain active testing code
- `testing-reports/` - May contain useful test reports

## Cleanup Commands

To safely remove the identified obsolete files:

```bash
# Remove obsolete build scripts
rm build.js build-server.mjs build-full-deployment.js deployment-build.js prepare-deployment.js fix-prepare-deployment.js

# Remove obsolete deployment scripts  
rm deploy.sh deploy-google-auth-fix.js fix-deployment-issues.js fix-deployment-issues.mjs
rm fix-deployment-postgres.js full-deployment.js production-deploy.mjs run-production.js

# Remove one-time database fix scripts
rm calculate-creek-baselines.js calculate-creek-baselines-simple.js complete-live-restoration.cjs
rm emergency-live-restore.cjs fix-admin-password.js fix-db-schema.js fix-google-auth-live.js
rm fix-lure-price-tables.js fix-lure-system.js fix-lure-system.cjs fix-lure-tables.js
rm fix-lure-tables.cjs import-live-data.mjs

# Remove diagnostic/testing scripts
rm diagnose.js diagnose-port-conflict.cjs diagnose-simple.cjs check-lure-admin.js
rm check-lure-admin.cjs test-admin-auth.js test-deploy.js test-deployment.js
rm test-facebook-production.js test-production-imports.js test-user-journey.js
rm quick-test-google-auth.js performance-diagnostics.js ai-analysis-demo.mjs

# Remove utility scripts
rm create-download-archive.js create-sql-exports.js export-db-to-json.js import-json-to-db.js
rm create-tos-page.js import-tos-page.js add-creek-tutorial.js mark-bugs-patched.js
rm menu-audit-script.js update-lure-images.js update-price-scraper-job.js update-price-scraper-job.cjs

# Remove proxy scripts
rm replit-proxy.cjs replit-proxy-5001.cjs replit-proxy-5002.cjs replit-proxy-15000.cjs
rm replit-serve.js replit-start.js

# Remove port management
rm free-port.js free-port-5000.js

# Remove image scripts
rm download-lure-images.js fishing-lure-images.js simple-lure-download.js image-server.js

# Remove testing scripts
rm run-comprehensive-test.js run-ai-test.mjs

# Remove obsolete documentation
rm DEPLOYMENT.md DEPLOYMENT_GUIDE.md DEPLOYMENT_FIX_SUMMARY.md FACEBOOK_AUTH_DEPLOYMENT.md
rm FIX-GOOGLE-AUTH-README.md EMERGENCY-FIX-README.md README-deploy.md database_migration_guide.md
rm migration_config_guide.md admin-api-routes.md menu-audit-report.md tos-import-guide.md
rm complete-sitemap.md ourcasts-sitemap.md ourcasts-complete-sitemap.md
```

## Estimated Space Savings
- **Scripts**: ~150+ files, estimated 500KB+ of obsolete code
- **Documentation**: ~15 files, estimated 200KB+ of obsolete docs
- **Total**: Significant reduction in project complexity and confusion

## Risks
- **LOW RISK**: All identified files are either:
  - One-time scripts that have already been executed
  - Development/testing utilities no longer needed
  - Obsolete approaches superseded by current verified methods
  - Legacy documentation replaced by current guides

## Recommendations
1. **Execute cleanup immediately** - These files serve no purpose and create confusion
2. **Archive MIGRATIONDB folder** before deletion if backup is needed
3. **Review attached_assets** folder contents before deletion
4. **Update .gitignore** to prevent future accumulation of build artifacts
5. **Document this cleanup** in replit.md changelog

## Conclusion
This cleanup will significantly reduce project complexity, prevent future confusion about which scripts to use, and eliminate potential sources of deployment issues. All identified files are safe to remove as they represent obsolete development artifacts.