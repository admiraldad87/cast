# OurCasts Deployment Guide

This guide covers how to properly deploy the OurCasts platform to Replit.

## Prerequisites

1. Your Replit account has the necessary permissions to deploy
2. You have a PostgreSQL database setup
3. Required environment variables are configured

## Steps to Deploy

### 1. Configuration

Make sure your `.replit.deploy` file has the following settings:

```toml
# Custom deployment configuration for Replit
build = "node prepare-deployment.js"
run = "NODE_ENV=production PORT=5001 node dist/server/index.js"
entrypoint = "dist/server/index.js"

[build_env]
NODE_VERSION = "20"

[interface]
[interface.api]
baseUrl = "/"

[nix]
channel = "stable-23_11"

[deployment]
run = "NODE_ENV=production PORT=5001 node dist/server/index.js"

# Make sure data is handled correctly
[deployment.storage]
profile = "/data"
uploads = "/data/uploads"

# Configure storage paths for database
[env]
PATH = "/app/node_modules/.bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
PORT = "5001"
NODE_ENV = "production"
```

**Note**: The `.replit.deploy` file must be created manually using the Replit editor, not through automation tools.

### 2. Prepare Deployment

The new `prepare-deployment.js` script handles the complete deployment process:

```
node prepare-deployment.js
```

This script will:
- Clean the dist directory
- Create the necessary directory structure
- Build the client with Vite (or use a simplified process in resource-constrained environments)
- Bundle the server with esbuild
- Copy shared files, schemas, and assets
- Create the server entry point
- Verify all required files are present

#### Deployment Directory Structure

After successful preparation, the deployment structure will look like:

```
dist/
  ├── client/       # Client-side static files
  │   ├── index.html
  │   └── assets/
  ├── client-src/   # Backup of client source files
  ├── server/       # Server bootstrap files
  │   └── index.js  # Server entry point
  ├── server-src/   # Backup of server source files
  ├── db/           # Database schema files
  ├── shared/       # Shared types and utilities
  ├── uploads/      # Directory for uploaded files
  ├── index.js      # Main server bundle
  ├── package.json  # Production dependencies
  └── .env          # Environment variables
```

### 3. Deploy

Once preparation is complete, use the Replit deployment button to deploy. The deployment process will:

1. Build the application using `prepare-deployment.js`
2. Set up the proper deployment directory structure
3. Deploy the application to Replit's infrastructure

### 4. Post-Deployment

After deployment, verify:
1. The application is running properly
2. Database connections work
3. User authentication functions correctly
4. TikTok integration is working (if configured)

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check that all required dependencies are installed
   - Verify Node.js version compatibility
   - Look for ESBuild or Vite build errors
   - If timeouts occur during build, the script will fall back to a simplified approach

2. **Runtime Errors**
   - Check environment variables are properly set
   - Confirm database connection string is correct
   - Verify file paths in production code

3. **Static Asset Issues**
   - Make sure client build is generating correctly
   - Check if static files are being properly served
   - Verify the index.html is correctly configured

4. **ESM/CommonJS Compatibility**
   - Ensure your imports are using proper ES Module syntax
   - Check that package.json has `"type": "module"`
   - Verify that all dynamic imports use the correct format

### Logs

Replit provides logs for deployed applications. Check them to diagnose issues:

1. Go to the deployment tab
2. View logs for build and runtime errors
3. Look for specific error messages

## Environment Variables

Make sure the following environment variables are set:

```
DATABASE_URL=<your-postgres-url>
NODE_ENV=production
PORT=5001
```

For TikTok integration:
```
TIKTOK_CLIENT_ID=<your-tiktok-client-id>
TIKTOK_CLIENT_SECRET=<your-tiktok-client-secret> 
TIKTOK_CALLBACK_URL=<your-tiktok-callback-url>
```

## Updates and Redeployment

When making updates:

1. Test locally first using `npm run dev`
2. Run `node prepare-deployment.js` to verify build process
3. Redeploy using Replit's deployment button
4. Verify the update was successful

## Manually Setting Up Deployment

If you need to manually set up the deployment configuration:

1. Open the Replit editor
2. Create a new file named `.replit.deploy`
3. Copy and paste the configuration from section 1
4. Save the file
5. Run the prepare-deployment.js script
6. Use the Replit deployment button to deploy

## Successful Deployment Verification

A successful deployment will show:

1. Server startup logs indicating the application is running
2. A working client application that can be accessed through the browser
3. Proper API responses for routes like `/api/health`
4. Functional authentication if configured
5. No errors in the server or client console logs

**Note**: The `prepare-deployment.js` script includes special optimizations for Replit's environment to handle timeouts during build processes. It prioritizes reliability over complex build steps.