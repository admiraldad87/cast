/**
 * Updates package.json without directly editing it
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const packageJsonPath = path.join(__dirname, 'package.json');

// Read the current package.json
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

// Update the scripts section
packageJson.scripts = {
  ...packageJson.scripts,
  "dev": "tsx server/index.ts",
  "build": "vite build && esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outdir=dist/server --minify",
  "start": "NODE_ENV=production node dist/index.js",
  "check": "tsc",
  "db:push": "drizzle-kit push",
  "deploy:prepare": "node deploy.js"
};

// Save the updated package.json
fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));

console.log('✅ Package.json updated with deployment scripts');