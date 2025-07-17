import { Router } from 'express';
import webpush from 'web-push';
import { db } from '../db-fixed';
// Simple JWT middleware
const authenticateJWT = (req: any, res: any, next: any) => {
  const token = req.cookies?.['auth-token'] || req.cookies?.token || req.headers?.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fishing-app-jwt-secret';
    const decoded = require('jsonwebtoken').verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
import crypto from 'crypto';

const router = Router();

// VAPID keys for push notifications (should be generated once and stored)
let vapidKeys: { publicKey: string; privateKey: string; } | null = null;

// Initialize VAPID keys
const initializeVAPID = () => {
  if (!vapidKeys) {
    // In production, these should be stored in environment variables
    vapidKeys = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY 
      ? {
          publicKey: process.env.VAPID_PUBLIC_KEY,
          privateKey: process.env.VAPID_PRIVATE_KEY
        }
      : webpush.generateVAPIDKeys();

    // Set VAPID details for web-push
    webpush.setVapidDetails(
      'mailto:support@ourcasts.com',
      vapidKeys.publicKey,
      vapidKeys.privateKey
    );
  }
  return vapidKeys;
};

// Database schema for push subscriptions
const ensurePushSubscriptionsTable = async () => {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        endpoint TEXT UNIQUE NOT NULL,
        p256dh_key TEXT NOT NULL,
        auth_key TEXT NOT NULL,
        preferences JSONB DEFAULT '{"generalNotifications": true, "weatherAlerts": true, "creekReports": false, "socialUpdates": false}'::jsonb,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Push subscriptions table ensured');
  } catch (error) {
    console.error('Error creating push subscriptions table:', error);
  }
};

// Initialize on startup
ensurePushSubscriptionsTable();

// Get VAPID public key for client subscription
router.get('/vapid-key', (req, res) => {
  const keys = initializeVAPID();
  res.json({ publicKey: keys.publicKey });
});

// Subscribe to push notifications
router.post('/subscribe', authenticateJWT, async (req, res) => {
  try {
    const { endpoint, keys } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ error: 'Invalid subscription data' });
    }

    // Save subscription to database
    await db.execute(`
      INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (endpoint) 
      DO UPDATE SET 
        user_id = $1,
        p256dh_key = $3,
        auth_key = $4,
        updated_at = CURRENT_TIMESTAMP
    `, [userId, endpoint, keys.p256dh, keys.auth]);

    res.json({ success: true, message: 'Subscription saved successfully' });
  } catch (error) {
    console.error('Push subscription error:', error);
    res.status(500).json({ error: 'Failed to save subscription' });
  }
});

