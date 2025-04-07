# OurCasts Deployment Guide

## Deployment Structure

The OurCasts application is configured for deployment with the following structure:

```
dist/
  ├── client/       # Compiled frontend assets
  └── server/       # Server deployment files
      └── index.js  # Main server entry point
```

## Deployment Process

1. **Prepare the Build**
   - The main build script is in `build.js` 
   - For quick deployment testing, use `node deployment-build.js`

2. **Build Commands**
   - Full build: `node build.js`
   - Deployment-only build: `node deployment-build.js`

3. **Deployment Configuration**
   - The application is configured to run on port 5000 by default
   - In the `.replit` file, the deployment is set to use `dist/server/index.js`

## Troubleshooting

If you encounter issues with the deployment:

1. **Missing Files**: 
   - Ensure `dist/server/index.js` exists by running `node deployment-build.js`
   
2. **Server Not Starting**:
   - Check the logs for missing dependencies
   - Verify environment variables are correctly set

3. **Database Connection**:
   - Confirm the DATABASE_URL environment variable is set
   - Check for database migration errors

## Manual Deployment

To manually prepare the deployment:

```bash
# Create the directory structure
mkdir -p dist/server

# Create the server entry point
echo "// Server entry point
import express from 'express';
const app = express();
const PORT = process.env.PORT || 5000;

app.get('/', (req, res) => {
  res.send('OurCasts API Server');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(\`Server running on port \${PORT}\`);
});" > dist/server/index.js
```

This will create a minimal deployment structure that will satisfy the Replit deployment process.