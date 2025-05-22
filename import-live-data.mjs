#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

const { Client } = pg;

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Directory with JSON export files
const INPUT_DIR = path.join(__dirname, 'MIGRATIONDB/json');

// Database connection
const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

async function readJsonFile(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error.message);
    return null;
  }
}

async function importCreators() {
  console.log('🚀 Importing creators from live data...');
  
  const creatorsFile = path.join(INPUT_DIR, 'creators.json');
  const creators = await readJsonFile(creatorsFile);
  
  if (!creators || !Array.isArray(creators)) {
    console.error('❌ No valid creators data found');
    return;
  }
  
  console.log(`📦 Found ${creators.length} creators to import`);
  
  // Skip clearing - just add/update creators to preserve existing data
  console.log('🔄 Adding/updating creators...');
  
  // Import creators one by one
  for (const creator of creators) {
    try {
      const query = `
        INSERT INTO creators (
          id, creator_channel_name, creator_channel_description,
          creator_channel_youtube, creator_channel_tiktok, creator_channel_instagram,
          creator_channel_facebook, creator_channel_website, creator_channel_location,
          created_at, updated_at, "userId"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET
          creator_channel_name = EXCLUDED.creator_channel_name,
          creator_channel_description = EXCLUDED.creator_channel_description,
          creator_channel_youtube = EXCLUDED.creator_channel_youtube,
          creator_channel_tiktok = EXCLUDED.creator_channel_tiktok,
          creator_channel_instagram = EXCLUDED.creator_channel_instagram,
          creator_channel_facebook = EXCLUDED.creator_channel_facebook,
          creator_channel_website = EXCLUDED.creator_channel_website,
          creator_channel_location = EXCLUDED.creator_channel_location,
          updated_at = EXCLUDED.updated_at,
          "userId" = EXCLUDED."userId"
      `;
      
      const values = [
        creator.id,
        creator.creator_channel_name,
        creator.creator_channel_description,
        creator.creator_channel_youtube,
        creator.creator_channel_tiktok,
        creator.creator_channel_instagram,
        creator.creator_channel_facebook,
        creator.creator_channel_website,
        creator.creator_channel_location,
        creator.created_at || new Date(),
        creator.updated_at || new Date(),
        creator.userId
      ];
      
      await client.query(query, values);
      console.log(`✅ Imported creator: ${creator.creator_channel_name}`);
    } catch (error) {
      console.error(`❌ Error importing creator ${creator.id}:`, error.message);
    }
  }
  
  console.log(`🎉 Successfully imported ${creators.length} creators!`);
}

async function importUsers() {
  console.log('👥 Importing users from live data...');
  
  const usersFile = path.join(INPUT_DIR, 'users.json');
  const users = await readJsonFile(usersFile);
  
  if (!users || !Array.isArray(users)) {
    console.error('❌ No valid users data found');
    return;
  }
  
  console.log(`📦 Found ${users.length} users to import`);
  
  // Skip clearing users - just add/update to preserve existing data
  console.log('🔄 Adding/updating users...');
  
  // Import users one by one
  for (const user of users) {
    try {
      const query = `
        INSERT INTO users (
          id, username, email, password, avatar_url, created_at, updated_at,
          email_verified, is_admin, role
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO UPDATE SET
          username = EXCLUDED.username,
          email = EXCLUDED.email,
          avatar_url = EXCLUDED.avatar_url,
          updated_at = EXCLUDED.updated_at,
          email_verified = EXCLUDED.email_verified,
          is_admin = EXCLUDED.is_admin,
          role = EXCLUDED.role
      `;
      
      const values = [
        user.id,
        user.username,
        user.email,
        user.password || '',
        user.avatar_url,
        user.created_at || new Date(),
        user.updated_at || new Date(),
        user.email_verified || false,
        user.is_admin || false,
        user.role || 'user'
      ];
      
      await client.query(query, values);
      console.log(`✅ Imported user: ${user.username}`);
    } catch (error) {
      console.error(`❌ Error importing user ${user.id}:`, error.message);
    }
  }
  
  console.log(`🎉 Successfully imported ${users.length} users!`);
}

async function main() {
  try {
    console.log('🔌 Connecting to database...');
    await client.connect();
    
    await importUsers();
    await importCreators();
    
    console.log('✨ Live data import completed successfully!');
  } catch (error) {
    console.error('💥 Import failed:', error.message);
  } finally {
    await client.end();
  }
}

main();