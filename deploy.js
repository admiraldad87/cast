/**
 * Deploy script for Replit Deployments
 * This will be called when you click the "Deploy" button
 * 
 * This script uses CommonJS format for better compatibility
 */

// Use CommonJS imports for maximum compatibility
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Define paths
const distDir = path.join(__dirname, 'dist');

console.log('🚀 Starting deployment build process...');

try {
  // Run the build script to prepare the deployment
  console.log('🔨 Building project...');
  execSync('node build.js', { stdio: 'inherit' });
  
  // Verify deployment files exist
  console.log('✅ Verifying deployment files...');
  
  const requiredFiles = [
    'index.js',
    'package.json',
    'server/index.js',
    'server/routes.js',
    'server/db.js',
    'db/schema.js',
    'shared/schema.js'
  ];
  
  let allFilesExist = true;
  
  for (const file of requiredFiles) {
    const filePath = path.join(distDir, file);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Missing required file: ${file}`);
      allFilesExist = false;
    }
  }
  
  if (!allFilesExist) {
    throw new Error('Deployment build is missing required files');
  }
  
  // Check for environment variables file
  if (!fs.existsSync(path.join(distDir, '.env'))) {
    console.warn('⚠️ No .env file found. Creating one with DEBUG=true for easier troubleshooting...');
    fs.writeFileSync(path.join(distDir, '.env'), 'DEBUG=true\nNODE_ENV=production\n');
  }
  
  // Verify the entry point (index.js) is valid
  try {
    const indexContent = fs.readFileSync(path.join(distDir, 'index.js'), 'utf8');
    if (!indexContent.includes('./server/index.js')) {
      console.warn('⚠️ Entry point may not correctly reference server code');
    }
  } catch (err) {
    console.error('❌ Could not read index.js:', err.message);
  }
  
  // Verify package.json has the right scripts and dependencies
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(distDir, 'package.json'), 'utf8'));
    if (!pkg.scripts || !pkg.scripts.start || !pkg.scripts.start.includes('node index.js')) {
      console.warn('⚠️ package.json may not have the correct start script');
    }
    
    // Check for key dependencies
    const requiredDeps = ['express', 'pg', 'drizzle-orm'];
    for (const dep of requiredDeps) {
      if (!pkg.dependencies || !pkg.dependencies[dep]) {
        console.warn(`⚠️ Missing key dependency in package.json: ${dep}`);
      }
    }
  } catch (err) {
    console.error('❌ Could not read package.json:', err.message);
  }
  
  // Add some information about deployment to the dist directory
  const deploymentInfo = `# Deployment Information
Built on: ${new Date().toISOString()}
Node Version: ${process.version}

## How to run
1. Install dependencies: npm install
2. Start server: npm start

## Environment Variables
Make sure the following environment variables are configured in your deployment:
- DATABASE_URL: PostgreSQL connection string
- PORT: Server port (defaults to 3000)
- NODE_ENV: production

## Troubleshooting
- Set DEBUG=true for detailed logs
- Check logs for database connection issues
`;

  fs.writeFileSync(path.join(distDir, 'DEPLOYMENT.md'), deploymentInfo);
  
  console.log('🚀 Deployment build complete! Your app is ready to deploy.');
  console.log('   Use the deployment button in Replit to deploy your application.');
  
} catch (error) {
  console.error('❌ Deployment preparation failed:', error.message);
  process.exit(1);
}