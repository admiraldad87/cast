import { initializeDatabase, type DatabaseConnection } from './fallback';
import * as schema from "@db/schema";

// Track current database connection
let currentConnection: DatabaseConnection | null = null;

// Initialize database with fallback support
const initializeWithFallback = async () => {
  try {
    currentConnection = await initializeDatabase();
    return currentConnection.db;
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
};

// Export the database instance
export const db = await initializeWithFallback();

// Add health check function
export async function checkDatabaseConnection() {
  try {
    if (!currentConnection) {
      return false;
    }

    if (currentConnection.type === 'neon' && currentConnection.sql) {
      await currentConnection.sql`SELECT 1`;
    } else {
      // For SQLite, we can just check if the connection exists
      return !!currentConnection.db;
    }

    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

// Get current database type
export function getDatabaseType() {
  return currentConnection?.type || 'unknown';
}

// Re-export schema
export * from "@db/schema";