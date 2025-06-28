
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

async function buildServer() {
  console.log('🏗️ Building server for production...');
  
  const distDir = path.join(__dirname, 'dist');
  
  // Ensure dist directory exists
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  // Build server with esbuild with better settings
  try {
    console.log('📦 Building server with esbuild...');
    execSync(`esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outfile=dist/server-bundle.js --target=node18 --define:process.env.NODE_ENV='"production"' --external:@neondatabase/serverless --external:drizzle-orm --external:ws`, { stdio: 'inherit' });
    console.log('✅ Server built successfully');
  } catch (error) {
    console.error('❌ esbuild failed, copying source files...');
    copyRecursive('server', path.join(distDir, 'server'));
  }

  // Copy essential directories
  const essentialDirs = ['shared', 'uploads'];
  essentialDirs.forEach(dir => {
    if (fs.existsSync(dir)) {
      copyRecursive(dir, path.join(distDir, dir));
      console.log(`📁 Copied ${dir} directory`);
    }
  });

  // Copy package.json with production settings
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

  // Create production entry point
  const entryPoint = `// Production entry point
import 'dotenv/config';

process.env.NODE_ENV = 'production';
process.env.PORT = process.env.PORT || '5001';

console.log('🚀 Starting OurCasts production server...');

async function startServer() {
  try {
    // Import server bundle
    await import('./server-bundle.js');
  } catch (error) {
    console.error('Failed to start production server:', error);
    process.exit(1);
  }
}

startServer();
`;

  fs.writeFileSync(path.join(distDir, 'index.js'), entryPoint);
  
  console.log('✅ Server build completed');
}

buildServer().catch(error => {
  console.error('Build failed:', error);
  process.exit(1);
});
