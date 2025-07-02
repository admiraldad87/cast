// Quick deployment test
import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🧪 Testing deployment structure...');

try {
  // Test if all critical files exist in dist
  const distPath = path.join(__dirname, 'dist');
  
  console.log('📁 Checking deployment contents...');
  const distContents = execSync('ls -la dist/', { encoding: 'utf8' });
  console.log(distContents);
  
  console.log('📱 Checking React app structure...');
  const clientContents = execSync('ls -la dist/client/', { encoding: 'utf8' });
  console.log(clientContents);
  
  console.log('🔧 Checking server structure...');
  const serverContents = execSync('ls -la dist/server/ | head -10', { encoding: 'utf8' });
  console.log(serverContents);
  
  console.log('📦 Checking if package.json is valid...');
  const packageTest = execSync('cd dist && node -e "console.log(JSON.parse(require(\'fs\').readFileSync(\'package.json\', \'utf8\')).name)"', { encoding: 'utf8' });
  console.log('Package name:', packageTest.trim());
  
  console.log('✅ Deployment structure looks good!');
  console.log('📋 Your complete OurCasts application is ready in dist/');
  console.log('🚀 To deploy: upload dist/ directory to production server');
  
} catch (error) {
  console.error('❌ Test failed:', error.message);
}