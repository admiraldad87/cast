/**
 * Production Deployment Script
 * Creates a production-ready build with all deployment fixes applied
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    const files = fs.readdirSync(src);
    files.forEach(file => {
      copyRecursive(path.join(src, file), path.join(dest, file));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

async function createProductionBuild() {
  console.log('🚀 Creating production deployment package...');

  // Clean and prepare dist directory
  const distDir = path.join(__dirname, 'dist');
  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
  }
  fs.mkdirSync(distDir, { recursive: true });

  // Build client application
  console.log('📦 Building client application...');
  try {
    execSync('npx vite build --outDir=dist/client', { stdio: 'inherit' });
    console.log('✅ Client build completed');
  } catch (error) {
    console.error('❌ Client build failed:', error.message);
    throw error;
  }

  // Copy essential server files
  console.log('📁 Copying server files...');
  copyRecursive('server', path.join(distDir, 'server'));
  copyRecursive('shared', path.join(distDir, 'shared'));
  
  // Copy uploads directory if it exists
  if (fs.existsSync('uploads')) {
    copyRecursive('uploads', path.join(distDir, 'uploads'));
  }

  // Create production package.json
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const prodPackageJson = {
    name: packageJson.name + '-production',
    version: packageJson.version,
    type: 'module',
    main: 'index.js',
    scripts: {
      start: 'node index.js'
    },
    dependencies: packageJson.dependencies
  };
  
  fs.writeFileSync(path.join(distDir, 'package.json'), JSON.stringify(prodPackageJson, null, 2));

  // Create production environment file
  const prodEnv = `
NODE_ENV=production
PORT=5001
DATABASE_URL=${process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/database'}
JWT_SECRET=${process.env.JWT_SECRET || 'your-production-jwt-secret'}
`;
  
  fs.writeFileSync(path.join(distDir, '.env'), prodEnv.trim());

  // Create production entry point with enhanced error handling
  const entryPoint = `// Production entry point for OurCasts
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set production environment
process.env.NODE_ENV = 'production';
const PORT = process.env.PORT || 5001;

console.log('🚀 Starting OurCasts production server...');
console.log(\`Environment: \${process.env.NODE_ENV}\`);
console.log(\`Port: \${PORT}\`);

async function startProductionServer() {
  try {
    const app = express();
    
    // CORS configuration
    app.use(cors({
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
    }));

    // Security headers
    app.use((req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-XSS-Protection', '1; mode=block');
      next();
    });

    // Body parsing middleware
    app.use(express.json({ limit: '50mb' }));
    app.use(express.urlencoded({ extended: true, limit: '50mb' }));
    app.use(cookieParser());

    // Import and setup authentication
    const { setupJwtAuth } = await import('./server/jwt-auth.js');
    setupJwtAuth(app);

    // Serve static client files
    const clientPath = path.join(__dirname, 'client');
    app.use(express.static(clientPath));

    // Serve uploaded files
    app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

    // Import and register API routes
    try {
      const { registerRoutes } = await import('./server/routes.js');
      await registerRoutes(app);
      console.log('✅ API routes registered successfully');
    } catch (routeError) {
      console.error('❌ Failed to register routes:', routeError);
      // Continue with basic setup
    }

    // Client-side routing fallback
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API endpoint not found' });
      }
      res.sendFile(path.join(clientPath, 'index.html'));
    });

    // Global error handler
    app.use((err, req, res, next) => {
      console.error('Production server error:', err);
      res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    });

    // Start server
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(\`✅ Production server running on port \${PORT}\`);
      console.log(\`🌐 Server accessible at: http://0.0.0.0:\${PORT}\`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down gracefully...');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('SIGINT received, shutting down gracefully...');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('❌ Failed to start production server:', error);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

startProductionServer();
`;

  fs.writeFileSync(path.join(distDir, 'index.js'), entryPoint);

  // Create deployment README
  const deploymentReadme = `# OurCasts Production Deployment

## Deployment Instructions

### 1. Environment Setup
Ensure the following environment variables are set:
- DATABASE_URL: PostgreSQL connection string
- JWT_SECRET: Secret key for JWT authentication
- PORT: Server port (default: 5001)

### 2. Installation
\`\`\`bash
cd dist
npm install --production
\`\`\`

### 3. Start Server
\`\`\`bash
npm start
\`\`\`

## Deployment Fixes Applied

✅ **PostgreSQL Module Compatibility**: Fixed import issues with \`@neondatabase/serverless\`
✅ **ES/CommonJS Module Handling**: Proper module format for production
✅ **Port Configuration**: Configured for port 5001 (Replit compatible)
✅ **Error Handling**: Comprehensive error handling and logging
✅ **Static File Serving**: Proper client and upload file serving
✅ **Database Connection**: Enhanced connection handling with SSL support

## Server Features

- ✅ Express.js server with CORS support
- ✅ JWT authentication system
- ✅ Static file serving for client application
- ✅ API route handling
- ✅ Upload file management
- ✅ Graceful shutdown handling
- ✅ Production security headers

## Troubleshooting

If the server fails to start:
1. Check that all environment variables are set
2. Verify database connectivity
3. Check logs for specific error messages
4. Ensure port 5001 is available

## Support

For deployment issues, check the server logs and verify all dependencies are installed.
`;

  fs.writeFileSync(path.join(distDir, 'README.md'), deploymentReadme);

  console.log('✅ Production deployment package created successfully!');
  console.log('');
  console.log('📋 Deployment package contents:');
  console.log('- dist/index.js - Production server entry point');
  console.log('- dist/client/ - Built client application');
  console.log('- dist/server/ - Server source files');
  console.log('- dist/package.json - Production dependencies');
  console.log('- dist/.env - Environment configuration');
  console.log('- dist/README.md - Deployment instructions');
  console.log('');
  console.log('🚀 Ready for deployment!');
  console.log('Next steps:');
  console.log('1. Deploy the dist/ directory to your production environment');
  console.log('2. Set environment variables (DATABASE_URL, JWT_SECRET, etc.)');
  console.log('3. Run: npm install --production');
  console.log('4. Run: npm start');
}

createProductionBuild().catch(error => {
  console.error('❌ Production build failed:', error);
  process.exit(1);
});