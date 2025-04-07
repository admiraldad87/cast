// verify-deployment.js - Utility to check for common deployment issues
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

console.log('🔍 OurCasts Deployment Verification Tool');
console.log('=======================================');

// Check for required deployment files
const requiredFiles = [
  { path: '.replit.deploy', name: 'Replit Deployment Config' },
  { path: 'vite.config.ts', name: 'Vite Config' },
  { path: 'prepare-deployment.js', name: 'Deployment Build Script' }
];

console.log('\n📋 Checking Required Files:');
for (const file of requiredFiles) {
  const filePath = path.join(rootDir, file.path);
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${file.name} (${file.path}) exists`);
  } else {
    console.log(`❌ ${file.name} (${file.path}) is missing`);
  }
}

// Check the dist directory structure
console.log('\n📁 Checking Dist Directory Structure:');
const distPath = path.join(rootDir, 'dist');

if (!fs.existsSync(distPath)) {
  console.log('❌ dist directory not found. Run the build script first.');
} else {
  console.log('✅ dist directory exists');
  
  // Check dist subdirectories
  const requiredDirs = [
    { path: 'client', name: 'Client Files Directory' },
    { path: 'server', name: 'Server Entry Point Directory' }
  ];
  
  for (const dir of requiredDirs) {
    const dirPath = path.join(distPath, dir.path);
    if (fs.existsSync(dirPath)) {
      console.log(`✅ ${dir.name} (dist/${dir.path}) exists`);
    } else {
      console.log(`❌ ${dir.name} (dist/${dir.path}) is missing`);
    }
  }
  
  // Check for client index.html
  const clientDir = path.join(distPath, 'client');
  if (fs.existsSync(clientDir)) {
    const indexHtml = path.join(clientDir, 'index.html');
    if (fs.existsSync(indexHtml)) {
      console.log('✅ Client index.html found');
    } else {
      console.log('❌ Client index.html is missing');
    }
  }
  
  // Check for server entry point
  const serverEntry = path.join(distPath, 'server', 'index.js');
  if (fs.existsSync(serverEntry)) {
    console.log('✅ Server entry point (dist/server/index.js) found');
  } else {
    console.log('❌ Server entry point (dist/server/index.js) is missing');
  }
  
  // Check for bundled server
  const bundledServer = path.join(distPath, 'index.js');
  if (fs.existsSync(bundledServer)) {
    console.log('✅ Bundled server (dist/index.js) found');
  } else {
    console.log('❌ Bundled server (dist/index.js) is missing');
  }
}

// Check .replit.deploy configuration
console.log('\n🔧 Checking Deployment Configuration:');
const deployConfigPath = path.join(rootDir, '.replit.deploy');
if (fs.existsSync(deployConfigPath)) {
  const deployConfig = fs.readFileSync(deployConfigPath, 'utf8');
  
  // Check for required configuration entries
  const requiredConfigs = [
    { regex: /build\s*=/, name: 'Build Command' },
    { regex: /run\s*=/, name: 'Run Command' },
    { regex: /entrypoint\s*=/, name: 'Entrypoint' }
  ];
  
  for (const config of requiredConfigs) {
    if (config.regex.test(deployConfig)) {
      console.log(`✅ ${config.name} is configured`);
    } else {
      console.log(`❌ ${config.name} is missing from .replit.deploy`);
    }
  }
}

console.log('\n🔎 Deployment Verification Complete');
console.log('=======================================');
console.log('If any issues were found, please fix them before deploying.');
console.log('For more information, check the deployment documentation.');