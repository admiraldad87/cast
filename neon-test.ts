import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';

// Enable connection pooling
neonConfig.fetchConnectionCache = true;

// Test database connection
async function testConnection() {
  try {
    if (!process.env.DATABASE_URL) {
      console.error('Error: DATABASE_URL is not set');
      return false;
    }

    // Create SQL client with retry logic
    const sql = neon(process.env.DATABASE_URL);
    let retries = 3;

    while (retries > 0) {
      try {
        // Try a simple query
        console.log('Testing database connection...');
        const result = await sql`SELECT version()`;
        console.log('Connection successful:', result);

        // Try creating a drizzle client
        const db = drizzle(sql);
        console.log('Drizzle client created successfully');

        return true;
      } catch (error: any) {
        console.error(`Connection attempt failed (${retries} retries left):`, {
          error: error.message,
          stack: error.stack
        });

        if (error.message?.includes('endpoint is disabled')) {
          console.error('Neon endpoint is disabled. Please check your database service status.');
          return false;
        }

        retries--;
        if (retries === 0) return false;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return false;
  } catch (error) {
    console.error('Connection failed:', error);
    return false;
  }
}

console.log('Starting Neon connection test...');
testConnection().then(success => {
  if (!success) {
    console.log('Test failed - please check the error messages above');
    process.exit(1);
  } else {
    console.log('Test completed successfully');
  }
});