
import { db } from "../server/db";
import { creators, creatorFollowers } from "../db/schema";
import { sql } from "drizzle-orm";

async function setupCreatorFollowers() {
  try {
    // First ensure the followers column exists in creators table
    await db.execute(sql`
      ALTER TABLE creators 
      ADD COLUMN IF NOT EXISTS followers INTEGER DEFAULT 0
    `);

    // Create creator_followers table if it doesn't exist
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS creator_followers (
        id SERIAL PRIMARY KEY,
        creator_id INTEGER NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
        follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(creator_id, follower_id)
      )
    `);

    // Create indexes for faster lookups
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS creator_followers_creator_id_idx 
      ON creator_followers(creator_id)
    `);
    
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS creator_followers_follower_id_idx 
      ON creator_followers(follower_id)
    `);

    // Update existing creators to have 0 followers if not set
    await db.execute(sql`
      UPDATE creators 
      SET followers = 0 
      WHERE followers IS NULL
    `);

    console.log('Successfully set up creator followers system!');
  } catch (error) {
    console.error('Error setting up creator followers:', error);
  }
}

setupCreatorFollowers();
