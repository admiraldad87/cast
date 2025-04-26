import { db } from "../db";
import { userNotificationPreferences, users } from "@shared/schema";
import { eq } from "drizzle-orm";
import { logger } from "../utils/logger";
import { smsService } from "./sms-service";
import { emailService } from "./email-service";
import { WebSocketManager } from "../utils/websocket-manager";

// Import websocket manager or create it here
const wsManager = WebSocketManager.getInstance();

class NotificationService {
  /**
   * Sends notifications through multiple channels based on user preferences
   * @param userId The user ID to send notifications to
   * @param type Notification type
   * @param message Notification message
   * @param metadata Additional notification metadata
   */
  async sendNotification(
    userId: number,
    type: string,
    message: string,
    metadata: Record<string, any> = {}
  ): Promise<boolean> {
    try {
      // Fetch user notification preferences
      const [preferences] = await db
        .select()
        .from(userNotificationPreferences)
        .where(eq(userNotificationPreferences.userId, userId));

      // Fetch the user's contact information
      const [user] = await db
        .select({
          email: users.email,
          phoneNumber: users.phoneNumber,
          phoneVerified: users.phoneVerified
        })
        .from(users)
        .where(eq(users.id, userId));

      if (!user) {
        logger.warn(`User ${userId} not found when sending notification`);
        return false;
      }

      // Default preferences if none exist
      const userPrefs = preferences || {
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
        inAppSystemAnnouncements: true
      };

      // Create notification object
      const notification = {
        userId,
        type,
        message,
        createdAt: new Date(),
        isRead: false,
        metadata
      };

      // Store in database using raw query since the notifications table might not be in the schema
      await db.execute(`
        INSERT INTO notifications (user_id, type, message, created_at, is_read, metadata)
        VALUES (${userId}, '${type}', '${message.replace(/'/g, "'"'"'")}', now(), false, '${JSON.stringify(metadata)}')
      `);

      // Send in-app notifications (WebSocket)
      if (
        userPrefs.inAppNotificationsEnabled &&
        this.shouldSendInApp(type, userPrefs)
      ) {
        wsManager.sendMessageToUser(userId, {
          type: "notification",
          data: notification
        });
        logger.info(`WebSocket notification sent to user ${userId}`);
      }

      // Send email notifications
      if (
        userPrefs.emailNotificationsEnabled &&
        this.shouldSendEmail(type, userPrefs) &&
        user.email
      ) {
        const emailSubject = this.getEmailSubject(type);
        const emailContent = this.buildEmailTemplate(type, message, metadata);
        await emailService.sendEmail(user.email, emailSubject, emailContent);
        logger.info(`Email notification sent to ${user.email}`);
      }

      // Send SMS notifications
      if (
        userPrefs.smsNotificationsEnabled &&
        this.shouldSendSms(type, userPrefs) &&
        user.phoneNumber &&
        user.phoneVerified
      ) {
        const smsContent = this.buildSmsContent(type, message, metadata);
        await smsService.sendSms(user.phoneNumber, smsContent);
        logger.info(`SMS notification sent to ${user.phoneNumber}`);
      }

      return true;
    } catch (error) {
      logger.error("Error sending notification:", error);
      return false;
    }
  }

  /**
   * Check if notification should be sent via in-app
   */
  private shouldSendInApp(type: string, prefs: any): boolean {
    switch (type) {
      case "creek_update":
        return !!prefs.inAppCreekUpdates;
      case "creek_favorite":
      case "creek_favorite_added":
      case "creek_updated":
        return !!prefs.inAppFavoriteCreekUpdates;
      case "system_announcement":
        return !!prefs.inAppSystemAnnouncements;
      default:
        return true; // Default to sending
    }
  }

  /**
   * Check if notification should be sent via email
   */
  private shouldSendEmail(type: string, prefs: any): boolean {
    switch (type) {
      case "creek_update":
        return !!prefs.emailCreekUpdates;
      case "creek_favorite":
      case "creek_favorite_added":
      case "creek_updated":
        return !!prefs.emailFavoriteCreekUpdates;
      case "system_announcement":
        return !!prefs.emailSystemAnnouncements;
      default:
        return true; // Default to sending
    }
  }

  /**
   * Check if notification should be sent via SMS
   */
  private shouldSendSms(type: string, prefs: any): boolean {
    switch (type) {
      case "creek_update":
        return !!prefs.smsCreekUpdates;
      case "creek_favorite":
      case "creek_favorite_added":
      case "creek_updated":
        return !!prefs.smsFavoriteCreekUpdates;
      case "system_announcement":
        return !!prefs.smsSystemAnnouncements;
      default:
        return false; // Default to not sending SMS for unknown types
    }
  }

  /**
   * Get email subject based on notification type
   */
  private getEmailSubject(type: string): string {
    switch (type) {
      case "creek_update":
        return "Creek Update Alert";
      case "creek_favorite":
      case "creek_favorite_added":
        return "Favorite Creek Update";
      case "creek_updated":
        return "Creek Data Updated";
      case "system_announcement":
        return "Important System Announcement";
      default:
        return "Notification from Creek Monitoring System";
    }
  }

