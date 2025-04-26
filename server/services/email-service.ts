import sgMail from '@sendgrid/mail';
import { logger } from '../utils/logger';

class EmailService {
  private initialized: boolean = false;

  constructor() {
    const apiKey = process.env.SENDGRID_API_KEY;
    
    if (apiKey) {
      try {
        sgMail.setApiKey(apiKey);
        this.initialized = true;
        logger.info('SendGrid client initialized successfully');
      } catch (error) {
        logger.error('Failed to initialize SendGrid client:', error);
        this.initialized = false;
      }
    } else {
      logger.warn('SendGrid API key not found, email functionality disabled');
      this.initialized = false;
    }
  }

  /**
   * Sends an email notification
   * @param to Recipient email address
   * @param subject Email subject
   * @param htmlContent HTML content of the email
   * @param textContent Plain text content (fallback for non-HTML email clients)
   * @returns Promise that resolves when email is sent
   */
  async sendEmail(
    to: string,
    subject: string,
    htmlContent: string,
    textContent?: string
  ): Promise<boolean> {
    // If SendGrid is not initialized, log warning and return false
    if (!this.initialized) {
      logger.warn('Attempted to send email but SendGrid is not configured');
      return false;
    }

    try {
      // Validate email address format
      if (!this.isValidEmail(to)) {
        logger.warn(`Invalid email address format: ${to}`);
        return false;
      }

      const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'no-reply@ourcasts.com';
      const fromName = process.env.SENDGRID_FROM_NAME || 'Creek Notifications';

      const msg = {
        to: to,
        from: {
          email: fromEmail,
          name: fromName
        },
        subject: subject,
        text: textContent || this.stripHtml(htmlContent),
        html: htmlContent,
      };

      await sgMail.send(msg);
      logger.info(`Email sent to ${to}`);
      return true;
    } catch (error) {
      logger.error('Failed to send email:', error);
      return false;
    }
  }

  /**
   * Validates email address format
   * @param email Email address to validate
   * @returns Boolean indicating if email is valid
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Strips HTML tags from content for plain text version
   * @param html HTML content
   * @returns Plain text content
   */
  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/\s+/g, ' ') // Replace multiple spaces with a single space
      .trim();
  }

  /**
   * Checks if email service is available
   * @returns Boolean indicating if email service is available
   */
  isAvailable(): boolean {
    return this.initialized;
  }
}

// Export singleton instance
export const emailService = new EmailService();