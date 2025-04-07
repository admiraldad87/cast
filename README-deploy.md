# OurCasts Deployment Guide

This document outlines the steps for properly deploying the OurCasts platform.

## Pre-deployment Checks

1. Run the test deployment script:
   ```
   node test-deploy.js
   ```
   This will validate that all required files are present for a successful deployment.

2. Ensure your environment variables are configured:
   - `PORT`: The port to run the server on (default: 5001)
   - `NODE_ENV`: Set to 'production' for deployment
   - Database connection variables

## Deployment Steps

1. Click the "Deploy" button in your Replit interface.

2. If you encounter a "Cannot GET /" error after deployment:
   - Check the deployment logs to ensure the build process completed successfully
   - Verify that the client files were built correctly
   - Check that the server was able to locate and serve the static files

## Troubleshooting Deployment

If you encounter issues with deployment, use these diagnostic endpoints:

1. `/api/health` - Provides basic server status information
2. `/api/diagnostics` - Provides detailed information about the server configuration

Common issues and solutions:

1. **"Cannot GET /" error**:
   - The server is running but can't find the static files
   - Solution: Check the deployment build logs and ensure client files built correctly

2. **Server crashes on startup**:
   - Check the logs for any startup errors
   - Make sure all required environment variables are set

3. **API works but UI doesn't load**:
   - This indicates the server is running but static files are not being served
   - Solution: Check the static file paths in the server configuration

## File Structure in Production

After deployment, the file structure should look like:

```
dist/
  ├── client/       # Client-side static files
  │   ├── index.html
  │   ├── assets/
  │   └── ...
  ├── index.js      # Main bundled server
  ├── server/       # Server bootstrap
  │   └── index.js  # Server entry point
  └── server-src/   # Server source (if fallback used)
      └── ...
```

## Support

If you continue to experience deployment issues, please provide:
1. The deployment logs
2. The output from `/api/diagnostics`
3. The specific error messages you're encountering