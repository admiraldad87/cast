# OurCasts Complete Sitemap

## User-Facing Routes

### Main Pages
- `/` - Home page
- `/home` - Home page (alternative route)
- `/login` - Login/registration page
- `/auth-page` - Authentication page
- `/profile` - User profile page
- `/maintenance` - Maintenance mode page
- `/not-found` - 404 page

### Content Pages
- `/purpose` - About the purpose of OurCasts
- `/roadmap` - Platform roadmap page
- `/faq` - Frequently asked questions
- `/blog` - Blog listing page
- `/blog/:slug` - Individual blog post
- `/p/:slug` - CMS page by slug
- `/cms-page` - CMS page template
- `/wordpress-page` - WordPress integration page

### Creek Related
- `/creeks` - Creek listing page
- `/creek/:slug` - Creek details page
- `/creek-details` - General creek details page
- `/creek-details-new` - New creek details page design
- `/popular-creeks` - Popular creeks listing page

### Cast Related
- `/featured-casts` - Featured casts page
- `/add-cast` - Add new cast page
- `/create-cast` - Create cast page (alternative route)
- `/edit-cast/:id` - Edit cast with specified ID

### Creator Related
- `/creators` - Creator listing page
- `/creators?action=create` - Creator page with creation action
- `/creator/:id` - Creator profile by ID
- `/creator/@:username` - Creator profile by username
- `/creator-dashboard/:id?` - Creator dashboard (optional ID parameter)
- `/creator-detail` - Creator detail page
- `/edit-creator` - Edit creator profile page
- `/verify-creator/:id` - Verify creator with specified ID

### Collections & User Content
- `/collections` - Collections listing page
- `/collections/:id` - Individual collection page
- `/collection-detail` - Collection detail page template

### Notifications & User Preferences
- `/notifications` - User notifications page
- `/notifications-test` - Test page for notifications
- `/notification-preferences` - Notification preferences page
- `/notificationpreferencespage` - Alternative notification preferences page

### Other Content
- `/lures` - Lures listing page
- `/lures/:id` - Individual lure details page
- `/lure-details` - Lure details page template
- `/templates/template` - Template demo page
- `/test001` - Test page

## Admin Routes

### Dashboard & Content Management
- `/admin/` - Admin dashboard
- `/admin/casts` - Cast management
- `/admin/casts/bulk` - Bulk cast operations
- `/admin/featured-casts` - Featured casts management
- `/admin/featured-casts/all-casts` - View all casts for featuring
- `/admin/cast-management` - Alternative cast management interface

### Creator Management
- `/admin/creators` - Creator management
- `/admin/creators/bulk-update-types` - Bulk update creator types
- `/admin/creators/import/youtube` - Import creators from YouTube
- `/admin/creators/no-level` - View creators without levels
- `/admin/creators/preview/youtube` - Preview YouTube creators for import
- `/admin/creator-edit-modal` - Creator edit modal component
- `/admin/creator-import` - Creator import page
- `/admin/creator-management` - Alternative creator management interface
- `/admin/verification-requests` - Creator verification requests

### Creator Types & Levels
- `/admin/creator-types` - Creator types management
- `/admin/creator-types-stats` - Statistics for creator types
- `/admin/creator-levels` - Creator levels management
- `/admin/creator-levels/assign` - Assign creator levels
- `/admin/creator-levels/unassign` - Unassign creator levels

### Creek Management
- `/admin/creeks` - Creek management
- `/admin/creeks/bulk` - Bulk creek operations
- `/admin/creeks/recalculate-all-baselines` - Recalculate all creek baselines
- `/admin/creeks/update-counties` - Update creek counties
- `/admin/creek-import` - Creek import page
- `/admin/creek-management` - Alternative creek management interface
- `/admin/creek-baseline-recalculation` - Creek baseline recalculation
- `/admin/import-usgs-creeks` - Import creeks from USGS

### Category & Tag Management
- `/admin/categories` - Category management
- `/admin/blog-categories` - Blog category management

### Content & Pages
- `/admin/pages` - Pages management
- `/admin/pages/new` - Create new page
- `/admin/pages/edit/:id` - Edit page with specified ID
- `/admin/faqs` - FAQ management
- `/admin/faq-management` - Alternative FAQ management interface
- `/admin/faqs/import` - Import FAQs

### User Management
- `/admin/users` - User management
- `/admin/user-management` - Alternative user management interface
- `/admin/user-permissions` - User permissions management
- `/admin/permissions` - General permissions management

### Rewards & Achievements
- `/admin/achievements` - Achievements management
- `/admin/awards` - Awards management
- `/admin/awards/types` - Award types management
- `/admin/bass-coins` - Bass coins management
- `/admin/bass-coins/transactions` - Bass coins transactions

### Site Configuration
- `/admin/site-settings` - Site settings management
- `/admin/site-notifications` - Site-wide notifications management
- `/admin/menu` - Menu management
- `/admin/menu/edit-modal` - Menu edit modal component
- `/admin/seo-manager` - SEO management
- `/admin/theme-manager` - Theme management
- `/admin/theme-manager-tabs` - Theme manager with tabs interface
- `/admin/themes` - Themes listing

### Email & Notifications
- `/admin/email` - Email management
- `/admin/email-diagnostics` - Email diagnostic tools
- `/admin/email/send` - Send email interface
- `/admin/notification-testing` - Notification testing tools
- `/admin/test-email` - Test email functionality

