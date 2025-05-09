import { db } from '../db';
import { users, userNotificationPreferences } from '@shared/schema';
import { eq } from 'drizzle-orm';
import sgMail from '@sendgrid/mail';
import twilio from 'twilio';
import WebSocket from 'ws';

// Initialize SendGrid for email notifications
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Initialize Twilio for SMS notifications
let twilioClient: any = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

// WebSocket connections for push notifications
// This assumes there's a wss server set up in server/routes.ts
const wsConnections: Map<number, WebSocket[]> = new Map();

// Register a WebSocket connection for a user
export function registerWebSocketConnection(userId: number, ws: WebSocket): void {
  if (!wsConnections.has(userId)) {
    wsConnections.set(userId, []);
  }
  wsConnections.get(userId)?.push(ws);
  
  // Remove connection when it closes
  ws.on('close', () => {
    const connections = wsConnections.get(userId);
    if (connections) {
      const index = connections.indexOf(ws);
      if (index !== -1) {
        connections.splice(index, 1);
      }
      if (connections.length === 0) {
        wsConnections.delete(userId);
      }
    }
  });
}

interface NotificationOptions {
  userId: number;
  type: string;
  message: string;
  subject?: string;
  channel?: 'email' | 'sms' | 'push' | 'all';
  data?: any;
}

/**
 * Send a notification to a user through the specified channel(s)
 */
export async function sendNotification(options: NotificationOptions): Promise<boolean> {
  try {
    const { userId, type, message, subject, channel = 'all', data = {} } = options;
    
    // Get user details
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));
    
    if (!user) {
      console.error(`User not found for notification: ${userId}`);
      return false;
    }
    
    // Get user notification preferences
    const [preferences] = await db
      .select()
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId));
    
    // Create default preferences if none exist
    const prefs = preferences || {
      emailNotificationsEnabled: true,
      smsNotificationsEnabled: false,
      inAppNotificationsEnabled: true,
      // All specific notification types default to true
      emailCreekUpdates: true,
      emailFavoriteCreekUpdates: true,
      emailSystemAnnouncements: true,
      smsCreekUpdates: false,
      smsFavoriteCreekUpdates: false,
      smsSystemAnnouncements: false,
      inAppCreekUpdates: true,
      inAppFavoriteCreekUpdates: true,
      inAppSystemAnnouncements: true,
    };
    
    let success = false;
    
    // Send email notification
    if ((channel === 'all' || channel === 'email') && 
        prefs.emailNotificationsEnabled && 
        user.email) {
      // Check type-specific preference
      const emailEnabled = getTypeSpecificPreference('email', type, prefs);
      
      if (emailEnabled) {
        const emailSuccess = await sendEmail(user.email, subject || 'Notification', message, data);
        success = success || emailSuccess;
      }
    }
    
    // Send SMS notification
    if ((channel === 'all' || channel === 'sms') && 
        prefs.smsNotificationsEnabled && 
        user.phoneNumber && 
        twilioClient) {
      // Check type-specific preference
      const smsEnabled = getTypeSpecificPreference('sms', type, prefs);
      
      if (smsEnabled) {
        const smsSuccess = await sendSMS(user.phoneNumber, message);
        success = success || smsSuccess;
      }
    }
    
    // Send push notification
    if ((channel === 'all' || channel === 'push') && 
        prefs.inAppNotificationsEnabled) {
      // Check type-specific preference
      const pushEnabled = getTypeSpecificPreference('push', type, prefs);
      
      if (pushEnabled) {
        const pushSuccess = sendPushNotification(userId, type, message, data);
        success = success || pushSuccess;
      }
    }
    
    return success;
  } catch (error) {
    console.error('Error sending notification:', error);
    return false;
  }
}

/**
 * Determine if a specific notification type is enabled for a channel
 */
function getTypeSpecificPreference(channel: 'email' | 'sms' | 'push', type: string, prefs: any): boolean {
  // Map notification types to specific preference properties
  const prefixMap = {
    email: 'email',
    sms: 'sms',
    push: 'inApp'
  };
  
  const prefix = prefixMap[channel];
  
  // Map notification types to preference suffixes
  switch (type) {
    case 'creek_update':
      return prefs[`${prefix}CreekUpdates`] !== false;
    case 'creek_favorite':
    case 'creek_favorite_added':
      return prefs[`${prefix}FavoriteCreekUpdates`] !== false;
    case 'price_alert':
      return true; // Price alerts are always enabled if the channel is enabled
    case 'system_announcement':
      return prefs[`${prefix}SystemAnnouncements`] !== false;
    default:
      return true; // Default to enabled for unknown types
  }
}

/**
 * Send an email via SendGrid
 */
async function sendEmail(to: string, subject: string, message: string, data: any = {}): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.error('SendGrid API key not configured');
    return false;
  }
  
  try {
    // Format the email
    const msg = {
      to,
      from: process.env.EMAIL_FROM || 'notifications@ourcasts.com',
      subject,
      text: message,
      html: formatEmailHtml(message, data),
    };
    
    await sgMail.send(msg);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

/**
 * Format HTML email content
 */
function formatEmailHtml(message: string, data: any = {}): string {
  // Basic email template
  let html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #1a91da; color: white; padding: 20px; text-align: center;">
        <h1>OurCasts Notification</h1>
      </div>
      <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
        <p>${message}</p>
  `;
  
  // Add action button for price alerts
  if (data.url && data.lureName) {
    html += `
        <div style="margin: 20px 0; text-align: center;">
          <a href="${data.url}" style="background-color: #1a91da; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
            View Deal
          </a>
        </div>
    `;
  }
  
  // Add footer
  html += `
      </div>
      <div style="padding: 10px; text-align: center; font-size: 12px; color: #666;">
        <p>© ${new Date().getFullYear()} OurCasts. All rights reserved.</p>
        <p>You received this email because you set up price alerts for fishing lures.</p>
      </div>
    </div>
  `;
  
  return html;
}

/**
 * Send an SMS via Twilio
 */
async function sendSMS(to: string, message: string): Promise<boolean> {
  if (!twilioClient || !process.env.TWILIO_PHONE_NUMBER) {
    console.error('Twilio not properly configured');
    return false;
  }
  
  try {
    await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to
    });
    return true;
  } catch (error) {
    console.error('Error sending SMS:', error);
    return false;
  }
}

/**
 * Send a push notification via WebSocket
 */
function sendPushNotification(userId: number, type: string, message: string, data: any = {}): boolean {
  const connections = wsConnections.get(userId) || [];
  
  if (connections.length === 0) {
    // No active connections for this user
    return false;
  }
  
  const notification = {
    type,
    message,
    data,
    timestamp: new Date().toISOString()
  };
  
  // Send to all active connections for this user
  let success = false;
  for (const ws of connections) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(notification));
      success = true;
    }
  }
  
  return success;
}