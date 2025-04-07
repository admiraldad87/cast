// prepare-deployment.js - Script to prepare the project for deployment
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function prepareDeployment() {
  console.log('🔨 Preparing for deployment...');

  try {
    // Create deployment directories
    console.log('📁 Creating directory structure...');
    await fs.mkdir(path.join(__dirname, 'dist', 'server'), { recursive: true });
    await fs.mkdir(path.join(__dirname, 'dist', 'client'), { recursive: true });
    await fs.mkdir(path.join(__dirname, 'dist', 'server-src'), { recursive: true });

    // Copy important server files to server-src for backup/fallback
    console.log('📦 Copying server source files...');
    await copyDirectory(
      path.join(__dirname, 'server'),
      path.join(__dirname, 'dist', 'server-src')
    );

    // Copy .env file to dist
    try {
      await fs.copyFile(
        path.join(__dirname, '.env'),
        path.join(__dirname, 'dist', '.env')
      );
      console.log('✅ Copied .env file');
    } catch (err) {
      console.log('⚠️ Could not copy .env file, deployment may need manual environment setup');
    }

    // Create a package.json in dist for deployment
    console.log('📝 Creating package.json for deployment...');
    const packageJson = await fs.readFile(path.join(__dirname, 'package.json'), 'utf8');
    const packageData = JSON.parse(packageJson);
    
    // Simplify package.json for deployment
    const deployPackage = {
      name: packageData.name,
      version: packageData.version,
      type: packageData.type,
      dependencies: packageData.dependencies,
      engines: {
        node: ">=18.0.0"
      }
    };
    
    await fs.writeFile(
      path.join(__dirname, 'dist', 'package.json'),
      JSON.stringify(deployPackage, null, 2)
    );

    // Check if we have any client files to copy
    const hasClientFiles = await directoryExists(path.join(__dirname, 'client', 'build')) ||
                          await directoryExists(path.join(__dirname, 'client', 'dist'));
                          
    if (hasClientFiles) {
      console.log('📦 Copying client build files...');
      let sourceDir = await directoryExists(path.join(__dirname, 'client', 'build')) 
        ? path.join(__dirname, 'client', 'build')
        : path.join(__dirname, 'client', 'dist');
        
      await copyDirectory(sourceDir, path.join(__dirname, 'dist', 'client'));
    } else {
      console.log('⚠️ No built client files found, deployment may use fallback UI');
    }

    console.log('✅ Deployment preparation complete!');
  } catch (error) {
    console.error('❌ Error preparing for deployment:', error);
  }
}

async function directoryExists(dir) {
  try {
    const stats = await fs.stat(dir);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

async function copyDirectory(source, destination) {
  // Create the destination directory if it doesn't exist
  await fs.mkdir(destination, { recursive: true });
  
  // Read the source directory
  const entries = await fs.readdir(source, { withFileTypes: true });
  
  // Process each entry
  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    
    // Skip node_modules and .git
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    
    if (entry.isDirectory()) {
      // Recursively copy subdirectories
      await copyDirectory(sourcePath, destinationPath);
    } else {
      // Copy files
      await fs.copyFile(sourcePath, destinationPath);
    }
  }
}

prepareDeployment().catch(console.error);