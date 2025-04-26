import twilio from 'twilio';
import { logger } from '../utils/logger';

class SmsService {
  private twilioClient: twilio.Twilio | null = null;
  private fromPhoneNumber: string | null = null;

  constructor() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromPhoneNumber = process.env.TWILIO_PHONE_NUMBER || null;

    if (accountSid && authToken) {
      try {
        this.twilioClient = twilio(accountSid, authToken);
        logger.info('Twilio client initialized successfully');
      } catch (error) {
        logger.error('Failed to initialize Twilio client:', error);
        this.twilioClient = null;
      }
    } else {
      logger.warn('Twilio credentials not found, SMS functionality disabled');
      this.twilioClient = null;
    }
  }

  /**
   * Sends an SMS notification
   * @param to Phone number to send to (E.164 format)
   * @param message Message content
   * @returns Promise that resolves when message is sent
   */
  async sendSms(to: string, message: string): Promise<boolean> {
    // If Twilio client is not initialized, log warning and return false
    if (!this.twilioClient || !this.fromPhoneNumber) {
      logger.warn('Attempted to send SMS but Twilio is not configured');
      return false;
    }

    try {
      // Validate phone number is in E.164 format
      if (!this.isValidPhoneNumber(to)) {
        logger.warn(`Invalid phone number format: ${to}`);
        return false;
      }

      // Truncate messages that are too long (Twilio has a 1600 character limit)
      const truncatedMessage = message.length > 1500 
        ? message.substring(0, 1497) + '...' 
        : message;

      // Send the message
      const result = await this.twilioClient.messages.create({
        body: truncatedMessage,
        from: this.fromPhoneNumber,
        to: to
      });

      logger.info(`SMS sent to ${to}, SID: ${result.sid}`);
      return true;
    } catch (error) {
      logger.error('Failed to send SMS:', error);
      return false;
    }
  }

  /**
   * Validates phone number format
   * @param phoneNumber Phone number to validate
   * @returns Boolean indicating if phone number is valid
   */
  private isValidPhoneNumber(phoneNumber: string): boolean {
    // E.164 format: +[country code][number], e.g. +12025551234
    const e164Regex = /^\+[1-9]\d{1,14}$/;
    return e164Regex.test(phoneNumber);
  }

  /**
   * Checks if SMS service is available
   * @returns Boolean indicating if SMS service is available
   */
  isAvailable(): boolean {
    return this.twilioClient !== null && this.fromPhoneNumber !== null;
  }
}

// Export singleton instance
export const smsService = new SmsService();