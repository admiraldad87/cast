/**
 * Simple diagnostic tool for OurCasts deployment
 * 
 * This script performs basic checks to diagnose common deployment issues
 * such as port conflicts, missing files, and misconfigured environment variables.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { execSync } = require('child_process');

console.log('🔎 Running simple diagnostics...');

// Function to check if a port is available
function checkPortAvailability(port) {
  return new Promise((resolve) => {
    const server = http.createServer();
    
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve({
          available: false,
          port
        });
      } else {
        resolve({
          available: false,
          error: err.message,
          port
        });
      }
    });
    
    server.once('listening', () => {
      server.close();
      resolve({
        available: true,
        port
      });
    });
    
    server.listen(port, '0.0.0.0');
  });
}

// Function to check if file exists
function checkFileExists(filepath, description) {
  const exists = fs.existsSync(filepath);
  console.log(`${exists ? '✅' : '❌'} ${description}: ${filepath} (${exists ? 'Found' : 'Missing'})`);
  return exists;
}

// Run all diagnostics
async function runDiagnostics() {
  console.log('\n📋 Environment Check:');
  console.log(`Node Version: ${process.version}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'Not set (development)'}`);
  console.log(`PORT: ${process.env.PORT || 'Not set (will use default)'}`);
  console.log(`Current Directory: ${process.cwd()}`);
  
  // Check essential environment variables
  const requiredEnvVars = [
    { name: 'DATABASE_URL', description: 'Database connection string' },
    { name: 'PORT', description: 'Server port (optional)' },
    { name: 'NODE_ENV', description: 'Environment (optional)' }
  ];
  
  console.log('\n📋 Environment Variables:');
  let allEnvVarsPresent = true;
  for (const envVar of requiredEnvVars) {
    const isPresent = !!process.env[envVar.name];
    console.log(`${isPresent ? '✅' : (envVar.description.includes('optional') ? '⚠️' : '❌')} ${envVar.name}: ${isPresent ? 'Present' : 'Missing'} - ${envVar.description}`);
    if (!isPresent && !envVar.description.includes('optional')) {
      allEnvVarsPresent = false;
    }
  }
  
  // Check TikTok environment variables
  console.log('\n📋 TikTok Integration:');
  const tikTokVars = [
    'TIKTOK_CLIENT_ID',
    'TIKTOK_CLIENT_SECRET',
    'TIKTOK_CALLBACK_URL',
    'TIKTOK_API_KEY'
  ];
  
  let tikTokEnabled = true;
  for (const varName of tikTokVars) {
    const isPresent = !!process.env[varName];
    console.log(`${isPresent ? '✅' : '⚠️'} ${varName}: ${isPresent ? 'Present' : 'Missing'}`);
    if (!isPresent) tikTokEnabled = false;
  }
  
  console.log(`TikTok Authentication: ${tikTokEnabled ? '✅ Enabled' : '⚠️ Disabled (Missing some variables)'}`);
  
  // Check port availability
  console.log('\n📋 Port Availability:');
  
  const portsToCheck = [5000, 5001, 5002, 3000, 3001, 8080];
  for (const port of portsToCheck) {
    const portStatus = await checkPortAvailability(port);
    
    if (portStatus.available) {
      console.log(`✅ Port ${port}: Available`);
    } else {
      console.log(`❌ Port ${port}: In use or not available`);
      
      // Try to get more information about what's using the port
      try {
        if (process.platform === 'linux') {
          const result = execSync(`lsof -i :${port} | grep LISTEN`).toString();
          console.log(`  Process using port ${port}: ${result.trim()}`);
        }
      } catch (err) {
        console.log(`  Couldn't determine what's using port ${port}`);
      }
    }
  }
  
  // Check file structure
  console.log('\n📋 File Structure:');
  
  const keyFiles = [
    { path: './server/index.ts', description: 'Server entry point' },
    { path: './client/index.html', description: 'Client HTML template' },
    { path: './db/schema.ts', description: 'Database schema' },
    { path: './dist/client/index.html', description: 'Built client (only needed for production)' },
    { path: './dist/index.js', description: 'Built server (only needed for production)' }
  ];
  
  let allFilesExist = true;
  for (const file of keyFiles) {
    const fileExists = checkFileExists(file.path, file.description);
    if (!fileExists && !file.description.includes('only needed for production')) {
      allFilesExist = false;
    }
  }
  
  // Summary
  console.log('\n📋 Diagnostic Summary:');
  console.log(`Environment Variables: ${allEnvVarsPresent ? '✅ All present' : '❌ Some missing'}`);
  console.log(`File Structure: ${allFilesExist ? '✅ All required files present' : '❌ Some files missing'}`);
  console.log(`TikTok Integration: ${tikTokEnabled ? '✅ Enabled' : '⚠️ Disabled'}`);
  
  // Recommendation
  console.log('\n📋 Recommendations:');
  if (!allEnvVarsPresent) {
    console.log('❗ Set all required environment variables before deployment');
  }
  
  if (!allFilesExist) {
    console.log('❗ Ensure all required files are present before deployment');
  }
  
  if (!tikTokEnabled) {
    console.log('⚠️ TikTok integration is disabled. Set the required environment variables if you want to use TikTok authentication.');
  }
  
  const port5000Status = await checkPortAvailability(5000);
  if (!port5000Status.available) {
    console.log('⚠️ Port 5000 is in use. This may cause conflicts with Replit workflow.');
    console.log('   Consider setting a different PORT in the environment variables.');
  }
  
  console.log('\n✅ Diagnostics completed!');
}

// Run diagnostics
runDiagnostics().catch(error => {
  console.error('Error running diagnostics:', error);
  process.exit(1);
});