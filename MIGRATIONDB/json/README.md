# OurCasts Database Export (JSON)

This directory contains JSON export files for the OurCasts database.

## Files
- Individual table files (e.g., `users.json`, `creators.json`, etc.)

## Import Instructions

Use the companion script `import-json-to-db.js` to import this data into a new database.

## Export Information
- Export Date: April 6, 2025
- Total Tables: 27 tables exported

## Table Summary
The following tables were successfully exported:
- users
- creators
- creator_followers
- categories
- casts
- collections
- collection_follows
- collection_items
- comments
- comment_votes
- award_types
- awards
- menu_items
- counties
- creeks
- statistics
- blogs
- blog_categories
- permissions
- page_permissions
- bass_coins_balance
- bass_coins_transactions
- bass_coins_settings
- bass_coins_feature_rewards
- creator_verification_requests
- notifications
- site_settings

## Note
Some tables might not exist in the original database and were skipped during the export process, including:
- blog_permissions
- feature_permissions