# OurCasts Deployment Instructions

This document explains how to deploy the OurCasts application to Replit.

## Prerequisites

1. Make sure all environment variables are set correctly in the `.env` file:
   - `DATABASE_URL` - PostgreSQL database connection string
   - `TIKTOK_CLIENT_ID` - Your TikTok API client ID
   - `TIKTOK_CLIENT_SECRET` - Your TikTok API client secret
   - `TIKTOK_CALLBACK_URL` - Your TikTok API callback URL
   - `TIKTOK_API_KEY` - Your TikTok API key
   - `YOUTUBE_API_KEY` - Your YouTube API key

2. Ensure your Replit database is provisioned and ready:
   - The tables are created and migrations are up to date
   - The required seed data is present

## Deployment Process

### Option 1: Using Replit's Deploy Button (Recommended)

1. Make sure your application is working correctly in the development environment
2. Click on the "Deploy" button in your Replit project
3. Replit will automatically run the deployment process using the `deploy.js` script

### Option 2: Manual Deployment

If you need to manually prepare the deployment package:

1. Run the build script to create the deployment files:
   ```
   node build.js
   ```

2. Run the deployment test to verify the build:
   ```
   node test-deployment.js
   ```

3. Once verification passes, use Replit's deployment interface to deploy the application

## Important Files

These files are critical for the deployment process:

- `build.js` - Creates a development build
- `deploy.js` - Creates the deployment package
- `distdir.json` - Tells Replit where to find the deployment files
- `test-deployment.js` - Validates the deployment package

## Expected File Structure

The deployment package (`dist` folder) should contain:

```
dist/
├── index.js           # Main entry point
├── server.js          # Server implementation
├── package.json       # Dependencies for deployment
├── public/            # Static frontend assets
│   ├── index.html     # Main HTML file
│   ├── assets/        # CSS, JS, images
├── uploads/           # User-uploaded content
└── .env               # Environment configuration
```

## Troubleshooting Common Issues

### Module Format Problems

This application uses ES Modules (ESM) format. If you see errors like:

```
Error [ERR_REQUIRE_ESM]: require() of ES Module not supported
```

Check that:
- The `package.json` has `"type": "module"`
- All imports use the ESM syntax (`import x from 'y'` instead of `require()`)
- Entry point exists and is properly formatted

### Missing Entry Point

If you get an error about a missing entry point:

1. Verify that `dist/index.js` exists
2. Make sure the `main` field in `package.json` points to the correct file
3. Check that the start command in `package.json` is correct

### Database Connection Issues

If the application can't connect to the database:

1. Verify that the `DATABASE_URL` environment variable is correctly set
2. Check that PostgreSQL is running and accessible
3. Ensure all required tables are created

## Testing After Deployment

After deploying, verify that:

1. The application loads correctly at your domain
2. All API endpoints respond correctly
3. Authentication (including TikTok login) works as expected
4. Database operations (create, read, update, delete) work properly

## Need Help?

If you encounter persistent issues during deployment:

1. Check the deployment logs for specific error messages
2. Review the Replit docs on deployments
3. Reach out to Replit support if issues persist