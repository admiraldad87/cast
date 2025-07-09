/**
 * Production Deployment Creator for OurCasts
 * 
 * This creates a production deployment by:
 * 1. Copying your complete React application source
 * 2. Using your complete server with all API routes
 * 3. Setting up proper production configurations
 * 4. Creating a deployment-ready structure
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function createProductionDeployment() {
  console.log('🚀 Creating production deployment for OurCasts...');

  try {
    // Step 1: Clean and create dist directory
    console.log('🧹 Preparing deployment directory...');
    try {
      await fs.rm(path.join(__dirname, 'dist'), { recursive: true, force: true });
    } catch (err) {
      // Directory doesn't exist, that's fine
    }
    
    await fs.mkdir(path.join(__dirname, 'dist'), { recursive: true });

    // Step 2: Copy your complete React application
    console.log('📱 Copying complete React application...');
    await copyDirectory(
      path.join(__dirname, 'client'),
      path.join(__dirname, 'dist', 'client')
    );

    // Step 3: Copy your complete server with all functionality
    console.log('🔧 Copying complete server...');
    await copyDirectory(
      path.join(__dirname, 'server'),
      path.join(__dirname, 'dist', 'server')
    );

    // Step 4: Copy shared schemas and database
    console.log('📦 Copying shared resources...');
    await copyDirectory(
      path.join(__dirname, 'shared'),
      path.join(__dirname, 'dist', 'shared')
    );
    
    await copyDirectory(
      path.join(__dirname, 'db'),
      path.join(__dirname, 'dist', 'db')
    );

    // Step 5: Copy uploads and other assets
    console.log('📁 Copying assets...');
    try {
      await copyDirectory(
        path.join(__dirname, 'uploads'),
        path.join(__dirname, 'dist', 'uploads')
      );
    } catch (err) {
      await fs.mkdir(path.join(__dirname, 'dist', 'uploads'), { recursive: true });
    }

    // Copy public files if they exist
    try {
      await copyDirectory(
        path.join(__dirname, 'public'),
        path.join(__dirname, 'dist', 'public')
      );
    } catch (err) {
      console.log('ℹ️ No public directory found');
    }

    // Step 6: Copy configuration files
    console.log('⚙️ Setting up configuration...');
    
    // Copy vite config
    await fs.copyFile(
      path.join(__dirname, 'vite.config.ts'),
      path.join(__dirname, 'dist', 'vite.config.ts')
    );
    
    // Copy tailwind config
    await fs.copyFile(
      path.join(__dirname, 'tailwind.config.ts'),
      path.join(__dirname, 'dist', 'tailwind.config.ts')
    );
    
    // Copy postcss config
    await fs.copyFile(
      path.join(__dirname, 'postcss.config.js'),
      path.join(__dirname, 'dist', 'postcss.config.js')
    );
    
    // Copy drizzle config
    await fs.copyFile(
      path.join(__dirname, 'drizzle.config.ts'),
      path.join(__dirname, 'dist', 'drizzle.config.ts')
    );

    // Copy environment file
    try {
      await fs.copyFile(
        path.join(__dirname, '.env'),
        path.join(__dirname, 'dist', '.env')
      );
    } catch (err) {
      console.log('⚠️ No .env file to copy');
    }

    // Step 7: Build server for production
    console.log('🔧 Building server for production...');
    const { execSync } = await import('child_process');
    
    // Build the server using esbuild to create dist/index.js
    try {
      execSync('npx esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist', 
        { cwd: __dirname, stdio: 'inherit' });
      console.log('✅ Server built successfully to dist/index.js');
    } catch (error) {
      console.error('❌ Server build failed:', error);
      throw error;
    }
    
    // Step 8: Create production package.json
    console.log('📝 Creating production package.json...');
    const packageJson = await fs.readFile(path.join(__dirname, 'package.json'), 'utf8');
    const packageData = JSON.parse(packageJson);
    
    const productionPackage = {
      ...packageData,
      scripts: {
        "dev": "tsx server/index.ts",
        "build": "vite build",
        "start": "NODE_ENV=production PORT=5001 node index.js",
        "production": "NODE_ENV=production PORT=5001 node index.js",
        "db:push": "drizzle-kit push"
      }
    };
    
    await fs.writeFile(
      path.join(__dirname, 'dist', 'package.json'), 
      JSON.stringify(productionPackage, null, 2)
    );

    // Step 9: Create production startup script
    console.log('🔧 Creating production startup script...');
    const startupScript = `#!/bin/bash
# OurCasts Production Startup Script

echo "🚀 Starting OurCasts in production mode..."

# Set environment variables
export NODE_ENV=production
export PORT=\${PORT:-5001}

echo "🔧 Environment: \$NODE_ENV"
echo "🌐 Port: \$PORT"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

# Start the application
echo "▶️ Starting OurCasts server..."
npm start
`;

    await fs.writeFile(path.join(__dirname, 'dist', 'start.sh'), startupScript);
    
    // Make startup script executable
    try {
      await fs.chmod(path.join(__dirname, 'dist', 'start.sh'), 0o755);
    } catch (err) {
      console.log('ℹ️ Could not make startup script executable');
    }

    // Step 10: Create deployment instructions
    console.log('📋 Creating deployment instructions...');
    const instructions = `# OurCasts Production Deployment

## What's Included
This deployment contains your complete OurCasts application:

✅ **Complete React Application** - All your React components, pages, and styles
✅ **Complete Server** - All API routes, authentication, database integration
✅ **Database Schema** - Complete Drizzle ORM setup and schemas
✅ **Assets & Uploads** - All media files and static assets
✅ **Configuration** - Production-ready configs for Vite, Tailwind, etc.

## Quick Start

### 1. Upload to Production Server
Upload this entire \`dist/\` directory to your production server.

### 2. Install Dependencies
\`\`\`bash
cd dist
npm install
\`\`\`

### 3. Set Environment Variables
Create or update \`.env\` file with:
\`\`\`
DATABASE_URL=your_postgresql_connection_string
NODE_ENV=production
PORT=5001
# Add other environment variables as needed
\`\`\`

### 4. Start the Application

**Option A: Direct start**
\`\`\`bash
npm start
\`\`\`

**Option B: Using startup script**
\`\`\`bash
./start.sh
\`\`\`

**Option C: With PM2 (recommended)**
\`\`\`bash
npm install -g pm2
pm2 start "npm start" --name "ourcasts"
\`\`\`

## Features Included

### Frontend (React)
- Complete React application with all pages and components
- Tailwind CSS styling with your custom theme
- All hooks, utilities, and logic
- Image assets and uploads
- Client-side routing with Wouter

### Backend (Express + TypeScript)
- Complete Express server with all API routes
- Authentication system (local, Google, Facebook, TikTok)
- Database integration with Drizzle ORM
- File upload handling
- WebSocket support
- Cron jobs and background tasks
- Email services
- Payment integration (Stripe, PayPal)

### Database
- Complete PostgreSQL schema
- Drizzle ORM with all models and relationships
- Migration support
- Proper indexing and constraints

## Production Features
- Proper error handling and logging
- Security middleware and CORS
- Session management
- Rate limiting
- File serving optimization
- Health check endpoints

## Monitoring
The application includes health check endpoints:
- \`GET /api/health\` - Basic health check
- \`GET /api/test\` - API functionality test

## Logs
Application logs will show:
- Server startup information
- Database connection status
- API request/response logging
- Error tracking

Your complete OurCasts application is ready for production deployment!
`;

    await fs.writeFile(path.join(__dirname, 'dist', 'README.md'), instructions);

    // Step 11: Verify deployment
    console.log('🔍 Verifying deployment...');
    const distContents = await fs.readdir(path.join(__dirname, 'dist'));
    console.log('📁 Deployment contains:', distContents);

    // Check for critical directories
    const criticalDirs = ['client', 'server', 'shared', 'db'];
    for (const dir of criticalDirs) {
      try {
        const stats = await fs.stat(path.join(__dirname, 'dist', dir));
        if (stats.isDirectory()) {
          console.log(`✅ ${dir}/ directory included`);
        }
      } catch (err) {
        console.log(`❌ Missing ${dir}/ directory`);
      }
    }

    // Check for critical files
    const criticalFiles = ['package.json', 'start.sh', 'README.md', 'index.js'];
    for (const file of criticalFiles) {
      try {
        await fs.access(path.join(__dirname, 'dist', file));
        console.log(`✅ ${file} included`);
      } catch (err) {
        console.log(`❌ Missing ${file}`);
      }
    }

    console.log('\n🎉 Production deployment created successfully!');
    console.log('\n📁 Your complete OurCasts application is in the dist/ directory');
    console.log('📋 Read dist/README.md for deployment instructions');
    console.log('\n🚀 Quick test:');
    console.log('   cd dist && npm install && npm start');

  } catch (error) {
    console.error('❌ Error creating production deployment:', error);
    throw error;
  }
}

// Helper function to copy directories recursively with memory optimization
async function copyDirectory(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  
  const entries = await fs.readdir(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    // Skip node_modules and other build artifacts
    if (entry.name === 'node_modules' || 
        entry.name === '.git' || 
        entry.name === 'dist' ||
        entry.name.startsWith('.')) {
      continue;
    }
    
    // Skip the original large creeks.json if split files exist
    if (entry.name === 'creeks.json' && src.includes('MIGRATIONDB/json')) {
      try {
        // Check if split files exist
        const manifestPath = path.join(src, 'creeks-split-manifest.json');
        await fs.access(manifestPath);
        console.log('   ⚡ Skipping large creeks.json (using split files instead)');
        continue;
      } catch {
        // Manifest doesn't exist, copy original file
      }
    }
    
    if (entry.isDirectory()) {
      await copyDirectory(srcPath, destPath);
    } else {
      // Memory optimization for large files
      const stats = await fs.stat(srcPath);
      const fileSizeMB = stats.size / 1024 / 1024;
      
      if (fileSizeMB > 5) {
        console.log(`   📁 Copying large file: ${entry.name} (${Math.round(fileSizeMB * 10) / 10}MB)`);
        // Use streaming for large files to reduce memory usage
        const readStream = await import('fs').then(fs => fs.createReadStream(srcPath));
        const writeStream = await import('fs').then(fs => fs.createWriteStream(destPath));
        
        await new Promise((resolve, reject) => {
          readStream.pipe(writeStream);
          writeStream.on('finish', resolve);
          writeStream.on('error', reject);
        });
      } else {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }
}

// Run the deployment creation
createProductionDeployment().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});