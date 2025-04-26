/**
 * Notification Service
 * 
 * Handles sending various types of notifications (in-app, email, SMS) based on user preferences
 */

import { db } from '../db';
import { users, userNotificationPreferences } from '@shared/schema';
import { notifications } from '../../db/schema';
import { eq, and } from 'drizzle-orm';
import { logger } from '../utils/logger';
import { sendSMS, sendCreekUpdateSMS } from './sms-service';
import { sendEmail, sendCreekUpdateEmail } from './email-service';
import { sendPushNotification } from '../utils/websocket-manager';

// Type definitions
type NotificationType = 'creek_update' | 'creek_favorite' | 'creek_favorite_added' | 'creek_updated' | 'system';

interface NotificationData {
  title: string;
  message: string;
  type: NotificationType;
  creekId?: number;
  creekName?: string;
  flowRate?: number;
  oldFlowRate?: number;
  depth?: number;
  oldDepth?: number;
  temperature?: number;
  oldTemperature?: number;
  status?: string;
  oldStatus?: string;
  iconUrl?: string;
  url?: string;
}

export class NotificationService {
  // Get user notification preferences
  static async getUserPreferences(userId: number) {
    try {
      // Check if preferences exist
      const [existingPrefs] = await db
        .select()
        .from(userNotificationPreferences)
        .where(eq(userNotificationPreferences.userId, userId));

      if (existingPrefs) {
        return existingPrefs;
      }

      // If no preferences exist, create default ones
      const [prefs] = await db
        .insert(userNotificationPreferences)
        .values({
          userId,
          emailNotificationsEnabled: true,
          smsNotificationsEnabled: false,
          inAppNotificationsEnabled: true,
        })
        .returning();

      return prefs;
    } catch (error) {
      logger.error('Failed to get user notification preferences:', error);
      // Return default preferences
      return {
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
    }
  }

  // Get user phone number
  static async getUserPhoneNumber(userId: number): Promise<string | null> {
    try {
      const [user] = await db
        .select({ phoneNumber: users.phoneNumber, phoneVerified: users.phoneVerified })
        .from(users)
        .where(eq(users.id, userId));

      // Return phone number only if it exists and is verified
      if (user && user.phoneNumber && user.phoneVerified) {
        return user.phoneNumber;
      }
      return null;
    } catch (error) {
      logger.error('Failed to get user phone number:', error);
      return null;
    }
  }

  // Send notification based on user preferences
  static async sendNotification(userId: number, notificationData: NotificationData) {
    try {
      // Get user preferences
      const preferences = await this.getUserPreferences(userId);
      
      // Store notification in database
      await this.storeNotification(userId, notificationData);
      
      // Send in-app notification
      if (preferences.inAppNotificationsEnabled) {
        await this.sendInAppNotification(userId, notificationData);
      }
      
      // Send email notification if enabled
      if (preferences.emailNotificationsEnabled) {
        const shouldSendEmail = this.shouldSendEmailForType(preferences, notificationData.type);
        if (shouldSendEmail) {
          await this.sendEmailNotification(userId, notificationData);
        }
      }
      
      // Send SMS notification if enabled
      if (preferences.smsNotificationsEnabled) {
        const shouldSendSMS = this.shouldSendSMSForType(preferences, notificationData.type);
        if (shouldSendSMS) {
          await this.sendSMSNotification(userId, notificationData);
        }
      }
      
      return true;
    } catch (error) {
      logger.error('Failed to send notification:', error);
      return false;
    }
  }

  // Helper methods to check notification preferences
  private static shouldSendEmailForType(preferences: any, type: NotificationType): boolean {
    switch (type) {
      case 'creek_update':
      case 'creek_updated':
        return !!preferences.emailCreekUpdates;
      case 'creek_favorite':
      case 'creek_favorite_added':
        return !!preferences.emailFavoriteCreekUpdates;
      case 'system':
        return !!preferences.emailSystemAnnouncements;
      default:
        return false;
    }
  }

  private static shouldSendSMSForType(preferences: any, type: NotificationType): boolean {
    switch (type) {
      case 'creek_update':
      case 'creek_updated':
        return !!preferences.smsCreekUpdates;
      case 'creek_favorite':
      case 'creek_favorite_added':
        return !!preferences.smsFavoriteCreekUpdates;
      case 'system':
        return !!preferences.smsSystemAnnouncements;
      default:
        return false;
    }
  }

  // Store notification in database
  private static async storeNotification(userId: number, data: NotificationData) {
    try {
      // Insert using field names that match the schema
      await db.insert(notifications).values({
        userId: userId,
        message: data.message,
        type: data.type as any, // Type assertion due to string enum mismatch
        isRead: false,
        metadata: {
          title: data.title,
          creekId: data.creekId,
          creekName: data.creekName,
          flowRate: data.flowRate,
          oldFlowRate: data.oldFlowRate,
          depth: data.depth,
          oldDepth: data.oldDepth,
          temperature: data.temperature,
          oldTemperature: data.oldTemperature,
          status: data.status,
          oldStatus: data.oldStatus,
          iconUrl: data.iconUrl,
          url: data.url
        }
      });
    } catch (error) {
      logger.error('Failed to store notification:', error);
    }
  }

  // Send in-app notification via WebSocket
  private static async sendInAppNotification(userId: number, data: NotificationData) {
    try {
      const notification = {
        type: 'notification',
        notificationType: data.type,
        title: data.title,
        message: data.message,
        metadata: {
          creekId: data.creekId,
          creekName: data.creekName,
          flowRate: data.flowRate,
          oldFlowRate: data.oldFlowRate,
          depth: data.depth,
          oldDepth: data.oldDepth,
          temperature: data.temperature,
          oldTemperature: data.oldTemperature,
          status: data.status,
          oldStatus: data.oldStatus,
          iconUrl: data.iconUrl,
          url: data.url
        },
        timestamp: new Date().toISOString()
      };
      
      const sent = sendPushNotification(userId, notification);
      if (sent) {
        logger.info(`In-app notification sent to user ${userId}`);
      } else {
        logger.warn(`Failed to send in-app notification to user ${userId} - no active connections`);
      }
    } catch (error) {
      logger.error('Failed to send in-app notification:', error);
    }
  }

  // Send email notification
  private static async sendEmailNotification(userId: number, data: NotificationData) {
    try {
      // Get user's email
      const [user] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId));

      if (user && user.email) {
        const subject = this.getEmailSubject(data);
        const emailContent = this.formatEmailContent(data);
        
        // Send email using the email service
        await sendEmail(user.email, subject, emailContent);
        logger.info(`Email notification sent to user ${userId} at ${user.email}`);
      }
    } catch (error) {
      logger.error('Failed to send email notification:', error);
    }
  }

  // Send SMS notification
  private static async sendSMSNotification(userId: number, data: NotificationData) {
    try {
      // Get user's phone number
      const phoneNumber = await this.getUserPhoneNumber(userId);
      
      if (phoneNumber) {
        if (data.type === 'creek_update' || data.type === 'creek_updated') {
          // Send creek update SMS
          if (data.creekName) {
            let updateType = 'status';
            let oldValue = null;
            let newValue = '';

            if (data.flowRate !== undefined) {
              updateType = 'flow';
              oldValue = data.oldFlowRate !== undefined ? String(data.oldFlowRate) : null;
              newValue = String(data.flowRate);
            } else if (data.depth !== undefined) {
              updateType = 'depth';
              oldValue = data.oldDepth !== undefined ? String(data.oldDepth) : null;
              newValue = String(data.depth);
            } else if (data.status) {
              updateType = 'status';
              oldValue = data.oldStatus || null;
              newValue = data.status;
            }

            await sendCreekUpdateSMS(phoneNumber, data.creekName, updateType, oldValue, newValue);
          }
        } else {
          // Send generic SMS
          const smsContent = this.formatSMSContent(data);
          await sendSMS(phoneNumber, smsContent);
        }
        
        logger.info(`SMS notification sent to user ${userId} at ${phoneNumber}`);
      } else {
        logger.warn(`Cannot send SMS to user ${userId}: No verified phone number found`);
      }
    } catch (error) {
      logger.error('Failed to send SMS notification:', error);
    }
  }

  // Helper methods for formatting content
  private static getEmailSubject(data: NotificationData): string {
    switch (data.type) {
      case 'creek_update':
      case 'creek_updated':
        return `OurCasts: ${data.creekName} Update`;
      case 'creek_favorite':
      case 'creek_favorite_added':
        return `OurCasts: Favorite Creek Update - ${data.creekName}`;
      case 'system':
        return `OurCasts: ${data.title}`;
      default:
        return `OurCasts: Notification`;
    }
  }

  private static formatEmailContent(data: NotificationData): string {
    // Simple HTML email template
    return `
      <html>
        <body>
          <h1>${data.title}</h1>
          <p>${data.message}</p>
          ${data.creekName ? `<p><strong>Creek:</strong> ${data.creekName}</p>` : ''}
          ${data.flowRate ? `<p><strong>Flow Rate:</strong> ${data.flowRate} cubic feet per second</p>` : ''}
          ${data.depth ? `<p><strong>Depth:</strong> ${data.depth} feet</p>` : ''}
          ${data.status ? `<p><strong>Status:</strong> ${data.status}</p>` : ''}
          <p>View in OurCasts: <a href="${data.url || 'https://ourcasts.com'}">${data.creekName || 'View Details'}</a></p>
        </body>
      </html>
    `;
  }

  private static formatSMSContent(data: NotificationData): string {
    // Keep SMS content concise
    let message = `OurCasts: ${data.title}`;
    
    if (data.creekName) {
      message += ` - ${data.creekName}`;
    }
    
    // Add a brief version of the message
    const briefMessage = data.message.length > 50 
      ? data.message.substring(0, 47) + '...' 
      : data.message;
      
    message += `. ${briefMessage}`;
    
    return message;
  }
}

// Remove this placeholder since we're now properly importing from email-service.ts