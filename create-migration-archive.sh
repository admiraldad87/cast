#!/bin/bash

echo "Creating OurCasts Migration Archive..."

# Create an output directory for migration files
mkdir -p migration_package

# Copy essential configuration files
echo "Copying configuration files..."
cp .replit migration_package/
cp replit.nix migration_package/
cp package.json migration_package/
cp package-lock.json migration_package/
cp tsconfig.json migration_package/
cp vite.config.ts migration_package/
cp postcss.config.js migration_package/
cp tailwind.config.ts migration_package/
cp drizzle.config.ts migration_package/
cp .gitignore migration_package/ 2>/dev/null || :
cp database_migration_guide.md migration_package/
cp migration_config_guide.md migration_package/

# Copy migration files
echo "Copying migration files..."
mkdir -p migration_package/migrations
cp -r migrations/* migration_package/migrations/

# Copy schema files
echo "Copying schema files..."
mkdir -p migration_package/shared
cp -r shared/* migration_package/shared/

# Copy scripts
echo "Copying scripts..."
mkdir -p migration_package/scripts
cp -r scripts/* migration_package/scripts/

# Copy server files
echo "Copying server files..."
mkdir -p migration_package/server
cp -r server/* migration_package/server/

# Copy client files
echo "Copying client files..."
mkdir -p migration_package/client
cp -r client/* migration_package/client/

# Copy public files
echo "Copying public files..."
mkdir -p migration_package/public
cp -r public/* migration_package/public/ 2>/dev/null || :

# Copy uploaded files (if they exist)
if [ -d "uploads" ]; then
  echo "Copying uploads..."
  mkdir -p migration_package/uploads
  cp -r uploads/* migration_package/uploads/ 2>/dev/null || :
fi

# Copy documentation
if [ -d "docs" ]; then
  echo "Copying documentation..."
  mkdir -p migration_package/docs
  cp -r docs/* migration_package/docs/ 2>/dev/null || :
fi

# Create a placeholder .env file with variable names
echo "Creating .env template..."
cat > migration_package/.env.template << EOF
DATABASE_URL=
SESSION_SECRET=
JWT_SECRET=
TIKTOK_CLIENT_ID=
TIKTOK_CLIENT_SECRET=
TIKTOK_CALLBACK_URL=
YOUTUBE_API_KEY=
TIKTOK_API_KEY=
NODE_ENV=production
EOF

# Create README file
echo "Creating README..."
cat > migration_package/README.md << EOF
# OurCasts Migration Package

This archive contains all the necessary files to set up OurCasts in a new Replit environment.

## Setup Instructions

1. Extract all files to your new Replit project
2. Create a new PostgreSQL database using Replit's database tool
3. Copy .env.template to .env and fill in all the required environment variables
4. Install dependencies with \`npm install\`
5. Apply migrations with \`npm run db:migrate\`
6. Verify database setup with \`node scripts/verify-database.js\`
7. Start the application with \`npm run dev\`

For detailed instructions, see database_migration_guide.md and migration_config_guide.md

## Important Notes

- You'll need to update your TikTok callback URL in both the TikTok Developer Portal and the .env file
- Make sure all your environment variables are correctly set before starting the application
EOF

# Create archive
echo "Creating final archive..."
tar -czf ourcasts_migration_package.tar.gz -C migration_package .

echo "Done! Archive created at: ourcasts_migration_package.tar.gz"
echo "You can download this file and extract it in your new Replit project."

# Cleanup
rm -rf migration_package