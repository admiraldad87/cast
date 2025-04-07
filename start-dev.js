// Custom startup script for OurCasts development environment
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🚀 Starting OurCasts on port 5001...');

// Set the PORT environment variable
process.env.PORT = '5001';

// Spawn the development process
const devProcess = spawn('npm', ['run', 'dev'], {
  stdio: 'inherit',
  env: { ...process.env }
});

// Handle process events
devProcess.on('error', (err) => {
  console.error('❌ Failed to start dev process:', err);
});

devProcess.on('close', (code) => {
  if (code !== 0) {
    console.error(`❌ Dev process exited with code ${code}`);
  }
});

// Log helpful information
console.log('\n⚙️ Environment Information:');
console.log(`- NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
console.log(`- PORT: ${process.env.PORT}`);
console.log(`- Database: ${process.env.DATABASE_URL ? 'Configured' : 'Not configured'}`);
console.log(`- TikTok Auth: ${process.env.TIKTOK_CLIENT_ID ? 'Configured' : 'Not configured'}`);

console.log('\n📋 Troubleshooting:');
console.log('- If the server fails to start, check logs for errors');
console.log('- Ensure port 5001 is not in use by another application');
console.log('- Check that all required environment variables are set');

console.log('\n🔗 Access Information:');
console.log('- Once started, access the app at: http://localhost:5001');
console.log('- API endpoints will be available at: http://localhost:5001/api/*');