
# UPDATED TODO LIST - Only Outstanding Items

## 🔴 CRITICAL ISSUES TO FIX

### Lure Admin System Issues
- [ ] **Fix "View" button URLs** - Still generating incorrect paths instead of SEO-friendly format (species/maker/name)
- [ ] **Fix Edit Page Data Display** - Edit page shows empty form despite successful API calls to fetch lure data
- [ ] **Fix Delete Functionality** - Delete operations may still have authentication or error handling issues

### Database Schema Issues  
- [ ] **Fix Logo Column Error** - `Property 'logo' does not exist on type` error in lure-routes.ts line 351
- [ ] **Fix Simple Lure API Schema Mismatch** - Column name mismatches (brand vs brandId, image_url vs imageUrl, etc.)

## 🟡 MEDIUM PRIORITY IMPROVEMENTS

### Lure System Enhancements
- [ ] **Add Bulk Operations** - Allow bulk edit/delete of multiple lures
- [ ] **Add Image Upload** - Implement proper image upload functionality for lure management
- [ ] **Add Lure Categories Management** - Admin interface for managing lure categories and brands

### URL & SEO Improvements  
- [ ] **Implement Proper Slug Generation** - Ensure all lure detail URLs use consistent SEO-friendly format
- [ ] **Add URL Validation** - Validate and sanitize URL slugs for special characters

### Testing & Quality Assurance
- [ ] **Fix Testing Reports Dashboard** - Authentication issues with admin endpoints at `/admin/api/reports`
- [ ] **Fix Token Refresh Mechanism** - Testing reports API endpoint failing due to auth issues

## 🟢 LOW PRIORITY / FUTURE ENHANCEMENTS

### Price Tracking System
- [ ] **Fix Price Scraper SQL Error** - Address syntax error in lure price updater
- [ ] **Add Price History Charts** - Visual price tracking over time
- [ ] **Add Price Alerts** - Email/SMS notifications for price drops

### General Improvements
- [ ] **Add Error Logging** - Comprehensive error tracking and logging system  
- [ ] **Add API Rate Limiting** - Protect against API abuse
- [ ] **Add Data Validation** - Stronger input validation across all forms

### Code Cleanup
- [ ] **Remove Obsolete Documentation** - Clean up outdated deployment guides and legacy docs as identified in CODE_CLEANUP_AUDIT.md
- [ ] **Archive Legacy Test Files** - Review and archive old testing reports and migration files

---

## 🎯 IMMEDIATE NEXT STEPS

1. **Fix "View" button URL generation** to use proper SEO format
2. **Fix edit page data display** so form fields populate correctly  
3. **Fix database schema column mismatches** causing property errors
4. **Fix testing reports authentication** to restore admin dashboard functionality

The core authentication and data retrieval systems are working correctly. The remaining issues are primarily frontend display, URL generation, and testing infrastructure problems.
