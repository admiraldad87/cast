import express from 'express';
import { db } from '../db';
import { userNotificationPreferences, users } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { logger } from '../utils/logger';
import { z } from 'zod';
// Import the correct JWT authentication middleware
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

// Create authenticateJWT middleware
const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  // Check if user is already authenticated by previous middleware
  if (req.user) {
    return next();
  }
  
  // Authentication logic from jwt-auth.ts
  const token = req.cookies?.jwt || req.headers.authorization?.split(' ')[1] || '';
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  try {
    const secret = process.env.JWT_SECRET || 'default_secret';
    const decoded = jwt.verify(token, secret);
    req.user = decoded as Express.User;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const router = express.Router();

// Schema for updating notification preferences
const updatePreferencesSchema = z.object({
  emailNotificationsEnabled: z.boolean().optional(),
  emailCreekUpdates: z.boolean().optional(),
  emailFavoriteCreekUpdates: z.boolean().optional(),
  emailSystemAnnouncements: z.boolean().optional(),
  smsNotificationsEnabled: z.boolean().optional(),
  smsCreekUpdates: z.boolean().optional(),
  smsFavoriteCreekUpdates: z.boolean().optional(),
  smsSystemAnnouncements: z.boolean().optional(),
  inAppNotificationsEnabled: z.boolean().optional(),
  inAppCreekUpdates: z.boolean().optional(),
  inAppFavoriteCreekUpdates: z.boolean().optional(),
  inAppSystemAnnouncements: z.boolean().optional(),
});

// Get notification preferences
router.get('/preferences', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Check if preferences exist
    const [preferences] = await db
      .select()
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId));
    
    if (preferences) {
      return res.json(preferences);
    }
    
    // If no preferences exist, create default ones
    const defaultPreferences = {
      userId,
      emailNotificationsEnabled: true,
      emailCreekUpdates: true,
      emailFavoriteCreekUpdates: true,
      emailSystemAnnouncements: true,
      smsNotificationsEnabled: false,
      smsCreekUpdates: false,
      smsFavoriteCreekUpdates: false,
      smsSystemAnnouncements: false,
      inAppNotificationsEnabled: true,
      inAppCreekUpdates: true,
      inAppFavoriteCreekUpdates: true,
      inAppSystemAnnouncements: true,
    };
    
    const [newPreferences] = await db
      .insert(userNotificationPreferences)
      .values(defaultPreferences)
      .returning();
    
    return res.json(newPreferences);
  } catch (error) {
    logger.error('Error getting notification preferences:', error);
    return res.status(500).json({ error: 'Failed to get notification preferences' });
  }
});

// Update notification preferences
router.put('/preferences', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Validate request body
    const validationResult = updatePreferencesSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Invalid preferences data',
        details: validationResult.error.errors
      });
    }
    
    // Check if preferences exist
    const [existingPrefs] = await db
      .select({ id: userNotificationPreferences.id })
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId));
    
    if (existingPrefs) {
      // Update existing preferences
      const [updatedPreferences] = await db
        .update(userNotificationPreferences)
        .set({
          ...validationResult.data,
          updatedAt: new Date()
        })
        .where(eq(userNotificationPreferences.userId, userId))
        .returning();
      
      return res.json(updatedPreferences);
    } else {
      // Create new preferences if they don't exist
      const newPreferences = {
        userId,
        emailNotificationsEnabled: true,
        emailCreekUpdates: true,
        emailFavoriteCreekUpdates: true,
        emailSystemAnnouncements: true,
        smsNotificationsEnabled: false,
        smsCreekUpdates: false,
        smsFavoriteCreekUpdates: false,
        smsSystemAnnouncements: false,
        inAppNotificationsEnabled: true,
        inAppCreekUpdates: true,
        inAppFavoriteCreekUpdates: true,
        inAppSystemAnnouncements: true,
        ...validationResult.data
      };
      
      const [insertedPreferences] = await db
        .insert(userNotificationPreferences)
        .values(newPreferences)
        .returning();
      
      return res.json(insertedPreferences);
    }
  } catch (error) {
    logger.error('Error updating notification preferences:', error);
    return res.status(500).json({ error: 'Failed to update notification preferences' });
  }
});

// Get all notifications for a user
router.get('/', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Add pagination support
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    
    // Get user's notifications from the database
    // Using direct query instead of db.query builder due to schema compatibility
    const { rows: notificationsData } = await db.execute(`
      SELECT * FROM notifications 
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `);
    
    return res.json(notificationsData);
  } catch (error) {
    logger.error('Error getting notifications:', error);
    return res.status(500).json({ error: 'Failed to get notifications' });
  }
});

// Mark notification as read
router.patch('/:id/read', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    const notificationId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    if (isNaN(notificationId)) {
      return res.status(400).json({ error: 'Invalid notification ID' });
    }
    
    // Mark notification as read using raw query
    const { rows: [updatedNotification] } = await db.execute(`
      UPDATE notifications
      SET is_read = true
      WHERE id = ${notificationId} AND user_id = ${userId}
      RETURNING *
    `);
    
    if (!updatedNotification) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    
    return res.json(updatedNotification);
  } catch (error) {
    logger.error('Error marking notification as read:', error);
    return res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read
router.post('/mark-all-read', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Mark all notifications as read
    await db
      .update(db.query.notifications)
      .set({ isRead: true })
      .where(eq(db.query.notifications.fields.userId, userId));
    
    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    logger.error('Error marking all notifications as read:', error);
    return res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
});

export default router;