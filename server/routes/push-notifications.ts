import express from 'express';
import { db } from '../db-fixed';
import { sql } from 'drizzle-orm';
import webpush from 'web-push';
import { requireAuth } from '../middleware/session-auth';

const router = express.Router();

// Generate VAPID keys if not already set
const vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY || 'BLfSV7TpeD7Y6X5fzYwxIFqDLBz5BN8PzQZYgLkZXRmPx3-0Ql9XWbmz3TqLrfJZQZ0v0hqGR5-0fQ3bqmYL6RA',
  privateKey: process.env.VAPID_PRIVATE_KEY || 'qN3Jw0Wv8CwHcGqot3zKJbXhS0mF7Y6JdMGMdVfpzYc'
};

// Configure web-push
webpush.setVapidDetails(
  'mailto:notifications@ourcasts.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

// Get VAPID public key
router.get('/vapid-key', (_req, res) => {
  res.json({ publicKey: vapidKeys.publicKey });
});

// Subscribe to push notifications
router.post('/subscribe', requireAuth, async (req, res) => {
  try {
    const { subscription } = req.body;
    
    if (!req.user || req.user.id <= 0) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Store subscription in database
    await db.execute(sql`
      INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, created_at)
      VALUES (${req.user.id}, ${subscription.endpoint}, ${subscription.keys.p256dh}, ${subscription.keys.auth}, NOW())
      ON CONFLICT (user_id, endpoint) 
      DO UPDATE SET 
        p256dh = ${subscription.keys.p256dh},
        auth = ${subscription.keys.auth},
        updated_at = NOW()
    `);
    
    // Send welcome notification
    try {
      await webpush.sendNotification(subscription, JSON.stringify({
        title: 'Welcome to OurCasts Notifications!',
        body: 'You\'ll now receive alerts for weather warnings, creek conditions, and community updates.',
        icon: '/icon-192x192.png',
        badge: '/icon-72x72.png'
      }));
    } catch (error) {
      console.error('Failed to send welcome notification:', error);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Push subscription error:', error);
    res.status(500).json({ error: 'Failed to save subscription' });
  }
});

// Unsubscribe from push notifications
router.post('/unsubscribe', requireAuth, async (req, res) => {
  try {
    const { endpoint } = req.body;
    
    if (!req.user || req.user.id <= 0) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    await db.execute(sql`
      DELETE FROM push_subscriptions 
      WHERE user_id = ${req.user.id} AND endpoint = ${endpoint}
    `);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Push unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

// Test push notification
router.post('/test', requireAuth, async (req, res) => {
  try {
    if (!req.user || req.user.id <= 0) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Get user's subscriptions
    const result = await db.execute(sql`
      SELECT * FROM push_subscriptions 
      WHERE user_id = ${req.user.id}
    `);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No push subscriptions found' });
    }
    
    // Send test notification to all user's devices
    const notifications = result.rows.map(async (sub: any) => {
      const subscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth
        }
      };
      
      try {
        await webpush.sendNotification(subscription, JSON.stringify({
          title: 'Test Notification',
          body: 'This is a test notification from OurCasts!',
          icon: '/icon-192x192.png',
          badge: '/icon-72x72.png',
          data: { test: true }
        }));
        return { success: true, endpoint: sub.endpoint };
      } catch (error) {
        console.error('Failed to send notification to:', sub.endpoint, error);
        return { success: false, endpoint: sub.endpoint, error: error.message };
      }
    });
    
    const results = await Promise.all(notifications);
    res.json({ results });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

export default router;