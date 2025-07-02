/**
 * Fix Admin Password - Create proper hash format
 * 
 * The auth system uses scrypt with custom format (key.salt), not bcrypt.
 * This script creates the correct hash format for the admin password.
 */

import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import { db } from './server/db.js';
import { eq } from 'drizzle-orm';
import { users } from './shared/schema.js';

const scryptAsync = promisify(scrypt);

// Create hash in the correct format that the auth system expects
async function createCorrectHash(password) {
  const salt = randomBytes(16).toString('hex');
  const key = (await scryptAsync(password, salt, 32));
  const hashedPassword = `${key.toString('hex')}.${salt}`;
  
  console.log('Generated hash:', {
    password,
    salt,
    keyHex: key.toString('hex'),
    fullHash: hashedPassword
  });
  
  return hashedPassword;
}

async function updateAdminPassword() {
  try {
    console.log('Creating correct hash format for admin password...');
    
    const correctHash = await createCorrectHash('admin135!');
    
    console.log('Updating admin user password...');
    await db.update(users)
      .set({ password: correctHash })
      .where(eq(users.id, 4));
    
    console.log('✅ Admin password updated successfully!');
    console.log('Username: admin');
    console.log('Password: admin135!');
    
    // Test the hash format
    const [storedKey, salt] = correctHash.split('.');
    const testKey = (await scryptAsync('admin135!', salt, 32));
    const isValid = storedKey === testKey.toString('hex');
    
    console.log('Hash validation test:', isValid ? '✅ Valid' : '❌ Invalid');
    
  } catch (error) {
    console.error('❌ Error updating password:', error);
  }
}

updateAdminPassword();