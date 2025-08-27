import { db } from "../db";
import { webSocketService } from "./websocket-service";
import { SmsService } from "./sms-service";
import { EmailService } from "./email-service";
import { users, notifications } from "../../db/schema";
import { and, eq } from "drizzle-orm";

export class NotificationService {
  private wsService: any; // Using any type to resolve type issues
  private smsService: SmsService;
  private emailService: EmailService;
  
  constructor() {
    this.wsService = webSocketService;
    this.smsService = new SmsService();
    this.emailService = new EmailService();
  }
  
  /**
   * Send notification to a user via all enabled channels
   */
  async sendNotification(
    userId: number, 
    type: string, 
    message: string, 
    metadata: any = {}
  ): Promise<void> {
    try {
      // 1. Save notification to database
      const [notification] = await db.insert(notifications).values({
        userId,
        type,
        message,
        metadata,
        read: false,
      }).returning();
      
      // 2. Get user's notification settings
      const [settings] = await db.select()
        .from(userNotificationSettings)
        .where(eq(userNotificationSettings.userId, userId));
      
      // Default to all notifications enabled if no settings found
      const userSettings = settings || {
        inAppEnabled: true,
        emailEnabled: true,
        smsEnabled: true,
        inAppTypes: ["all"],
        emailTypes: ["all"],
        smsTypes: ["all"],
      };
      
      // 3. Get user details for contact info
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId));
      
      if (!user) {
        throw new Error(`User with ID ${userId} not found`);
      }
      
      // 4. Send notifications through enabled channels
      
      // In-app (WebSocket) notification
      if (this.shouldSendNotification(userSettings.inAppEnabled, userSettings.inAppTypes, type)) {
        await this.sendWebSocketNotification(userId, notification);
      }
      
      // Email notification
      if (this.shouldSendNotification(userSettings.emailEnabled, userSettings.emailTypes, type) && user.email) {
        await this.sendEmailNotification(user.email, type, message, metadata);
      }
      
