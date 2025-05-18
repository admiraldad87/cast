import express from 'express';
import { db } from '../../db';
import { eq } from 'drizzle-orm';
import { users } from '@shared/schema';
import logger from '../../utils/logger';

const router = express.Router();

// Handle Firebase authentication callback
router.post('/callback', async (req, res) => {
  try {
    const { uid, email, displayName, photoURL, provider } = req.body;
    
    if (!uid || !email) {
      return res.status(400).json({ error: 'Missing required firebase authentication data' });
    }
    
    // Look for existing user with this Firebase UID
    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.firebaseUid, uid));
    
    if (user) {
      // User exists, update their information
      user = (await db
        .update(users)
        .set({
          username: displayName || user.username,
          photoUrl: photoURL || user.photoUrl,
          updatedAt: new Date()
        })
        .where(eq(users.id, user.id))
        .returning())[0];
    } else {
      // Look for existing user with this email
      [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email));
      
      if (user) {
        // Link existing account with Firebase
        user = (await db
          .update(users)
          .set({
            firebaseUid: uid,
            firebaseProvider: provider,
            username: displayName || user.username,
            photoUrl: photoURL || user.photoUrl,
            updatedAt: new Date()
          })
          .where(eq(users.id, user.id))
          .returning())[0];
      } else {
        // Create new user
        user = (await db
          .insert(users)
          .values({
            email,
            username: email.split('@')[0],
            // Generate a random password since we're using Firebase auth
            password: Math.random().toString(36).slice(-12) + Math.random().toString(36).slice(-12),
            firebaseUid: uid,
            firebaseProvider: provider,
            photoUrl: photoURL || null,
            emailVerified: true, // Firebase already verifies emails
            role: 'user',
            createdAt: new Date(),
            updatedAt: new Date()
          })
          .returning())[0];
      }
    }
    
    // Set the user in the session
    req.login(user, (err) => {
      if (err) {
        logger.error('Session login error:', err);
        return res.status(500).json({ error: 'Failed to create session' });
      }
      
      return res.status(200).json({ success: true, user });
    });
  } catch (error) {
    logger.error('Firebase auth callback error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

export default router;