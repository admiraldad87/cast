#!/usr/bin/env node

/**
 * Enhanced Deployment Script with Increased JavaScript Heap Memory
 * 
 * This script clones the functionality of npm run build but with increased
 * heap memory allocation to handle large deployments without memory errors.
 */

import { spawn, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// Configuration
const HEAP_SIZE = '8192'; // 8GB heap size
const BUILD_TIMEOUT = 600000; // 10 minutes timeout

console.log('🚀 Starting enhanced deployment with increased JavaScript heap...');
console.log(`📊 Heap size: ${HEAP_SIZE}MB`);
console.log(`⏱️  Timeout: ${BUILD_TIMEOUT / 1000} seconds`);

async function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`\n🔧 Running: ${command} ${args.join(' ')}`);
    
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: true, // Use shell to resolve command paths
      env: {
        ...process.env,
        NODE_OPTIONS: `--max-old-space-size=${HEAP_SIZE}`,
        PATH: process.env.PATH + ':/home/runner/workspace/node_modules/.bin',
        ...options.env
      },
      ...options
    });

    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`Command timed out after ${BUILD_TIMEOUT / 1000} seconds`));
    }, BUILD_TIMEOUT);

    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        console.log(`✅ Command completed successfully`);
        resolve(code);
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });

    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

async function buildClient() {
  console.log('\n📱 Building React client with increased heap...');
  
  try {
    execSync('NODE_OPTIONS="--max-old-space-size=8192" ./node_modules/.bin/vite build --outDir dist/client --emptyOutDir', {
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        NODE_OPTIONS: `--max-old-space-size=${HEAP_SIZE}`
      }
    });
    
    console.log('✅ Client build completed successfully');
  } catch (error) {
    console.error('❌ Client build failed:', error.message);
    throw error;
  }
}

async function buildServer() {
  console.log('\n🖥️  Building server with increased heap...');
  
  try {
    execSync('NODE_OPTIONS="--max-old-space-size=8192" ./node_modules/.bin/esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist --target=node20', {
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_OPTIONS: `--max-old-space-size=${HEAP_SIZE}`
      }
    });
    
    console.log('✅ Server build completed successfully');
  } catch (error) {
    console.error('❌ Server build failed:', error.message);
    throw error;
  }
}

async function copyAssets() {
  console.log('\n📁 Copying additional assets...');
  
  const assetsToCopy = [
    { src: 'shared', dest: 'dist/shared' },
    { src: 'db', dest: 'dist/db' },
    { src: 'uploads', dest: 'dist/uploads' },
    { src: 'public', dest: 'dist/public' },
    { src: 'package.json', dest: 'dist/package.json' },
    { src: 'drizzle.config.ts', dest: 'dist/drizzle.config.ts' },
    { src: 'tailwind.config.ts', dest: 'dist/tailwind.config.ts' },
    { src: 'postcss.config.js', dest: 'dist/postcss.config.js' },
    { src: 'vite.config.ts', dest: 'dist/vite.config.ts' }
  ];

  for (const asset of assetsToCopy) {
    try {
      if (fs.existsSync(asset.src)) {
        execSync(`cp -r "${asset.src}" "${asset.dest}"`, { stdio: 'inherit' });
        console.log(`✅ Copied ${asset.src} to ${asset.dest}`);
      } else {
        console.log(`⚠️  Skipped ${asset.src} (not found)`);
      }
    } catch (error) {
      console.error(`❌ Failed to copy ${asset.src}:`, error.message);
    }
  }
}

async function createProductionEnv() {
  console.log('\n⚙️  Creating production environment file...');
  
  const envContent = `NODE_ENV=production
PORT=5001
# Add your production environment variables here
# DATABASE_URL=your_production_database_url
# JWT_SECRET=your_jwt_secret
# TIKTOK_CLIENT_ID=your_tiktok_client_id
# TIKTOK_CLIENT_SECRET=your_tiktok_client_secret
# FACEBOOK_APP_ID=your_facebook_app_id
# FACEBOOK_APP_SECRET=your_facebook_app_secret
`;

  fs.writeFileSync('dist/.env', envContent);
  console.log('✅ Production .env file created');
}