// Unsubscribe from push notifications
router.post('/unsubscribe', authenticateJWT, async (req, res) => {
  try {
    const { endpoint } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    await db.execute(`
      DELETE FROM push_subscriptions 
      WHERE user_id = $1 AND endpoint = $2
    `, [userId, endpoint]);

    res.json({ success: true, message: 'Unsubscribed successfully' });
  } catch (error) {
    console.error('Push unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

// Update notification preferences
router.post('/preferences', authenticateJWT, async (req, res) => {
  try {
    const { types } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Convert array of types to preferences object
    const preferences = {
      generalNotifications: types.includes('generalNotifications'),
      weatherAlerts: types.includes('weatherAlerts'),
      creekReports: types.includes('creekReports'),
      socialUpdates: types.includes('socialUpdates')
    };

    await db.execute(`
      UPDATE push_subscriptions 
      SET preferences = $1, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2
    `, [JSON.stringify(preferences), userId]);

    res.json({ success: true, message: 'Preferences updated successfully' });
  } catch (error) {
    console.error('Push preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// Get notification preferences
router.get('/preferences', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const result = await db.execute(`
      SELECT preferences FROM push_subscriptions 
      WHERE user_id = $1 
      LIMIT 1
    `, [userId]);

    const preferences = result.rows[0]?.preferences || {
      generalNotifications: true,
      weatherAlerts: true,
      creekReports: false,
      socialUpdates: false
    };

    res.json(preferences);
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

// Send push notification to specific user
export const sendPushNotification = async (
  userId: number,
  title: string,
  body: string,
  options: {
    tag?: string;
    icon?: string;
    url?: string;
    requireInteraction?: boolean;
    data?: any;
    notificationType?: 'generalNotifications' | 'weatherAlerts' | 'creekReports' | 'socialUpdates';
  } = {}
) => {
  try {
    initializeVAPID();

    // Get user's push subscriptions
    const result = await db.execute(`
      SELECT endpoint, p256dh_key, auth_key, preferences 
      FROM push_subscriptions 
      WHERE user_id = $1
    `, [userId]);

    if (result.rows.length === 0) {
      console.log(`No push subscriptions found for user ${userId}`);
      return { sent: 0, errors: [] };
    }

    const sentPromises = result.rows.map(async (subscription) => {
      try {
        // Check if user has enabled this notification type
        const preferences = subscription.preferences || {};
        if (options.notificationType && !preferences[options.notificationType]) {
          console.log(`User ${userId} has disabled ${options.notificationType} notifications`);
          return { success: false, reason: 'disabled' };
        }

        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh_key,
            auth: subscription.auth_key
          }
        };

        const payload = JSON.stringify({
          title,
          body,
          tag: options.tag || 'ourcasts-notification',
          icon: options.icon || '/favicon.ico',
          data: {
            url: options.url || '/',
            ...options.data
          },
          requireInteraction: options.requireInteraction || false
        });

        await webpush.sendNotification(pushSubscription, payload);
        return { success: true };
      } catch (error) {
        console.error('Failed to send push notification:', error);
        
        // Remove invalid subscriptions
        if (error.statusCode === 410 || error.statusCode === 404) {
          await db.execute(`
            DELETE FROM push_subscriptions 
            WHERE endpoint = $1
          `, [subscription.endpoint]);
          console.log('Removed invalid push subscription');
        }
        
        return { success: false, error: error.message };
      }
    });

    const results = await Promise.all(sentPromises);
    const sent = results.filter(r => r.success).length;
    const errors = results.filter(r => !r.success && r.reason !== 'disabled');

    return { sent, errors };
  } catch (error) {
    console.error('Push notification service error:', error);
    return { sent: 0, errors: [error.message] };
  }
};

// Send push notification to multiple users
export const sendBulkPushNotifications = async (
  userIds: number[],
  title: string,
  body: string,
  options: Parameters<typeof sendPushNotification>[3] = {}
) => {
  const results = await Promise.all(
    userIds.map(userId => sendPushNotification(userId, title, body, options))
  );

  return {
    totalSent: results.reduce((sum, r) => sum + r.sent, 0),
    totalErrors: results.reduce((sum, r) => sum + r.errors.length, 0),
    details: results
  };
};

// Test notification endpoint
router.post('/test', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const result = await sendPushNotification(
      userId,
      'OurCasts Test Notification',
      'Push notifications are working correctly!',
      {
        tag: 'test-notification',
        url: '/',
        notificationType: 'generalNotifications'
      }
    );

    res.json({
      success: true,
      message: 'Test notification sent',
      sent: result.sent,
      errors: result.errors
    });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

// Admin endpoint to send notifications to all users
router.post('/admin/broadcast', authenticateJWT, async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { title, body, notificationType = 'generalNotifications', url } = req.body;

    if (!title || !body) {
      return res.status(400).json({ error: 'Title and body are required' });
    }

    // Get all users with push subscriptions for this notification type
    const result = await db.execute(`
      SELECT DISTINCT user_id 
      FROM push_subscriptions 
      WHERE preferences ->> $1 = 'true'
    `, [notificationType]);

    const userIds = result.rows.map(row => row.user_id);

    if (userIds.length === 0) {
      return res.json({
        success: true,
        message: 'No users subscribed to this notification type',
        sent: 0
      });
    }

    const broadcastResult = await sendBulkPushNotifications(
      userIds,
      title,
      body,
      { notificationType, url }
    );

    res.json({
      success: true,
      message: 'Broadcast notification sent',
      ...broadcastResult
    });
  } catch (error) {
    console.error('Broadcast notification error:', error);
    res.status(500).json({ error: 'Failed to send broadcast notification' });
  }
});

export default router;