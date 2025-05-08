# Facebook Authentication Production Deployment Guide

This guide provides instructions for ensuring Facebook authentication works properly in your production environment.

## Overview

We've implemented a production-optimized Facebook authentication solution that addresses the secure connection requirements that Facebook enforces. The key points of this implementation:

1. Uses fully qualified HTTPS callback URLs
2. Uses raw SQL for database operations to bypass TypeScript schema validation issues
3. Includes enhanced error handling and logging
4. Adds diagnostic endpoints for troubleshooting

## Pre-Deployment Checklist

Before deploying to production, ensure the following:

- [x] Facebook App ID and Secret are properly configured in environment variables
- [x] Your Facebook App has the correct domains configured (see below)
- [x] The callback URL is configured correctly with HTTPS

## Facebook App Configuration

1. Go to [https://developers.facebook.com/apps/](https://developers.facebook.com/apps/) and select your app
2. Navigate to Settings > Basic
3. Make sure your app domains include:
   - `ourcasts.com`
   - Any additional domains your application uses

4. Under Facebook Login > Settings, ensure the following:
   - Valid OAuth Redirect URIs includes: `https://ourcasts.com/auth/facebook/callback`
   - Enforce HTTPS is enabled
   - Client OAuth Login is enabled

## Environment Variables

Ensure these environment variables are set in your production environment:

```
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
NODE_ENV=production
```

The `NODE_ENV=production` setting is crucial as it activates the production-optimized Facebook authentication code.

## Deployment Steps

1. Deploy your application with the updated code
2. Run the following command to verify the Facebook authentication configuration:
   ```
   curl https://your-domain.com/api/auth/facebook/connection-check
   ```
   This endpoint will return the current configuration status.

3. Test the Facebook login flow in production by navigating to your login page and clicking the Facebook login button.

## Troubleshooting

If you encounter issues with Facebook authentication in production:

1. Check the server logs for any error messages related to Facebook authentication
2. Verify that the callback URL is correctly set to use HTTPS
3. Ensure that all required domains are added to the Facebook App configuration
4. Check the `/api/auth/facebook/connection-check` endpoint to verify configuration
5. Make sure the production server has HTTPS properly configured

## Advanced: Schema Verification

If users report issues with Facebook login after deployment, you can verify the database schema has the required columns:

```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND (column_name = 'facebook_id' OR column_name = 'facebook_profile_url');
```

Both columns should exist in the database.

## Support

If you continue to experience issues with Facebook authentication in production:

1. Check the Facebook Developer Console for any error messages or notifications
2. Review the Facebook Login documentation for any recent changes to authentication requirements
3. Ensure your app is not in Development Mode (if it is, only registered test users can log in)

---

Remember: In development mode, we use a bypass mechanism to simplify testing. In production, we always use the real Facebook authentication flow with HTTPS.