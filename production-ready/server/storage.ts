import { users, type User } from "@shared/schema";
import { z } from "zod";
import { createInsertSchema } from "drizzle-zod";

export const insertUserSchema = createInsertSchema(users);
export type InsertUser = z.infer<typeof insertUserSchema>;
import { db } from "./db";
import { eq } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  updateUserPreferences(userId: number, preferences: Partial<User>): Promise<User | undefined>;
}

// Database implementation of storage
export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserPreferences(userId: number, preferences: Partial<User>): Promise<User | undefined> {
    try {
      // Check if updatedAt column exists to avoid errors
      const hasUpdatedAt = await this.checkColumnExists('users', 'updated_at');
      
      if (hasUpdatedAt) {
        // Use ORM with updatedAt field
        const [updatedUser] = await db
          .update(users)
          .set({
            ...preferences,
            updatedAt: new Date()
          })
          .where(eq(users.id, userId))
          .returning();
        return updatedUser;
      } else {
        // Fall back to raw SQL without updatedAt for compatibility
        const result = await db.execute(
          `UPDATE users 
           SET ${Object.entries(preferences)
              .map(([key, _], i) => {
                // Convert camelCase to snake_case for SQL
                const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
                return `${snakeKey} = $${i + 1}`;
              })
              .join(', ')}
           WHERE id = $${Object.keys(preferences).length + 1}
           RETURNING *`,
          [...Object.values(preferences), userId]
        );
        
        return result.rows?.[0];
      }
    } catch (error) {
      console.error("Error updating user preferences:", error);
      return undefined;
    }
  }
  
  // Helper method to check if a column exists in a table
  private async checkColumnExists(tableName: string, columnName: string): Promise<boolean> {
    try {
      // First try checking with ORM
      try {
        const result = await db.execute(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = $1 AND column_name = $2
        `, [tableName, columnName]);
        
        return !!result.rows && result.rows.length > 0;
      } catch (ormError) {
        console.error(`ORM error checking for column ${columnName}, trying raw query:`, ormError);
        
        // If ORM fails, try raw SQL as a fallback
        // Connect directly to PostgreSQL without ORM
        const { Client } = require('pg');
        if (!process.env.DATABASE_URL) {
          console.error('DATABASE_URL not set, cannot check column existence');
          return false;
        }
        
        const client = new Client({
          connectionString: process.env.DATABASE_URL,
          ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
        });
        
        try {
          await client.connect();
          const rawResult = await client.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = $1 AND column_name = $2
          `, [tableName, columnName]);
          
          await client.end();
          return !!rawResult.rows && rawResult.rows.length > 0;
        } catch (rawError) {
          console.error(`Raw query error checking for column ${columnName}:`, rawError);
          return false;
        } finally {
          try {
            await client.end();
          } catch (err) {} // Ignore error if already disconnected
        }
      }
    } catch (error) {
      console.error(`Error checking for column ${columnName} in ${tableName}:`, error);
      return false;
    }
  }
  
  // Helper to add a missing column if needed
  private async addColumnIfMissing(tableName: string, columnName: string, columnType: string, defaultValue: string): Promise<boolean> {
    try {
      const columnExists = await this.checkColumnExists(tableName, columnName);
      
      if (!columnExists) {
        console.log(`Adding missing column ${columnName} to ${tableName} table`);
        
        try {
          await db.execute(`
            ALTER TABLE ${tableName} 
            ADD COLUMN ${columnName} ${columnType} DEFAULT ${defaultValue}
          `);
          console.log(`Successfully added ${columnName} column to ${tableName}`);
          return true;
        } catch (alterError) {
          console.error(`Failed to add column ${columnName}:`, alterError);
          return false;
        }
      }
      
      return true; // Column exists or was successfully added
    } catch (error) {
      console.error(`Error in addColumnIfMissing for ${columnName}:`, error);
      return false;
    }
  }
}

export const storage = new DatabaseStorage();