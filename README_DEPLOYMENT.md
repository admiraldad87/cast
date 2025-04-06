# OurCasts Deployment Guide

This document provides detailed instructions for deploying the OurCasts platform using Replit deployment system.

## Prerequisites

Before deploying, ensure you have:

1. A PostgreSQL database set up and accessible (Replit provides this)
2. Required environment variables configured in your `.env` file
3. All code changes committed and ready for deployment

## Key Environment Variables

The following environment variables should be configured for proper operation:

- `DATABASE_URL`: PostgreSQL connection string (required)
- `SESSION_SECRET`: Secret for session encryption (required)
- `NODE_ENV`: Set to `production` for deployment (required)
- `PORT`: Server port (optional, defaults to 3000)

For TikTok authentication:
- `TIKTOK_CLIENT_ID`: Your TikTok API client ID
- `TIKTOK_CLIENT_SECRET`: Your TikTok API client secret
- `TIKTOK_CALLBACK_URL`: OAuth callback URL for TikTok

For YouTube integration:
- `YOUTUBE_API_KEY`: Your YouTube Data API key

## Deployment Steps

1. **Prepare for deployment**:
   ```bash
   npm run deploy:prepare
   ```
   This command builds the project and prepares all files for deployment in the `dist/` directory.


## Deployment Steps

1. **Prepare for deployment**:
   ```bash
   npm run deploy:prepare
   ```
   This command builds the project and prepares all files for deployment in the `dist/` directory.

2. **In Replits interface**:
   - Click the "Deploy" button in the Replit interface
   - Select "Web Service" as the deployment type
   - Use the default settings for paths and commands

3. **Verify deployment**:
   - Check the deployment logs for any errors
   - Ensure the database connection is established
   - Verify that all API endpoints are responding correctly
