# OurCasts Platform Deployment Guide

This document provides detailed instructions for deploying the OurCasts platform using Replit Deployments.

## Pre-Deployment Preparation

### 1. Run Test Deployment

Before proceeding with the actual deployment, run the test deployment script to verify everything is set up correctly:

```bash
node test-deploy.js
```

This script will:
- Run the deployment build process
- Verify that all necessary files are created
- Check that the client and server builds are complete
- Validate the structure of key files like index.html

### 2. Environment Variables

Ensure all required environment variables are configured:

- `PORT`: Set to 5000 for Replit compatibility (or let the system assign one)
- `NODE_ENV`: Should be set to 'production' for deployment
- `DATABASE_URL`: Connection string for PostgreSQL database

### 3. Environment Secrets

Make sure all required API authentication secrets are configured:

- `TIKTOK_CLIENT_ID`
- `TIKTOK_CLIENT_SECRET`
- `TIKTOK_CALLBACK_URL`
- `YOUTUBE_API_KEY`
- `TIKTOK_API_KEY`

## Deployment Process

### Using Replit Deployment

1. Click the "Deploy" button in the Replit interface
2. Choose deployment settings:
   - Domain: Select your preferred domain or use the default `.replit.app` domain
   - Environment: Use the production environment
   - Start Command: Use `node dist/server/index.js`

### Manual Deployment Steps

If you need more control over the deployment process:

1. Build the application:
   ```bash
   node deployment-build.js
   ```

2. Verify the build output structure:
   ```
   dist/
     ├── client/        # Client-side static files
     │   ├── index.html
     │   ├── assets/
     │   └── ...
     ├── index.js       # Main bundled server
     ├── server/        # Server bootstrap code
     │   └── index.js   # Server entry point
     └── server-src/    # Server source (if fallback used)
         └── ...
   ```

3. Start the server:
   ```bash
   node dist/server/index.js
   ```

## Post-Deployment Verification

After deployment, verify that everything is working correctly:

1. **Health Check**: Visit `/api/health` to confirm the server is running
2. **API Endpoints**: Test core API endpoints to verify they're working
3. **Static Files**: Ensure the client-side application loads correctly
4. **Database Connection**: Verify that the application can connect to the database

## Troubleshooting Deployment Issues

### "Cannot GET /" Error

If you see a "Cannot GET /" error after deployment:

1. Check the server logs for errors
2. Visit `/api/diagnostics` for detailed information about the server state
3. Verify that static files were built and are being served correctly

### Static File Issues

If the client application isn't loading:

1. Check that the client build was successful
2. Verify the static file paths in the server configuration
3. Look for errors in the server logs related to static file serving

### API Connection Issues

If the API endpoints aren't working:

1. Check database connection status
2. Verify that all required environment variables are set
3. Check for errors in the server logs

### Port Conflicts

The server is designed to handle port conflicts automatically by trying different ports,
but if you still encounter issues:

1. Explicitly set the PORT environment variable
2. Check for other processes that might be using the same port
3. Restart the Replit instance

## Security Considerations

1. Always use environment secrets for sensitive information
2. Ensure database credentials are properly secured
3. Use HTTPS for production deployments

## Additional Resources

- [README.md](./README.md) - General project information
- [server/production.ts](./server/production.ts) - Production server configuration
- [deployment-build.js](./deployment-build.js) - Deployment build script

For any deployment issues that aren't covered in this guide, please check the Replit Deployments documentation.