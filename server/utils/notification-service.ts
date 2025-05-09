import { db } from "../db";
import { sendPushNotification } from "./websocket-manager";
import { users } from "@shared/schema";
import { notifications } from "@db/schema";
import { eq } from "drizzle-orm";

/**
 * Service for sending notifications through various channels
 */
export class NotificationService {
  /**
   * Send a push notification to a user
   */
  async sendPushNotification(userId: number, notification: any): Promise<boolean> {
    try {
      // Use the websocket manager to send the notification
      const result = sendPushNotification(userId, notification);
      return !!result;
    } catch (error) {
      console.error(`Error sending push notification to user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Send an email notification
   */
  async sendEmail(emailData: {
    to: string;
    subject: string;
    templateId?: string;
    data?: any;
    text?: string;
    html?: string;
  }): Promise<boolean> {
    try {
      // Check for SendGrid API key
      if (!process.env.SENDGRID_API_KEY) {
        console.warn('SendGrid API key not configured. Email would have been sent with data:', emailData);
        return false;
      }

      // Import SendGrid mail service
      const { MailService } = await import('@sendgrid/mail');
      const mailService = new MailService();
      mailService.setApiKey(process.env.SENDGRID_API_KEY);

      // Prepare email data
      const msg = {
        to: emailData.to,
        from: 'notifications@ourcasts.com', // Use verified sender
        subject: emailData.subject,
        templateId: emailData.templateId,
        dynamicTemplateData: emailData.data,
        text: emailData.text,
        html: emailData.html
      };

      // Send email
      await mailService.send(msg);
      console.log(`Email sent to ${emailData.to}`);
      return true;
    } catch (error) {
      console.error('Error sending email notification:', error);
      return false;
    }
  }

  /**
   * Send an SMS notification
   */
  async sendSms(phoneNumber: string, message: string): Promise<boolean> {
    try {
      // Check for Twilio credentials
      if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
        console.warn('Twilio credentials not configured. SMS would have been sent:', { phoneNumber, message });
        return false;
      }

      // Import Twilio client
      const twilio = await import('twilio');
      const client = twilio.default(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

      // Send SMS
      const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });

      console.log(`SMS sent to ${phoneNumber}, SID: ${result.sid}`);
      return true;
    } catch (error) {
      console.error('Error sending SMS notification:', error);
      return false;
    }
  }

  /**
   * Save a notification to the database for later viewing
   */
  async saveNotification(userId: number, notification: {
    type: string;
    message: string;
    metadata?: any;
  }): Promise<boolean> {
    try {
      // Check if we have a notifications table in the schema
      if (!notifications) {
        console.warn('Notifications table not defined in schema');
        return false;
      }

      // Insert notification into database
      await db.insert(notifications).values({
        userId,
        type: notification.type,
        message: notification.message,
        metadata: notification.metadata,
        isRead: false,
        createdAt: new Date()
      });

      return true;
    } catch (error) {
      console.error('Error saving notification to database:', error);
      return false;
    }
  }

  /**
   * Send a notification through all available channels
   */
  async notifyUser(userId: number, notification: {
    type: string;
    message: string;
    emailSubject?: string;
    emailTemplate?: string;
    emailData?: any;
    pushData?: any;
    useSms?: boolean;
    metadata?: any;
  }): Promise<void> {
    try {
      // Get user details
      const [user] = await db
        .select({
          email: users.email,
          phone: users.phone,
          emailNotifications: users.emailNotifications,
          smsNotifications: users.smsNotifications,
          pushNotifications: users.pushNotifications
        })
        .from(users)
        .where(eq(users.id, userId));

      if (!user) {
        console.error(`User ${userId} not found for notification`);
        return;
      }

      // Save notification in database
      await this.saveNotification(userId, {
        type: notification.type,
        message: notification.message,
        metadata: notification.metadata
      });

      // Send push notification if enabled
      if (user.pushNotifications !== false) {
        await this.sendPushNotification(userId, {
          type: notification.type,
          message: notification.message,
          data: notification.pushData || notification.metadata
        });
      }

      // Send email if enabled and we have an email address
      if (user.emailNotifications !== false && user.email) {
        await this.sendEmail({
          to: user.email,
          subject: notification.emailSubject || notification.message,
          templateId: notification.emailTemplate,
          data: notification.emailData || notification.metadata,
          text: !notification.emailTemplate ? notification.message : undefined
        });
      }

      // Send SMS if enabled, requested, and we have a phone number
      if (notification.useSms && user.smsNotifications !== false && user.phone) {
        await this.sendSms(user.phone, notification.message);
      }
    } catch (error) {
      console.error('Error sending multi-channel notification:', error);
    }
  }
}

// Import users from shared/schema and notifications from db/schema
// If you get import errors, make sure notifications is properly defined in db/schema.ts