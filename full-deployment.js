#!/usr/bin/env node
/**
 * Full Deployment Script for OurCasts Platform
 * 
 * This script performs a complete deployment based on the June 7th configuration:
 * 1. Installs dependencies
 * 2. Runs the deployment preparation script
 * 3. Starts the production server
 * 
 * Usage: node full-deployment.js
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function log(message) {
  console.log(`[${new Date().toISOString()}] ${message}`);
}

function runCommand(command, options = {}) {
  log(`Executing: ${command}`);
  try {
    const result = execSync(command, {
      stdio: 'inherit',
      cwd: __dirname,
      ...options
    });
    return result;
  } catch (error) {
    log(`Error executing command: ${error.message}`);
    throw error;
  }
}

async function fullDeployment() {
  log('🚀 Starting Full Deployment Process');
  log('📅 Using June 7th configuration');

  try {
    // Step 1: Install dependencies
    log('📦 Step 1: Installing dependencies...');
    runCommand('npm install');

    // Step 2: Run deployment preparation
    log('🔨 Step 2: Running deployment preparation...');
    if (existsSync(path.join(__dirname, 'prepare-deployment.js'))) {
      runCommand('node prepare-deployment.js');
    } else {
      log('⚠️ prepare-deployment.js not found, running standard build...');
      runCommand('npm run build');
    }

    // Step 3: Check if dist directory was created
    const distPath = path.join(__dirname, 'dist');
    if (!existsSync(distPath)) {
      throw new Error('Deployment preparation failed - dist directory not found');
    }

    log('✅ Deployment preparation completed successfully');

    // Step 4: Set environment variables for production
    log('🌍 Step 4: Setting production environment...');
    process.env.NODE_ENV = 'production';
    process.env.PORT = process.env.PORT || '5001';

    // Step 5: Start production server
    log('🚀 Step 5: Starting production server on port 5001...');
    log('📍 Server will be accessible at http://localhost:5001');
    
    // Change to dist directory and start
    process.chdir(distPath);
    runCommand('npm start');

  } catch (error) {
    log(`❌ Deployment failed: ${error.message}`);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  log('🛑 Deployment interrupted by user');
  process.exit(0);
});

process.on('SIGTERM', () => {
  log('🛑 Deployment terminated');
  process.exit(0);
});

// Start deployment
fullDeployment().catch((error) => {
  log(`💥 Unhandled error: ${error.message}`);
  process.exit(1);
});