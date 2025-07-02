// Production deployment test script
import 'dotenv/config';

// Test ES module imports
try {
  console.log('Testing imports...');
  
  // Test Neon serverless import
  const { Pool, neonConfig } = await import('@neondatabase/serverless');
  console.log('✅ @neondatabase/serverless imported successfully');
  
  // Test Drizzle ORM import
  const { drizzle } = await import('drizzle-orm/neon-serverless');
  console.log('✅ drizzle-orm/neon-serverless imported successfully');
  
  // Test WebSocket import
  const ws = await import('ws');
  console.log('✅ ws imported successfully');
  
  console.log('🎉 All imports successful - ready for deployment!');
  
} catch (error) {
  console.error('❌ Import test failed:', error);
  process.exit(1);
}
