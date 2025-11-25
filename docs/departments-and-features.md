# Departments and Features

This document lists the major site "departments" (major branches/pages) of the project and the concrete features present under each. This is an inventory only — no suggestions are included.

## Home
- Landing page
- Featured casts and highlights
- Site search

## Creeks
- Creek list and directory
- Creek detail pages with map and metadata
- Creek favorites and follows
- Creek updates and notifications

## Casts (Episodes)
- Cast listing and pagination
- Cast detail page (media player, comments, metadata)
- Creator/episode tagging and search

## Lures (Marketplace)
- Lures listing and search
- Lure detail page (images, descriptions, pricing)
- Lure create/edit for creators
- Price updates / price-scraper background job

## Tournaments
- Tournament listing and discovery
- Tournament detail pages and entry management
- Tournament results and leaderboards

## Creator Profiles / Creators
- Creator profile page (bio, casts, lures)
- Creator dashboards / management pages
- Creator-specific metrics and media uploads

## User Account & Auth
- Sign up / Sign in flows (JWT-based in dev)
- Profile edit and preferences
- Password reset and OAuth legacy hooks (some legacy code exists)

## Notifications
- In-app notifications listing
- Notification preferences/settings
- Mark-as-read, delete notification endpoints

## Community & Social
- Follows and collections
- Comments, likes, favorites
- User collections and followers list

## Media Manager
- Media uploads and management
- Image/video hosting endpoints and preview
- CDN/publication of media assets

## Admin / CMS / Content Tools
- Site pages editor (CMS-like pages)
- SEO tools and sitemap generation
- Users management and permissions
- Menus, site settings, feature toggles
- Content moderation tools

## Gamification (Bass Coins)
- Bass Coins balance and transactions
- Earn/spend flows and admin adjustments

## Integrations & Background Jobs
- Weather alert integration and jobs
- Price-scraper and lure price updater jobs
- Cron jobs for caching and maintenance

## Notifications & Messaging
- Real-time websockets for updates
- Push/notification utilities

## Admin Tools / Utilities
- Media manager, bulk imports, CSV/JSON importers
- Developer/test pages (archived into `archive/`)
- TOS import/creator scripts (restored `create-tos-page.js` present)

## APIs / Server Routes
- Public API endpoints for lists and details
- Protected admin APIs for site management
- Authentication endpoints and token handling

---

Generated inventory of departments and features for repository `CastStream` on branch `main`. Items were derived from `production-ready/client/src/App.tsx`, `server/routes.ts`, and inspected page files.
