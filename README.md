# Creek Import Instructions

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
