/**
 * Email Notification Service
 * 
 * Handles sending email notifications
 */

import { logger } from '../utils/logger';
import sgMail from '@sendgrid/mail';

// Initialize SendGrid if configured
const sendgridApiKey = process.env.SENDGRID_API_KEY;
const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'notifications@ourcasts.com';

// Check if SendGrid is configured
const isSendgridConfigured = !!sendgridApiKey;

if (isSendgridConfigured) {
  sgMail.setApiKey(sendgridApiKey);
  logger.info('SendGrid email service initialized successfully');
} else {
  logger.warn('SendGrid API key not configured - Email notifications will be logged but not sent');
}

/**
 * Send an email
 * @param to Recipient's email address
 * @param subject Email subject
 * @param htmlContent HTML content for the email body
 * @returns Promise resolving to true if sent successfully
 */
export async function sendEmail(to: string, subject: string, htmlContent: string): Promise<boolean> {
  if (!isSendgridConfigured) {
    logger.info(`[MOCK] Email would be sent to ${to} with subject: ${subject}`);
    return true;
  }
  
  try {
    const msg = {
      to,
      from: fromEmail,
      subject,
      html: htmlContent,
    };
    
    await sgMail.send(msg);
    logger.info(`Email sent successfully to ${to}`);
    return true;
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    return false;
  }
}

/**
 * Send a creek update notification via email
 * @param email Recipient's email address
 * @param creekName Name of the creek
 * @param updateType Type of update (flow, depth, etc)
 * @param oldValue Previous value
 * @param newValue New value
 * @returns Promise resolving to true if sent successfully
 */
export async function sendCreekUpdateEmail(
  email: string,
  creekName: string,
  updateType: string,
  oldValue: string | number | null,
  newValue: string | number
): Promise<boolean> {
  const subject = `OurCasts: ${creekName} Update`;
  
  const formatMessage = () => {
    switch (updateType.toLowerCase()) {
      case 'flow':
        return `The flow rate at ${creekName} has changed from ${oldValue || 'unknown'} to ${newValue} cubic feet per second.`;
      case 'height':
      case 'depth':
        return `The water level at ${creekName} has changed from ${oldValue || 'unknown'} to ${newValue} feet.`;
      case 'status':
        return `The status of ${creekName} has changed from ${oldValue || 'unknown'} to ${newValue}.`;
      default:
        return `${creekName} has been updated with new data.`;
    }
  };
  
  const htmlContent = `
    <html>
      <body>
        <h1>${creekName} Update</h1>
        <p>${formatMessage()}</p>
        <p>Visit <a href="https://ourcasts.com/creek/${encodeURIComponent(creekName)}">OurCasts</a> for more information.</p>
        <hr>
        <p style="font-size: 12px; color: #666;">
          You're receiving this because you've enabled email notifications for creek updates.
          <br>
          To update your notification preferences, visit your profile settings on OurCasts.
        </p>
      </body>
    </html>
  `;
  
  return sendEmail(email, subject, htmlContent);
}