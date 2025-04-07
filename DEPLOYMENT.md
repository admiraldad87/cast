# OurCasts Deployment Guide

## Deployment Structure

The OurCasts application is configured for deployment with the following structure:

```
dist/
  ├── client/       # Compiled frontend assets (from Vite build)
  ├── index.js      # Bundled server application (from esbuild)
  ├── server/       # Server entry point directory
  │   └── index.js  # Main server entry point for deployment
  └── server-src/   # Fallback server source files (if build fails)
```

## Deployment Process

1. **Prepare the Build**
   - Run the deployment build script: `node deployment-build.js`
   - This script will:
     - Clean the dist directory
     - Build the client with Vite
     - Build the server with esbuild
     - Create the necessary entry points
     - Set up fallback mechanisms

2. **Verify Deployment**
   - Use the verification script: `tsx scripts/verify-deployment.js`
   - This will check for common deployment issues and missing files

3. **Deployment Configuration**
   - The application uses `.replit.deploy` for configuration
   - Configured to run on port 5000 by default but will use any available port
   - Deployment entry point is set to `dist/server/index.js`

## Common Deployment Issues & Solutions

### "Cannot GET /" Error
If you're seeing this error after deployment:

1. **Check client build output**
   - Ensure that Vite built the client files correctly
   - Files should be in `dist/client` directory with `index.html`

2. **Verify static file serving**
   - The server should be set up to serve static files from the client directory
   - Verify the path in `dist/server/index.js` points to the correct location

3. **Fix using deployment-build.js**
   - The updated deployment-build.js script now checks multiple possible client directories
   - It will automatically find and serve the client files from any valid location

### Server Not Starting
If the server doesn't start:

1. **Check for errors in logs**
   - Look for connection refused or module not found errors
   - Verify all required environment variables are set

2. **Database issues**
   - Confirm the DATABASE_URL environment variable is set
   - Check for database migration errors in the logs

3. **Port conflicts**
   - The server will automatically try alternative ports if 5000 is in use
   - Check if any other process might be blocking ports

## Deployment Verification

Use the verification script to check your deployment setup:

```bash
tsx scripts/verify-deployment.js
```

The script will check:
- Required deployment configuration files
- Client and server build artifacts
- Proper directory structure
- Critical file existence

## Manual Deployment Steps

If you need to manually deploy:

1. **Build the client**
   ```bash
   npm run build
   ```

2. **Create server entry point**
   ```bash
   mkdir -p dist/server
   node deployment-build.js
   ```

3. **Deploy on Replit**
   - Use the "Deploy" button in the Replit interface
   - Ensure all environment variables are set in the deployment settings

## Environment Variables

The following environment variables are essential for deployment:

- `NODE_ENV`: Set to 'production' for deployment
- `PORT`: The port the server should listen on (defaults to 5000)
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session cookies (important for security)

For external authentication services like TikTok, ensure these variables are also set:
- `TIKTOK_CLIENT_ID`
- `TIKTOK_CLIENT_SECRET`
- `TIKTOK_CALLBACK_URL`