  /**
   * Build email template based on notification type
   */
  private buildEmailTemplate(type: string, message: string, metadata: any): string {
    // Basic HTML template for emails
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #f5f5f5; padding: 15px; border-radius: 5px; }
            .content { padding: 20px 0; }
            .footer { font-size: 12px; color: #777; padding-top: 20px; border-top: 1px solid #eee; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>${this.getEmailSubject(type)}</h2>
            </div>
            <div class="content">
              <p>${message}</p>
              ${this.formatMetadataForEmail(metadata)}
            </div>
            <div class="footer">
              <p>
                You received this email because you subscribed to notifications from the Creek Monitoring System.
                <br>
                To update your notification preferences, please visit your account settings.
              </p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Build SMS content based on notification type
   */
  private buildSmsContent(type: string, message: string, metadata: any): string {
    // SMS should be concise
    let smsContent = message;

    // Add important metadata for creek updates
    if (type === "creek_update" || type === "creek_updated" && metadata.creekName) {
      smsContent = `${metadata.creekName}: ${smsContent}`;
    }

    // Add timestamp if available
    if (metadata.timestamp) {
      const date = new Date(metadata.timestamp).toLocaleString();
      smsContent += ` (${date})`;
    }

    // Ensure SMS is not too long
    if (smsContent.length > 160) {
      smsContent = smsContent.substring(0, 157) + "...";
    }

    return smsContent;
  }

  /**
   * Format metadata for email display
   */
  private formatMetadataForEmail(metadata: any): string {
    if (!metadata || Object.keys(metadata).length === 0) {
      return "";
    }

    // Creek-specific formatting
    if (metadata.creekName) {
      let html = '<div style="margin-top: 15px; padding: 10px; background-color: #f9f9f9; border-radius: 5px;">';
      html += `<h3>Creek Details: ${metadata.creekName}</h3><ul>`;

      if (metadata.flowRate !== undefined) {
        html += `<li><strong>Flow Rate:</strong> ${metadata.flowRate} ${metadata.flowRateUnit || "cubic feet per second"}</li>`;
      }

      if (metadata.waterLevel !== undefined) {
        html += `<li><strong>Water Level:</strong> ${metadata.waterLevel} ${metadata.waterLevelUnit || "feet"}</li>`;
      }

      if (metadata.county) {
        html += `<li><strong>County:</strong> ${metadata.county}</li>`;
      }

      if (metadata.state) {
        html += `<li><strong>State:</strong> ${metadata.state}</li>`;
      }

      if (metadata.timestamp) {
        html += `<li><strong>Last Updated:</strong> ${new Date(metadata.timestamp).toLocaleString()}</li>`;
      }

      html += "</ul>";

      if (metadata.usgsId) {
        html += `<p><a href="https://waterdata.usgs.gov/monitoring-location/${metadata.usgsId}/" target="_blank" style="color: #0066cc;">View on USGS Website</a></p>`;
      }

      html += "</div>";
      return html;
    }

    // Generic metadata formatting
    let html = '<div style="margin-top: 15px;"><h3>Additional Information</h3><ul>';
    for (const [key, value] of Object.entries(metadata)) {
      if (key !== "type" && key !== "message" && value !== undefined && value !== null) {
        html += `<li><strong>${this.formatKey(key)}:</strong> ${value}</li>`;
      }
    }
    html += "</ul></div>";
    return html;
  }

  /**
   * Format metadata keys for display
   */
  private formatKey(key: string): string {
    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/_/g, " ")
      .replace(/^\w/, c => c.toUpperCase());
  }

  /**
   * Send a broadcast notification to all users
   */
  async broadcastNotification(
    type: string,
    message: string,
    metadata: Record<string, any> = {},
    adminId?: number
  ): Promise<boolean> {
    try {
      // Get admin name if adminId is provided
      let adminName = "System";
      if (adminId) {
        const [admin] = await db
          .select({ username: users.username })
          .from(users)
          .where(eq(users.id, adminId));
        
        if (admin) {
          adminName = admin.username;
        }
      }
      
      // Add broadcast metadata
      const broadcastMetadata = {
        ...metadata,
        isBroadcast: true,
        sentByAdmin: !!adminId,
        adminId,
        adminName
      };
      
      // Store the broadcast notification for all users - using SQL
      await db.execute(`
        INSERT INTO notifications (type, message, created_at, is_read, metadata, is_broadcast)
        VALUES ('${type}', '${message.replace(/'/g, "'"'"'")}', now(), false, '${JSON.stringify(broadcastMetadata)}', true)
      `);
      
      // Send to all connected WebSocket clients
      wsManager.broadcastMessage({
        type: "notification",
        data: {
          type,
          message,
          createdAt: new Date(),
          isRead: false,
          metadata: broadcastMetadata
        }
      });
      
      logger.info(`Broadcast notification sent: ${message}`);
      return true;
    } catch (error) {
      logger.error("Error sending broadcast notification:", error);
      return false;
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
