# Facebook Authentication Debug Guide

## Issue Analysis
The URL `https://ourcasts.com/login?error=facebook-auth-failed&debug=no-user-no-action#_=_` indicates:

- **Facebook authentication initiated successfully**
- **Facebook callback received without errors**
- **Passport authentication reached callback stage**
- **Problem**: No user returned AND no action specified (hence `no-user-no-action`)

## Where to Find Logs

### In Replit Development Environment:
The logs appear in the **workflow console logs** section of the automatic updates. Look for lines starting with:
- `🔍 FACEBOOK AUTH INITIATION DEBUG`
- `🔍 FACEBOOK AUTH CALLBACK DEBUG`
- `🔍 FACEBOOK VERIFY CALLBACK DEBUG`
- `🔍 SOCIAL AUTH HANDLER DEBUG`

### In Production (https://ourcasts.com):
Logs are typically available through your hosting provider's dashboard. For Replit deployments, check the deployment logs in your Replit account.

## What the Debug System Will Show

### 1. Authentication Initiation
```
🔍 FACEBOOK AUTH INITIATION DEBUG - START
Facebook Auth: Request headers: {...}
Facebook Auth: Environment variables check:
Facebook Auth: FACEBOOK_APP_ID present: true/false
Facebook Auth: FACEBOOK_APP_SECRET present: true/false
```

### 2. Facebook Callback
```
🔍 FACEBOOK AUTH CALLBACK DEBUG - START
Facebook Auth: Callback received with query params: {...}
Facebook Auth: Code present: true/false
Facebook Auth: State present: true/false
```

### 3. Passport Authentication
```
🔍 FACEBOOK PASSPORT AUTHENTICATE CALLBACK
Facebook Auth: Passport callback - Error: null/error
Facebook Auth: Passport callback - User: User object present/No user
Facebook Auth: Passport callback - Info: {...}
```

### 4. Social Integration Handler
```
🔍 SOCIAL AUTH HANDLER DEBUG - START
Social Auth: Processing facebook callback for ID: [Facebook ID]
Social Auth: Profile data: [Full profile object]
Social Auth: Email sources checked: {...}
```

## Most Likely Issues

### Issue 1: No Email in Facebook Profile
Since we're using `public_profile` scope (not `email`), Facebook may not provide email data:
```
Social Auth: No email found in profile - proceeding with registration flow
Social Auth: This is expected for Facebook public_profile scope
```

### Issue 2: Session Storage Problem
The social integration handler stores pending data in memory using sessionId:
```
Social Auth: Setting session data for sessionId: [session-id]
Social Auth: Verification - stored data retrieved: true/false
```

### Issue 3: Database Connection Issues
Check for database errors in the social integration handler:
```
🚨 Error in handleSocialAuthCallback: [database error]
```

## Next Steps for Testing

1. **Try Facebook login again** on https://ourcasts.com
2. **Check the production logs** immediately after the attempt
3. **Look for the debug markers** listed above
4. **Share the relevant log output** so we can identify the exact failure point

## Expected Flow

For a new Facebook user (no email scope):
1. Facebook provides profile with ID and displayName only
2. System checks for existing Facebook user (should find none)
3. System attempts email check (will find no email)
4. System should store pending registration data
5. System should return `{ action: 'register' }`
6. User should be redirected to `/facebook-integration` page

The `no-user-no-action` debug parameter suggests step 5 is failing - the system isn't returning the expected action.