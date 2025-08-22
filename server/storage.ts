import { 
  users, 
  trips,
  tripWaypoints,
  tripCatches,
  tripStatistics,
  tripLikes,
  tripComments,
  type User,
  type Trip,
  type TripWaypoint,
  type TripCatch,
  type TripStatistics,
  type TripLike,
  type TripComment,
  type InsertTrip,
  type InsertTripWaypoint,
  type InsertTripCatch,
  type InsertTripComment
} from "@shared/schema";
import { z } from "zod";
import { createInsertSchema } from "drizzle-zod";

export const insertUserSchema = createInsertSchema(users);
export type InsertUser = z.infer<typeof insertUserSchema>;
import { db } from "./db";
import { eq, and, desc, asc, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  updateUserPreferences(userId: number, preferences: Partial<User>): Promise<User | undefined>;
  
  // Trip operations
  getTrip(id: number): Promise<Trip | undefined>;
  getTripsByUser(userId: number, limit?: number, offset?: number): Promise<Trip[]>;
  getAllTrips(limit?: number, offset?: number, isPublic?: boolean): Promise<Trip[]>;
  createTrip(insertTrip: InsertTrip): Promise<Trip>;
  updateTrip(id: number, updates: Partial<InsertTrip>): Promise<Trip | undefined>;
  deleteTrip(id: number, userId: number): Promise<boolean>;
  
  // Trip waypoint operations
  getTripWaypoints(tripId: number): Promise<TripWaypoint[]>;
  createTripWaypoint(insertWaypoint: InsertTripWaypoint): Promise<TripWaypoint>;
  updateTripWaypoint(id: number, updates: Partial<InsertTripWaypoint>): Promise<TripWaypoint | undefined>;
  deleteTripWaypoint(id: number): Promise<boolean>;
  
  // Trip catch operations
  getTripCatches(tripId: number): Promise<TripCatch[]>;
  createTripCatch(insertCatch: InsertTripCatch): Promise<TripCatch>;
  updateTripCatch(id: number, updates: Partial<InsertTripCatch>): Promise<TripCatch | undefined>;
  deleteTripCatch(id: number): Promise<boolean>;
  
  // Trip statistics operations
  getTripStatistics(tripId: number): Promise<TripStatistics | undefined>;
  updateTripStatistics(tripId: number, stats: Partial<TripStatistics>): Promise<TripStatistics | undefined>;
  
  // Trip social operations
  getTripLikes(tripId: number): Promise<TripLike[]>;
  toggleTripLike(tripId: number, userId: number): Promise<{ liked: boolean; likeCount: number }>;
  getTripComments(tripId: number): Promise<TripComment[]>;
  createTripComment(insertComment: InsertTripComment): Promise<TripComment>;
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

  // Trip operations
  async getTrip(id: number): Promise<Trip | undefined> {
    try {
      const [trip] = await db.select().from(trips).where(eq(trips.id, id));
      return trip || undefined;
    } catch (error) {
      console.error("Error getting trip:", error);
      return undefined;
    }
  }

  async getTripsByUser(userId: number, limit = 10, offset = 0): Promise<Trip[]> {
    try {
      return await db
        .select()
        .from(trips)
        .where(eq(trips.userId, userId))
        .orderBy(desc(trips.createdAt))
        .limit(limit)
        .offset(offset);
    } catch (error) {
      console.error("Error getting trips by user:", error);
      return [];
    }
  }

  async getAllTrips(limit = 20, offset = 0, isPublic = true): Promise<Trip[]> {
    try {
      const query = db
        .select()
        .from(trips)
        .orderBy(desc(trips.createdAt))
        .limit(limit)
        .offset(offset);
      
      if (isPublic !== undefined) {
        query.where(eq(trips.isPublic, isPublic));
      }
      
      return await query;
    } catch (error) {
      console.error("Error getting all trips:", error);
      return [];
    }
  }

  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    try {
      const [trip] = await db
        .insert(trips)
        .values(insertTrip)
        .returning();
      return trip;
    } catch (error) {
      console.error("Error creating trip:", error);
      throw error;
    }
  }

  async updateTrip(id: number, updates: Partial<InsertTrip>): Promise<Trip | undefined> {
    try {
      const [trip] = await db
        .update(trips)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(trips.id, id))
        .returning();
      return trip || undefined;
    } catch (error) {
      console.error("Error updating trip:", error);
      return undefined;
    }
  }

  async deleteTrip(id: number, userId: number): Promise<boolean> {
    try {
      const result = await db
        .delete(trips)
        .where(and(eq(trips.id, id), eq(trips.userId, userId)));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting trip:", error);
      return false;
    }
  }

  // Trip waypoint operations
  async getTripWaypoints(tripId: number): Promise<TripWaypoint[]> {
    try {
      return await db
        .select()
        .from(tripWaypoints)
        .where(eq(tripWaypoints.tripId, tripId))
        .orderBy(asc(tripWaypoints.order));
    } catch (error) {
      console.error("Error getting trip waypoints:", error);
      return [];
    }
  }

  async createTripWaypoint(insertWaypoint: InsertTripWaypoint): Promise<TripWaypoint> {
    try {
      const [waypoint] = await db
        .insert(tripWaypoints)
        .values(insertWaypoint)
        .returning();
      return waypoint;
    } catch (error) {
      console.error("Error creating trip waypoint:", error);
      throw error;
    }
  }

  async updateTripWaypoint(id: number, updates: Partial<InsertTripWaypoint>): Promise<TripWaypoint | undefined> {
    try {
      const [waypoint] = await db
        .update(tripWaypoints)
        .set(updates)
        .where(eq(tripWaypoints.id, id))
        .returning();
      return waypoint || undefined;
    } catch (error) {
      console.error("Error updating trip waypoint:", error);
      return undefined;
    }
  }

  async deleteTripWaypoint(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(tripWaypoints)
        .where(eq(tripWaypoints.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting trip waypoint:", error);
      return false;
    }
  }

  // Trip catch operations
  async getTripCatches(tripId: number): Promise<TripCatch[]> {
    try {
      return await db
        .select()
        .from(tripCatches)
        .where(eq(tripCatches.tripId, tripId))
        .orderBy(desc(tripCatches.caughtAt));
    } catch (error) {
      console.error("Error getting trip catches:", error);
      return [];
    }
  }

  async createTripCatch(insertCatch: InsertTripCatch): Promise<TripCatch> {
    try {
      const [catch_] = await db
        .insert(tripCatches)
        .values(insertCatch)
        .returning();
      return catch_;
    } catch (error) {
      console.error("Error creating trip catch:", error);
      throw error;
    }
  }

  async updateTripCatch(id: number, updates: Partial<InsertTripCatch>): Promise<TripCatch | undefined> {
    try {
      const [catch_] = await db
        .update(tripCatches)
        .set(updates)
        .where(eq(tripCatches.id, id))
        .returning();
      return catch_ || undefined;
    } catch (error) {
      console.error("Error updating trip catch:", error);
      return undefined;
    }
  }

  async deleteTripCatch(id: number): Promise<boolean> {
    try {
      const result = await db
        .delete(tripCatches)
        .where(eq(tripCatches.id, id));
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting trip catch:", error);
      return false;
    }
  }

  // Trip statistics operations
  async getTripStatistics(tripId: number): Promise<TripStatistics | undefined> {
    try {
      const [stats] = await db
        .select()
        .from(tripStatistics)
        .where(eq(tripStatistics.tripId, tripId));
      return stats || undefined;
    } catch (error) {
      console.error("Error getting trip statistics:", error);
      return undefined;
    }
  }

  async updateTripStatistics(tripId: number, stats: Partial<TripStatistics>): Promise<TripStatistics | undefined> {
    try {
      const [updated] = await db
        .insert(tripStatistics)
        .values({ tripId, ...stats })
        .onConflictDoUpdate({
          target: tripStatistics.tripId,
          set: { ...stats, updatedAt: new Date() }
        })
        .returning();
      return updated || undefined;
    } catch (error) {
      console.error("Error updating trip statistics:", error);
      return undefined;
    }
  }

  // Trip social operations
  async getTripLikes(tripId: number): Promise<TripLike[]> {
    try {
      return await db
        .select()
        .from(tripLikes)
        .where(eq(tripLikes.tripId, tripId))
        .orderBy(desc(tripLikes.createdAt));
    } catch (error) {
      console.error("Error getting trip likes:", error);
      return [];
    }
  }

  async toggleTripLike(tripId: number, userId: number): Promise<{ liked: boolean; likeCount: number }> {
    try {
      // Check if like exists
      const [existingLike] = await db
        .select()
        .from(tripLikes)
        .where(and(eq(tripLikes.tripId, tripId), eq(tripLikes.userId, userId)));

      if (existingLike) {
        // Remove like
        await db
          .delete(tripLikes)
          .where(and(eq(tripLikes.tripId, tripId), eq(tripLikes.userId, userId)));
        
        // Update trip like count
        await db
          .update(trips)
          .set({ likeCount: sql`${trips.likeCount} - 1` })
          .where(eq(trips.id, tripId));
        
        // Get updated count
        const [trip] = await db.select({ likeCount: trips.likeCount }).from(trips).where(eq(trips.id, tripId));
        
        return { liked: false, likeCount: trip?.likeCount || 0 };
      } else {
        // Add like
        await db
          .insert(tripLikes)
          .values({ tripId, userId });
        
        // Update trip like count
        await db
          .update(trips)
          .set({ likeCount: sql`${trips.likeCount} + 1` })
          .where(eq(trips.id, tripId));
        
        // Get updated count
        const [trip] = await db.select({ likeCount: trips.likeCount }).from(trips).where(eq(trips.id, tripId));
        
        return { liked: true, likeCount: trip?.likeCount || 1 };
      }
    } catch (error) {
      console.error("Error toggling trip like:", error);
      throw error;
    }
  }

  async getTripComments(tripId: number): Promise<TripComment[]> {
    try {
      return await db
        .select()
        .from(tripComments)
        .where(eq(tripComments.tripId, tripId))
        .orderBy(asc(tripComments.createdAt));
    } catch (error) {
      console.error("Error getting trip comments:", error);
      return [];
    }
  }

  async createTripComment(insertComment: InsertTripComment): Promise<TripComment> {
    try {
      const [comment] = await db
        .insert(tripComments)
        .values(insertComment)
        .returning();
      return comment;
    } catch (error) {
      console.error("Error creating trip comment:", error);
      throw error;
    }
  }
}

export const storage = new DatabaseStorage();