      // SMS notification
      if (this.shouldSendNotification(userSettings.smsEnabled, userSettings.smsTypes, type) && user.phone) {
        await this.sendSmsNotification(user.phone, type, message, metadata);
      }
      
    } catch (error) {
      console.error("Error sending notification:", error);
    }
  }
  
  /**
   * Determine if a notification should be sent based on settings
   */
  private shouldSendNotification(
    channelEnabled: boolean, 
    enabledTypes: string[], 
    notificationType: string
  ): boolean {
    if (!channelEnabled) {
      return false;
    }
    
    // If "all" is included, send all notification types
    if (enabledTypes.includes("all")) {
      return true;
    }
    
    // Otherwise, check if the specific type is enabled
    return enabledTypes.includes(notificationType);
  }
  
  /**
   * Send notification via WebSocket
   */
  private async sendWebSocketNotification(userId: number, notification: any): Promise<void> {
    try {
      this.wsService.sendToUser(userId, {
        type: "notification",
        notification,
      });
    } catch (error) {
      console.error("Error sending WebSocket notification:", error);
    }
  }
  
  /**
   * Send notification via email
   */
  private async sendEmailNotification(
    email: string, 
    type: string, 
    message: string, 
    metadata: any
  ): Promise<void> {
    try {
      // Format the email content
      const emailContent = this.formatEmailContent(type, message, metadata);
      
      // Send the email
      await this.emailService.sendEmail({
        to: email,
        subject: this.getEmailSubject(type),
        html: emailContent,
      });
    } catch (error) {
      console.error("Error sending email notification:", error);
    }
  }
  
  /**
   * Send notification via SMS
   */
  private async sendSmsNotification(
    phone: string, 
    type: string, 
    message: string, 
    metadata: any
  ): Promise<void> {
    try {
      // Format the SMS content
      const smsContent = this.formatSmsContent(type, message, metadata);
      
      // Send the SMS
      await this.smsService.sendSms(phone, smsContent);
    } catch (error) {
      console.error("Error sending SMS notification:", error);
    }
  }
  
  /**
   * Send achievement notification
   */
  async sendAchievementNotification(userId: number, achievementId: number): Promise<void> {
    try {
      // Get achievement details
      const { tripAchievements } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      
      const [achievement] = await db.select()
        .from(tripAchievements)
        .where(eq(tripAchievements.id, achievementId))
        .limit(1);

      if (!achievement) {
        console.error('Achievement not found:', achievementId);
        return;
      }

      const message = `You've earned "${achievement.name}" - ${achievement.description}`;
      const metadata = {
        achievementId: achievement.id,
        achievementName: achievement.name,
        tier: achievement.tier,
        category: achievement.category,
        reward: achievement.rewardAmount.toString(),
        icon: achievement.icon
      };

      await this.sendNotification(userId, 'achievement_earned', message, metadata);
    } catch (error) {
      console.error('Error sending achievement notification:', error);
    }
  }

  /**
   * Send trip completion notification with achievements
   */
  async sendTripCompletionNotification(userId: number, tripId: number, newAchievements: any[]): Promise<void> {
    try {
      if (newAchievements.length === 0) return;

      const achievementNames = newAchievements
        .map(ua => `${ua.achievement.icon} ${ua.achievement.name}`)
        .join(', ');

      const message = `Trip completed! You earned: ${achievementNames}`;
      const metadata = {
        tripId,
        achievementCount: newAchievements.length,
        achievements: newAchievements.map(ua => ({
          id: ua.achievementId,
          name: ua.achievement.name,
          icon: ua.achievement.icon,
          tier: ua.achievement.tier
        }))
      };

      await this.sendNotification(userId, 'trip_achievements', message, metadata);
    } catch (error) {
      console.error('Error sending trip completion notification:', error);
    }
  }

  /**
   * Get email subject based on notification type
   */
  private getEmailSubject(type: string): string {
    const subjects: Record<string, string> = {
      creek_report_verified: "Your Creek Report Was Verified! 🎉",
      creek_report_disputed: "Creek Report Verification Update",
      badge_earned: "You Earned a New Badge! 🏆",
      bass_coins_earned: "You Earned Bass Coins! 💰",
      creek_update: "Creek Update Notification",
      achievement_earned: "Achievement Unlocked! 🏆",
      trip_achievements: "Trip Complete - Achievements Earned! 🎯",
      default: "OurCasts Notification",
    };
    
    return subjects[type] || subjects.default;
  }
  
  /**
   * Format email content based on notification type and metadata
   */
  private formatEmailContent(type: string, message: string, metadata: any): string {
    // Basic email template
    let emailContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="https://ourcasts.com/logo.png" alt="OurCasts Logo" style="max-width: 150px;">
        </div>
        <div style="margin-bottom: 30px;">
          <h2 style="color: #3b82f6;">${this.getEmailSubject(type)}</h2>
          <p style="font-size: 16px; line-height: 1.5; color: #333;">${message}</p>
    `;
    
    // Add type-specific content
    switch (type) {
      case "creek_report_verified":
        emailContent += `
          <div style="background-color: #ecfdf5; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <p style="margin: 0; color: #065f46;">Your report was verified with ${metadata.accuracyScore}% accuracy! Bass Coins have been added to your account.</p>
          </div>
        `;
        break;
        
      case "creek_report_disputed":
        emailContent += `
          <div style="background-color: #fef2f2; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <p style="margin: 0; color: #991b1b;">Your report couldn't be verified (${metadata.accuracyScore}% accuracy). Try again with more accurate information.</p>
          </div>
        `;
        break;
        
      case "badge_earned":
        emailContent += `
          <div style="background-color: #eff6ff; padding: 15px; border-radius: 5px; margin: 15px 0; text-align: center;">
            <h3 style="margin-top: 0; color: #1e40af;">${metadata.badgeName}</h3>
            <p style="margin-bottom: 0;">Congratulations on earning this badge!</p>
          </div>
        `;
        break;
        
      case "achievement_earned":
        emailContent += `
          <div style="background-color: #f0f9ff; padding: 20px; border-radius: 10px; margin: 15px 0; text-align: center; border: 2px solid #0ea5e9;">
            <div style="font-size: 48px; margin-bottom: 15px;">${metadata.icon}</div>
            <h3 style="margin-top: 0; color: #0c4a6e;">${metadata.achievementName}</h3>
            <div style="background: #e0f2fe; padding: 8px 16px; border-radius: 20px; display: inline-block; margin: 10px 0;">
              <span style="font-size: 12px; font-weight: bold; text-transform: uppercase; color: #0369a1;">${metadata.tier} TIER</span>
            </div>
            ${metadata.reward > 0 ? `
              <p style="margin: 15px 0 0 0; color: #ff6b35; font-weight: bold; font-size: 16px;">
                🪙 +${metadata.reward} Bass Coins Earned!
              </p>
            ` : ''}
          </div>
        `;
        break;
        
      case "trip_achievements":
        const achievementsList = metadata.achievements.map((ach: any) => 
          `<span style="display: inline-block; margin: 5px; padding: 8px 12px; background: #f1f5f9; border-radius: 15px; font-size: 14px;">
            ${ach.icon} ${ach.name}
          </span>`
        ).join('');
        
        emailContent += `
          <div style="background-color: #fefce8; padding: 20px; border-radius: 10px; margin: 15px 0; border: 2px solid #eab308;">
            <h3 style="margin-top: 0; color: #a16207; text-align: center;">🎯 Trip Completed Successfully!</h3>
            <p style="color: #78716c; text-align: center; margin-bottom: 15px;">You earned ${metadata.achievementCount} achievement${metadata.achievementCount > 1 ? 's' : ''}:</p>
            <div style="text-align: center; margin: 15px 0;">
              ${achievementsList}
            </div>
          </div>
        `;
        break;
    }
    
    // Close the email template
    emailContent += `
        </div>
        <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e0e0e0; color: #6b7280; font-size: 12px;">
          <p>© ${new Date().getFullYear()} OurCasts. All rights reserved.</p>
          <p>You received this email because you're subscribed to OurCasts notifications. <a href="https://ourcasts.com/settings/notifications" style="color: #3b82f6;">Manage notification settings</a>.</p>
        </div>
      </div>
    `;
    
    return emailContent;
  }
  
  /**
   * Format SMS content based on notification type and metadata
   */
  private formatSmsContent(type: string, message: string, metadata: any): string {
    // Keep SMS messages concise
    let smsContent = `OurCasts: ${message}`;
    
    // Add type-specific content
    switch (type) {
      case "creek_report_verified":
        smsContent = `OurCasts: Your creek report was verified with ${metadata.accuracyScore}% accuracy! You earned Bass Coins.`;
        break;
        
      case "creek_report_disputed":
        smsContent = `OurCasts: Your creek report couldn't be verified (${metadata.accuracyScore}% accuracy). Please try again.`;
        break;
        
      case "badge_earned":
        smsContent = `OurCasts: You earned the ${metadata.badgeName} badge! 🏆`;
        break;
        
      case "achievement_earned":
        const reward = metadata.reward > 0 ? ` (+${metadata.reward} Bass Coins)` : '';
        smsContent = `OurCasts: Achievement unlocked! ${metadata.icon} "${metadata.achievementName}"${reward}`;
        break;
        
      case "trip_achievements":
        const count = metadata.achievementCount;
        smsContent = `OurCasts: Trip complete! You earned ${count} achievement${count > 1 ? 's' : ''} 🎯`;
        break;
    }
    
    return smsContent;
  }
  
  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: number): Promise<void> {
    await db.update(notifications)
      .set({ read: true, readAt: new Date() })
      .where(eq(notifications.id, notificationId));
  }
  
  /**
   * Mark all user's notifications as read
   */
  async markAllAsRead(userId: number): Promise<void> {
    await db.update(notifications)
      .set({ read: true, readAt: new Date() })
      .where(eq(notifications.userId, userId));
  }
  
  /**
   * Get user's notifications with pagination
   */
  async getUserNotifications(userId: number, page: number = 1, perPage: number = 20): Promise<any[]> {
    const offset = (page - 1) * perPage;
    
    return await db.select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(notifications.createdAt)
      .limit(perPage)
      .offset(offset);
  }
  
  /**
   * Get unread notification count
   */
  async getUnreadCount(userId: number): Promise<number> {
    const result = await db.select({ count: db.fn.count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.read, false)
        )
      );
    
    return parseInt(result[0].count.toString(), 10);
  }
}

// Singleton instance
export const notificationService = new NotificationService();