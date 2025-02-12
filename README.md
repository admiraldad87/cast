# Creek Import Instructions

## Password Salt Management

The application uses a salt for password hashing. The salt should not be changed once users have registered, as it would invalidate existing password hashes. If you need to update the salt:

1. Generate a new salt for new password hashes only
2. Implement a migration strategy for existing users
3. Update password hashes when users log in or change passwords

Note: Changing the salt will require all existing users to reset their passwords.

## Creek Import Instructions

To run the bulk import:

1. In your browser's developer tools (F12):
   - Go to the "Application" or "Storage" tab
   - Look for Cookies under your site's domain
   - Find the `connect.sid` cookie
   - Copy the entire cookie value (including `s%3A` prefix)

2. Run the import script with your session cookie:
```bash
SESSION_COOKIE="connect.sid=your_cookie_value_here" npx tsx scripts/import-creeks.ts test-creeks.json
```
