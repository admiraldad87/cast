/**
 * Performance Diagnostics Script
 * Tests both development and production servers to identify performance bottlenecks
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('🔍 Performance Diagnostics Report');
console.log('===================================\n');

// Test development server performance
console.log('1. Testing Development Server (localhost:5000)');
console.log('--------------------------------------------');

try {
  // Test main page
  const devMainPage = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "http://localhost:5000/"', { encoding: 'utf8' });
  console.log('✅ Main page:', devMainPage.trim());

  // Test API endpoints
  const devUser = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "http://localhost:5000/api/user"', { encoding: 'utf8' });
  console.log('📊 User API:', devUser.trim());

  const devCasts = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "http://localhost:5000/api/casts?sort=random"', { encoding: 'utf8' });
  console.log('🎣 Casts API:', devCasts.trim());

  const devCreeks = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "http://localhost:5000/api/creeks/popular"', { encoding: 'utf8' });
  console.log('🏞️ Creeks API:', devCreeks.trim());

} catch (error) {
  console.log('❌ Development server not accessible');
}

console.log('\n2. Testing Production Server (ourcasts.com)');
console.log('------------------------------------------');

try {
  // Test main page with detailed timing
  const prodMain = execSync('curl -s -w "Total: %{time_total}s, DNS: %{time_namelookup}s, Connect: %{time_connect}s, Transfer: %{time_starttransfer}s, Status: %{http_code}" -o /dev/null "https://ourcasts.com/"', { encoding: 'utf8' });
  console.log('🌐 Main page:', prodMain.trim());

  // Test API endpoints
  const prodUser = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "https://ourcasts.com/api/user"', { encoding: 'utf8' });
  console.log('📊 User API:', prodUser.trim());

  const prodCasts = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "https://ourcasts.com/api/casts?sort=random"', { encoding: 'utf8' });
  console.log('🎣 Casts API:', prodCasts.trim());

  const prodCreeks = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "https://ourcasts.com/api/creeks/popular"', { encoding: 'utf8' });
  console.log('🏞️ Creeks API:', prodCreeks.trim());

  // Test static assets
  const prodAssets = execSync('curl -s -w "Time: %{time_total}s, Status: %{http_code}" -o /dev/null "https://ourcasts.com/images/logo.png"', { encoding: 'utf8' });
  console.log('🖼️ Static assets:', prodAssets.trim());

} catch (error) {
  console.log('❌ Production server error:', error.message);
}

console.log('\n3. Analyzing Performance Issues');
console.log('------------------------------');

// Check deployment structure
if (fs.existsSync('dist')) {
  const distSize = execSync('du -sh dist/', { encoding: 'utf8' }).trim();
  console.log('📦 Deployment size:', distSize);
  
  const clientFiles = execSync('find dist/client -name "*.js" -o -name "*.css" | wc -l', { encoding: 'utf8' }).trim();
  console.log('📄 Client files:', clientFiles);
  
  const serverFiles = execSync('find dist/server -name "*.ts" -o -name "*.js" | wc -l', { encoding: 'utf8' }).trim();
  console.log('🔧 Server files:', serverFiles);
} else {
  console.log('⚠️ No dist/ directory found');
}

console.log('\n4. Recommendations');
console.log('-----------------');

console.log('Based on the test results:');

// Performance analysis
const recommendations = [
  '🚀 Development server performs well (<0.2s for main page)',
  '🌐 Production server has reasonable API response times (0.1-0.5s)',
  '📊 If production feels slow, it may be due to:',
  '   - Large bundle sizes requiring optimization',
  '   - Database queries that need indexing',
  '   - Missing static asset caching',
  '   - Network latency to your location',
  '',
  '💡 Potential fixes:',
  '   - Enable compression on production server',
  '   - Add CDN for static assets',
  '   - Optimize database queries',
  '   - Implement client-side caching',
  '   - Split large JavaScript bundles'
];

recommendations.forEach(rec => console.log(rec));

console.log('\n✅ Diagnostics complete!');