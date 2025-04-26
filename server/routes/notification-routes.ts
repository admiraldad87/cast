import express from 'express';
import { db } from '../db';
import { userNotificationPreferences, users } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { logger } from '../utils/logger';
import { z } from 'zod';
// Import the correct JWT authentication middleware
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { smsService } from '../services/sms-service';
import { emailService } from '../services/email-service';
import { notificationService } from '../services/notification-service';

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
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3
    `, [userId, limit, offset]);
    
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
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `, [notificationId, userId]);
    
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
    
    // Mark all notifications as read using raw query
    await db.execute(`
      UPDATE notifications
      SET is_read = true
      WHERE user_id = $1
    `, [userId]);
    
    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    logger.error('Error marking all notifications as read:', error);
    return res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
});

// Schema for SMS test message
const smsTestSchema = z.object({
  phoneNumber: z.string()
    .min(10, 'Phone number must be at least 10 digits')
    .refine(val => /^\+?[1-9]\d{1,14}$/.test(val), {
      message: "Phone number must be in E.164 format (e.g. +12025551234)"
    }),
  message: z.string()
    .min(1, 'Message is required')
    .max(1500, 'Message must be less than 1500 characters')
    .default('This is a test SMS notification from CreekCast'),
});

// Send a test SMS notification (admin only)
router.post('/test-sms', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin || false;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Check if user is an admin
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Validate request body
    const validationResult = smsTestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Invalid test SMS data',
        details: validationResult.error.errors
      });
    }
    
    const { phoneNumber, message } = validationResult.data;
    
    // Check if SMS service is available
    if (!smsService.isAvailable()) {
      return res.status(503).json({ 
        error: 'SMS service is not configured',
        details: 'Twilio credentials or phone number are missing. Please check your environment variables.'
      });
    }
    
    // Format phone number if it doesn't start with +
    const formattedPhoneNumber = phoneNumber.startsWith('+') 
      ? phoneNumber 
      : `+${phoneNumber}`;
    
    // Send test SMS
    const sent = await smsService.sendSms(formattedPhoneNumber, message);
    
    if (sent) {
      logger.info(`Test SMS sent to ${formattedPhoneNumber} by admin user ${userId}`);
      return res.json({ 
        success: true, 
        message: `Test SMS sent to ${formattedPhoneNumber}` 
      });
    } else {
      logger.error(`Failed to send test SMS to ${formattedPhoneNumber}`);
      return res.status(500).json({ 
        error: 'Failed to send test SMS',
        details: 'SMS service reported a failure. Check server logs for details.'
      });
    }
  } catch (error) {
    logger.error('Error sending test SMS:', error);
    return res.status(500).json({ error: 'Failed to send test SMS notification' });
  }
});

// Schema for email test message
const emailTestSchema = z.object({
  email: z.string()
    .email('Invalid email address format')
    .min(5, 'Email address is required'),
  subject: z.string()
    .min(1, 'Subject is required')
    .max(100, 'Subject must be less than 100 characters')
    .default('Test Email Notification from CreekCast'),
  message: z.string()
    .min(1, 'Message is required')
    .max(5000, 'Message must be less than 5000 characters')
    .default('This is a test email notification from CreekCast. If you received this message, email notifications are working correctly.')
});

// Send a test email notification (admin only)
router.post('/test-email', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin || false;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Check if user is an admin
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Validate request body
    const validationResult = emailTestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Invalid test email data',
        details: validationResult.error.errors
      });
    }
    
    const { email, subject, message } = validationResult.data;
    
    // Check if email service is available
    if (!emailService.isAvailable()) {
      return res.status(503).json({ 
        error: 'Email service is not configured',
        details: 'SendGrid API key is missing. Please check your environment variables.'
      });
    }
    
    // Format HTML content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">CreekCast Test Email</h2>
        <p style="font-size: 16px; line-height: 1.6;">${message}</p>
        <hr style="border: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #7f8c8d; font-size: 12px;">
          This is a test email sent by an administrator from CreekCast.
          Sent on: ${new Date().toLocaleString()}
        </p>
      </div>
    `;
    
    // Send test email
    const sent = await emailService.sendEmail(email, subject, htmlContent, message);
    
    if (sent) {
      logger.info(`Test email sent to ${email} by admin user ${userId}`);
      return res.json({ 
        success: true, 
        message: `Test email sent to ${email}` 
      });
    } else {
      logger.error(`Failed to send test email to ${email}`);
      return res.status(500).json({ 
        error: 'Failed to send test email',
        details: 'Email service reported a failure. Check server logs for details.'
      });
    }
  } catch (error) {
    logger.error('Error sending test email:', error);
    return res.status(500).json({ error: 'Failed to send test email notification' });
  }
});

// Check SMS service status (admin only)
router.get('/sms-status', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin || false;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Check if user is an admin
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const isAvailable = smsService.isAvailable();
    
    if (isAvailable) {
      return res.json({
        available: true,
        message: 'SMS service is available',
        details: 'Twilio service is properly configured'
      });
    } else {
      return res.json({
        available: false,
        message: 'SMS service is not available',
        details: 'Twilio credentials or phone number are missing. Please check your environment variables.'
      });
    }
  } catch (error) {
    logger.error('Error checking SMS service status:', error);
    return res.status(500).json({ 
      available: false,
      message: 'Error checking SMS service status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Check email service status (admin only)
router.get('/email-status', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.isAdmin || false;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Check if user is an admin
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const isAvailable = emailService.isAvailable();
    
    if (isAvailable) {
      return res.json({
        available: true,
        message: 'Email service is available',
        details: 'SendGrid service is properly configured'
      });
    } else {
      return res.json({
        available: false,
        message: 'Email service is not available',
        details: 'SendGrid API key is missing. Please check your environment variables.'
      });
    }
  } catch (error) {
    logger.error('Error checking email service status:', error);
    return res.status(500).json({ 
      available: false,
      message: 'Error checking email service status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;