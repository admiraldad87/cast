# OurCasts Migration Configuration Guide

This document contains all the essential configuration files and environment variables needed to set up a new Replit instance for the OurCasts project.

## Essential Files to Copy

### 1. `.replit` File
This file configures how Replit should run your project.

```
entrypoint = "server/index.ts"
modules = ["nodejs-20:v8-20240529-4a0b5db"]
hidden = [".build", ".config", ".gitignore", ".cache", ".coverage", "node_modules", "*.log"]

[nix]
channel = "stable-23_11"

[env]
PORT = "3000"
PATH = "$REPL_HOME/node_modules/.bin:$REPL_HOME/node_portable/node-v20.12.1-linux-x64/bin:$PATH"
XDG_CONFIG_HOME = "$REPL_HOME/.config"
npm_config_prefix = "$REPL_HOME/.config/npm/node_global"

[packager]
language = "nodejs"
  [packager.features]
  enabledForHosting = false
  packageSearch = true
  guessImports = true

[languages]
  [languages.typescript]
  pattern = "**/{*.ts,*.tsx,*.js,*.jsx}"
    [languages.typescript.languageServer]
    start = ["typescript-language-server", "--stdio"]

  [languages.javascript]
  pattern = "**/{*.js,*.jsx,*.ts,*.tsx}"
    [languages.javascript.languageServer]
    start = ["typescript-language-server", "--stdio"]

[deployment]
deploymentTarget = "cloudrun"
build = ["npm", "run", "build"]
start = ["node", "dist/server/index.js"]
```

### 2. `replit.nix` File
This file configures the Nix environment for your Replit.

```
{ pkgs }: {
  deps = [
    pkgs.yarn
    pkgs.yarn-berry
    pkgs.nodejs-20_x
    pkgs.nodePackages.typescript
    pkgs.typescript
    pkgs.openssl
    pkgs.replitPackages.jest
  ];
}
```

### 3. `.env` File
Create a new `.env` file with these variables (replacing values with your actual secrets):

```
DATABASE_URL=postgresql://your_db_url_from_replit
SESSION_SECRET=your_session_secret
JWT_SECRET=your_jwt_secret
TIKTOK_CLIENT_ID=your_tiktok_client_id
TIKTOK_CLIENT_SECRET=your_tiktok_client_secret
TIKTOK_CALLBACK_URL=https://your-new-repl-name.username.repl.co/auth/tiktok/callback
YOUTUBE_API_KEY=your_youtube_api_key
TIKTOK_API_KEY=your_tiktok_api_key
NODE_ENV=production
```

### 4. `drizzle.config.ts` File
This file configures how Drizzle ORM connects to your database.

```typescript
import type { Config } from "drizzle-kit";
import * as dotenv from "dotenv";
dotenv.config();

export default {
  schema: "./shared/schema.ts",
  out: "./migrations",
  driver: "pg",
  dbCredentials: {
    connectionString: process.env.DATABASE_URL || "",
  },
} satisfies Config;
```

## Setting Up Workflows

### Main Workflow: "Start application"
Configure a workflow named "Start application" with the command:
```
npm run dev
```

## Transferring Project Files

1. Copy all project files to the new Replit, preserving the directory structure.
2. Make sure to include all files in these key directories:
   - `/server`
   - `/client`
   - `/scripts`
   - `/shared`
   - `/migrations`
   - `/docs`
   - `/public`
   - `/uploads` (if you have uploaded files to preserve)

## First-time Setup in New Replit

1. After creating the new Replit:
   - Set up the correct `.replit` and `replit.nix` files
   - Add all required environment variables
   - Create a PostgreSQL database using Replit's database tool

2. Install dependencies:
   ```bash
   npm install
   ```

3. Apply migrations to set up the database:
   ```bash
   npm run db:migrate
   ```

4. Run the verification script to ensure the database is correctly set up:
   ```bash
   node scripts/verify-database.js
   ```

5. Start the application:
   ```bash
   npm run dev
   ```

## Troubleshooting

If you encounter issues:

1. Make sure all environment variables are correctly set
2. Check that the database URL is valid and accessible
3. Verify that Node.js and npm are working correctly 
4. Ensure all migrations have been applied in the correct order
5. Check the console for any specific error messages

## TikTok Configuration Update

After migrating to a new Replit, you'll need to update your TikTok Developer application settings with the new callback URL:

1. Go to the TikTok Developer Portal
2. Update the OAuth Redirect URL to: `https://your-new-repl-name.username.repl.co/auth/tiktok/callback`
3. Update the `TIKTOK_CALLBACK_URL` environment variable in your `.env` file