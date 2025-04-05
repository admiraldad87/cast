/**
 * Build helper script to prepare files for deployment
 */
import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Run build commands
console.log('Building client and server...');
exec('vite build && esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outdir=dist/server --minify', async (error, stdout, stderr) => {
  if (error) {
    console.error(`Build error: ${error.message}`);
    return;
  }
  if (stderr) {
    console.error(`Build stderr: ${stderr}`);
  }
  console.log(stdout);
  
  // Create an index.js file in dist/ that re-exports the server's index.js
  // This ensures the deploy script can find the entry point at dist/index.js
  console.log('Creating dist/index.js entry point...');
  
  const entryPointContent = `
// Entry point for deployment
// This file re-exports the server index
export * from './server/index.js';
import './server/index.js';
`;

  fs.writeFileSync(path.join(__dirname, 'dist', 'index.js'), entryPointContent);
  console.log('Build completed successfully!');
});