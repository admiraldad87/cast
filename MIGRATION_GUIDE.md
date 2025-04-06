# OurCasts Migration Guide

This document provides step-by-step instructions for migrating the OurCasts application to a new Replit environment.

## Step 1: Create a New Replit Project

1. Go to [Replit](https://replit.com) and log in to your account.
2. Click on "Create" to start a new project.
3. Choose "Node.js" as the template.
4. Name your project (e.g., "ourcasts-new").
5. Click "Create Repl".

## Step 2: Configure the New Replit Environment

### Set Up Basic Configuration Files

1. In the new Replit, create or replace the `.replit` file with:

```
modules = ["nodejs-20", "web", "postgresql-16"]
run = "npm run dev"
hidden = [".config", ".git", "generated-icon.png", "node_modules", "dist"]

[nix]
channel = "stable-24_05"

[deployment]
deploymentTarget = "cloudrun"
build = ["sh", "-c", "npm run build"]
run = ["sh", "-c", "node dist/server/index.js"]

[[ports]]
localPort = 5000
externalPort = 80

[[ports]]
localPort = 5001
externalPort = 3000

[workflows]

[[workflows.workflow]]
name = "Project"
mode = "parallel"
author = "agent"

[[workflows.workflow.tasks]]
task = "workflow.run"
args = "Start application"

[[workflows.workflow]]
name = "Start application"
author = "agent"

[workflows.workflow.metadata]
agentRequireRestartOnSave = false

[[workflows.workflow.tasks]]
task = "packager.installForAll"

[[workflows.workflow.tasks]]
task = "shell.exec"
args = "npm run dev"
waitForPort = 5000
```

2. Create or update the `replit.nix` file:

```
{pkgs}: {
  deps = [
    pkgs.jq
    pkgs.sqlite-interactive
    pkgs.postgresql
  ];
}
```

### Set Up Environment Variables

Create a `.env` file with the following variables (update with your actual values):

```
# Database connection
DATABASE_URL=postgres://postgres:postgres@0.0.0.0:5432/postgres

# Authentication
SALT=your-secure-salt-here
REPL_ID=fishing-app

# YouTube API Keys
YOUTUBE_API_KEY=your-youtube-api-key

# TikTok API Keys
TIKTOK_CLIENT_ID=your-tiktok-client-id
TIKTOK_CLIENT_SECRET=your-tiktok-client-secret
TIKTOK_API_KEY=your-tiktok-api-key
TIKTOK_CALLBACK_URL=your-tiktok-callback-url
```

## Step 3: Upload and Extract the Backup

1. In the new Replit Shell, run:
   ```bash
   mkdir -p import
   ```

2. Upload the `ourcasts-backup.tar.gz` file to the new Replit by dragging and dropping it into the Files panel.

3. Move the uploaded file to the `import` directory if it's not already there.

4. Extract the backup:
   ```bash
   tar -xzf import/ourcasts-backup.tar.gz -C .
   ```

## Step 4: Install Dependencies

1. Initialize the project:
   ```bash
   npm install
   ```

## Step 5: Set Up the Database

1. Create the PostgreSQL database:
   - In the Replit Shell, navigate to the "Database" tab to ensure PostgreSQL is running.
   - The connection string should be automatically added to your environment.

2. Apply migrations:
   ```bash
   npx drizzle-kit push
   ```

## Step 6: Start the Application

1. Start the development server:
   ```bash
   npm run dev
   ```

## Step 7: Set Up Secrets

Make sure to set up the following secrets in the new Replit environment:

1. Navigate to the "Secrets" tab in the Replit Tools.
2. Add the following secrets:
   - `TIKTOK_CLIENT_SECRET`
   - `TIKTOK_CLIENT_ID`
   - `TIKTOK_API_KEY`
   - `TIKTOK_CALLBACK_URL`
   - `YOUTUBE_API_KEY`

## Troubleshooting

### Common Issues

1. **Database Connection Issues**:
   - Ensure PostgreSQL is running in Replit
   - Check if the DATABASE_URL environment variable is correctly set

2. **Node.js Version Issues**:
   - The app requires Node.js 20.x
   - If you see module errors, check Node.js version with `node -v`

3. **Dependency Installation Errors**:
   - Try clearing npm cache: `npm cache clean --force`
   - Remove node_modules and reinstall: `rm -rf node_modules && npm install`

4. **API Integration Issues**:
   - Ensure all required API keys are properly set as environment variables
   - Check for any API endpoint changes that might require code updates

## Additional Resources

- [Replit Documentation](https://docs.replit.com)
- [Node.js Documentation](https://nodejs.org/en/docs)
- [Express.js Documentation](https://expressjs.com)
- [Drizzle ORM Documentation](https://orm.drizzle.team/docs/overview)