async function createStartScript() {
  console.log('\n📝 Creating startup script...');
  
  const startScript = `#!/bin/bash
echo "🚀 Starting OurCasts production server..."
echo "📊 Node.js version: $(node --version)"
echo "💾 Available memory: $(free -h | awk '/^Mem:/ {print $2}')"
echo "🔧 Heap size: ${HEAP_SIZE}MB"

export NODE_OPTIONS="--max-old-space-size=${HEAP_SIZE}"
export NODE_ENV=production
export PORT=5001

echo "🔄 Installing dependencies..."
npm install --production

echo "✅ Starting server with enhanced memory allocation..."
node index.js
`;

  fs.writeFileSync('dist/start.sh', startScript);
  execSync('chmod +x dist/start.sh');
  console.log('✅ Startup script created and made executable');
}

async function createProductionPackageJson() {
  console.log('\n📦 Creating production package.json...');
  
  const originalPackage = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const productionPackage = {
    name: originalPackage.name,
    version: originalPackage.version,
    description: originalPackage.description,
    type: "module",
    scripts: {
      start: `NODE_OPTIONS="--max-old-space-size=${HEAP_SIZE}" NODE_ENV=production PORT=5001 node index.js`,
      "start:memory": `NODE_OPTIONS="--max-old-space-size=${HEAP_SIZE}" node index.js`
    },
    dependencies: originalPackage.dependencies,
    engines: originalPackage.engines || {
      node: ">=18.0.0"
    }
  };

  fs.writeFileSync('dist/package.json', JSON.stringify(productionPackage, null, 2));
  console.log('✅ Production package.json created');
}

async function createReadme() {
  console.log('\n📋 Creating deployment README...');
  
  const readmeContent = `# OurCasts Production Deployment

## Memory-Optimized Deployment Package

This deployment was created with enhanced JavaScript heap memory allocation to handle large-scale deployments.

### Configuration
- **Heap Size**: ${HEAP_SIZE}MB
- **Node.js**: >=18.0.0
- **Environment**: Production

### Quick Start

1. **Install dependencies:**
   \`\`\`bash
   npm install --production
   \`\`\`

2. **Configure environment:**
   - Copy \`.env\` and add your production variables
   - Ensure DATABASE_URL, JWT_SECRET, and OAuth credentials are set

3. **Start the application:**
   \`\`\`bash
   # Using the startup script (recommended)
   ./start.sh
   
   # Or directly with npm
   npm start
   \`\`\`

### Memory Management

The application is configured with ${HEAP_SIZE}MB heap size to prevent out-of-memory errors during:
- Large creek data processing
- File uploads and image processing
- Background job execution
- Database operations

### Environment Variables Required

\`\`\`
DATABASE_URL=postgresql://...
JWT_SECRET=your_jwt_secret
TIKTOK_CLIENT_ID=your_tiktok_client_id
TIKTOK_CLIENT_SECRET=your_tiktok_client_secret
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
SENDGRID_API_KEY=your_sendgrid_key (optional)
STRIPE_SECRET_KEY=your_stripe_key (optional)
\`\`\`

### Deployment Verification

Check that all components are included:
- ✅ client/ (React application)
- ✅ server/ (Express server)
- ✅ shared/ (Shared schemas)
- ✅ db/ (Database configuration)
- ✅ index.js (Built server)
- ✅ package.json (Production dependencies)
- ✅ start.sh (Startup script)

### Troubleshooting

If you encounter memory issues:
1. Increase heap size in start.sh
2. Monitor memory usage with \`htop\` or \`free -h\`
3. Check logs for out-of-memory errors

Built with enhanced memory allocation on $(date)
`;

  fs.writeFileSync('dist/README.md', readmeContent);
  console.log('✅ Deployment README created');
}

async function main() {
  try {
    const startTime = Date.now();
    
    // Create dist directory
    if (!fs.existsSync('dist')) {
      fs.mkdirSync('dist', { recursive: true });
    }

    // Run build steps with enhanced memory
    await buildClient();
    await buildServer();
    await copyAssets();
    await createProductionEnv();
    await createProductionPackageJson();
    await createStartScript();
    await createReadme();

    const duration = (Date.now() - startTime) / 1000;
    
    console.log('\n🎉 Enhanced deployment completed successfully!');
    console.log(`⏱️  Total time: ${duration.toFixed(1)} seconds`);
    console.log(`📊 Heap size: ${HEAP_SIZE}MB`);
    console.log('\n📁 Your deployment is ready in the dist/ directory');
    console.log('📋 Read dist/README.md for deployment instructions');
    console.log('\n🚀 Quick test:');
    console.log('   cd dist && npm install && npm start');
    
  } catch (error) {
    console.error('\n❌ Enhanced deployment failed:', error.message);
    process.exit(1);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n⚠️  Deployment interrupted by user');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n⚠️  Deployment terminated');
  process.exit(1);
});

// Run the main function
main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});