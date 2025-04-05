# OurCasts Deployment Instructions

This document explains how to deploy this application to Replit.

## Preparation

1. Make sure all environment variables are set correctly in the `.env` file:
   - `DATABASE_URL` - PostgreSQL database connection string
   - `TIKTOK_CLIENT_ID` - Your TikTok API client ID
   - `TIKTOK_CLIENT_SECRET` - Your TikTok API client secret
   - `TIKTOK_CALLBACK_URL` - Your TikTok API callback URL
   - `TIKTOK_API_KEY` - Your TikTok API key
   - `YOUTUBE_API_KEY` - Your YouTube API key

2. Ensure your Replit database is provisioned and ready.

## Deployment Process

### Option 1: Use Replit's Deploy Button

1. Click on the "Deploy" button in your Replit project.
2. This will automatically run the build process and deploy your application.

### Option 2: Manual Deployment

If you need to manually trigger the deployment process:

1. Run the build script to create the deployment files:
   ```
   node build.js
   ```

2. Verify that a `dist` folder has been created with the following structure:
   ```
   dist/
   ├── index.js           # Main entry point
   ├── package.json       # Deployment package configuration
   ├── public/            # Static assets
   ├── server/            # Backend code
   ├── uploads/           # User uploads folder
   └── .env               # Environment variables
   ```

3. Deploy the application from Replit's interface.

## Troubleshooting

If you encounter issues during deployment:

1. **Missing dependencies**: Make sure all needed dependencies are included in the `package.json` file in the `dist` folder.
   
2. **Environment variables**: Ensure all environment variables are properly set both in your development environment and in the deployed environment.

3. **Database connection**: Verify that the database connection string is correct and the database is accessible from the deployed application.

4. **Module format issues**: This application uses ES Modules. If you encounter module-related errors, check that all imports/exports are properly configured.

## Post-Deployment Verification

After deploying, verify that:

1. The application loads correctly in the browser
2. You can log in with TikTok authentication
3. Database operations work as expected
4. File uploads function properly

## Need Help?

If you encounter issues during deployment, check the deployment logs for specific error messages.