### Tournaments & Lures
- `/admin/tournaments` - Tournament management
- `/admin/lures` - Lures management
- `/admin/lures/new` - Create new lure
- `/admin/lures/edit/:id` - Edit lure with specified ID
- `/admin/lure-form` - Lure form component

### Miscellaneous Admin
- `/admin/tutorial-management` - Tutorial management
- `/admin/tutorials/seed` - Seed tutorials
- `/admin/roadmap` - Admin roadmap management
- `/admin/wordpress` - WordPress integration settings
- `/admin/wordpress-config` - WordPress configuration
- `/admin/statistics/current` - Current statistics dashboard
- `/admin/settings` - General settings page
- `/admin/index` - Admin index page
- `/admin/layout` - Admin layout page
- `/admin/iconUtils` - Icon utilities

## API Endpoints

### Authentication & User API
- `/api/register` - Register new user
- `/api/login` - User login
- `/api/logout` - User logout
- `/api/user` - Current user information
- `/api/user/bass-coins` - User's bass coins balance
- `/api/user/bass-coins/award` - Award bass coins to user
- `/api/user/bass-coins/transactions` - Bass coins transaction history
- `/api/auth/tiktok` - TikTok authentication
- `/api/auth/tiktok/callback` - TikTok authentication callback
- `/api/auth/status` - Authentication status
- `/api/verify-email` - Verify user email
- `/api/users/preferences` - User preferences

### Content Management API
- `/api/casts/:id` - Cast operations by ID
- `/api/casts/track` - Track cast interactions
- `/api/categories` - Categories management
- `/api/faqs` - FAQs management
- `/api/themes` - Themes management
- `/api/themes?includeInactive=true` - Include inactive themes
- `/api/seo` - SEO settings
- `/api/seo/by-route` - SEO settings by route
- `/api/menu` - Menu settings
- `/api/menu?type=header` - Header menu items
- `/api/menu?type=main` - Main menu items
- `/api/featured-casts` - Featured casts management
- `/api/tournaments` - Tournament management
- `/api/lures/:id` - Lure management by ID

### Creek Data API
- `/api/creeks` - Creek management
- `/api/creeks/:id` - Creek operations by ID
- `/api/creeks/:id/baseline` - Creek baseline data
- `/api/creeks/:id/refresh` - Refresh creek data
- `/api/creeks/:id/refresh-baseline` - Refresh creek baseline
- `/api/creeks/:usgsId/historical` - Historical creek data
- `/api/creeks/calculate-baselines` - Calculate creek baselines
- `/api/creeks/search` - Search creeks
- `/api/data?interval=P1D` - Daily data
- `/api/data?interval=PT1H` - Hourly data
- `/api/weather/creek/:id` - Weather for specific creek

### Notification API
- `/api/notifications` - Notifications management
- `/api/notifications/:id` - Notification by ID
- `/api/notifications/connections` - Notification connections
- `/api/notifications/read` - Mark notifications as read
- `/api/notifications/preferences` - Notification preferences
- `/api/notifications/test-email` - Test email notifications
- `/api/notifications/test-sms` - Test SMS notifications
- `/api/notifications/test/broadcast` - Test broadcast notifications
- `/api/notifications/test/send` - Test sending notifications
- `/api/push-notification/test` - Test push notifications
- `/api/site-notifications` - Site-wide notifications
- `/api/site-notifications/:id/dismiss` - Dismiss site notification

### Creator & Social API
- `/api/creators` - Creators management
- `/api/creators/:id` - Creator by ID
- `/api/creators/top` - Top creators
- `/api/creators/profile` - Creator profile
- `/api/creator/import/youtube` - Import YouTube creators
- `/api/casts/:id/comments` - Cast comments
- `/api/casts/:id/liked` - Check if cast is liked
- `/api/awards/cast/:id` - Cast awards

### Admin API
- `/api/admin` - Admin API base
- `/api/admin/blog-categories` - Blog categories management
- `/api/admin/casts/bulk` - Bulk cast operations
- `/api/admin/categories` - Categories management
- `/api/admin/creeks/bulk` - Bulk creek operations
- `/api/admin/creeks/update-counties` - Update creek counties
- `/api/admin/email/send` - Send email
- `/api/admin/faqs` - FAQs management
- `/api/admin/faqs/import` - Import FAQs
- `/api/admin/menu` - Menu management
- `/api/admin/permissions` - Permissions management
- `/api/admin/site-settings` - Site settings
- `/api/admin/creator-types` - Creator types
- `/api/admin/creator-types/:type` - Creator type by ID
- `/api/admin/creator-levels` - Creator levels
- `/api/admin/featured-casts/all-casts` - All casts for featuring
- `/api/admin/job-status/:jobId` - Job status by ID

### Media & Upload API
- `/api/upload` - File upload
- `/api/upload-avatar` - Avatar upload
- `/api/upload-thumbnail` - Thumbnail upload
- `/api/video-metadata` - Video metadata

### System & Diagnostic API
- `/api/health` - Health check
- `/api/health/auth` - Authentication health check
- `/api/diagnostics` - System diagnostics
- `/api/email-diagnostics` - Email diagnostics

### Tutorial & Onboarding API
- `/api/tutorials` - Tutorials management
- `/api/tutorials/:id` - Tutorial by ID
- `/api/tutorials/:id/complete` - Complete tutorial
- `/api/tutorials/complete` - Mark tutorials as complete
- `/api/tutorials/reset` - Reset tutorials
- `/api/tutorials/skip` - Skip tutorials
- `/api/tutorials/status` - Tutorial status
- `/api/tutorials/update-step` - Update tutorial step
- `/api/tutorials/by-route` - Tutorials by route