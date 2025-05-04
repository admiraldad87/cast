import sgMail from '@sendgrid/mail';
import fs from 'fs';
import path from 'path';
import { type User } from '@db/schema';

// Initialize SendGrid with API Key
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
} else {
  console.warn('SendGrid API key not found. Email functionality will be disabled.');
}

// Environment detection for URLs
const isDevelopment = process.env.NODE_ENV !== 'production';

/**
 * Generate a properly formatted application URL with full protocol and domain
 * @param path Path to append after domain (should start with /)
 * @param queryParams Optional query parameters to append
 * @returns Complete URL string
 */
export function getApplicationUrl(path: string, queryParams?: Record<string, string>): string {
  // Get host and protocol from environment variables or use defaults based on environment
  const host = process.env.APP_URL || (isDevelopment ? 'localhost:5000' : 'ourcasts.com');
  const protocol = process.env.APP_PROTOCOL || (isDevelopment ? 'http' : 'https');
  
  // If host already includes protocol, extract it correctly
  let finalHost = host;
  let finalProtocol = protocol;
  
  if (host.startsWith('http://') || host.startsWith('https://')) {
    try {
      const url = new URL(host);
      finalProtocol = url.protocol.replace(':', '');
      finalHost = url.host;
    } catch (err) {
      console.error(`Invalid URL format for host: ${host}`, err);
    }
  }
  
  // Ensure path starts with '/'
  const safePath = path.startsWith('/') ? path : `/${path}`;
  
  // Build query string if params provided
  let queryString = '';
  if (queryParams && Object.keys(queryParams).length > 0) {
    const params = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, value]) => {
      params.append(key, value);
    });
    queryString = `?${params.toString()}`;
  }
  
  // Create the full URL
  return `${finalProtocol}://${finalHost}${safePath}${queryString}`;
}

// Email Templates
export interface EmailTemplate {
  subject: string;
  text: string;
  html: string;
}

/**
 * Email Service - Functions for sending different types of emails
 */
export class EmailService {
  /**
   * Check if SendGrid is configured
   */
  static isConfigured(): boolean {
    const configured = !!process.env.SENDGRID_API_KEY;
    console.log(`Email Service: SendGrid configured = ${configured}. NODE_ENV = ${process.env.NODE_ENV}`);
    return configured;
  }
  
  /**
   * Validate the SendGrid API key by making a test API call
   */
  static async validateApiKey(): Promise<boolean> {
    if (!process.env.SENDGRID_API_KEY) {
      console.log('Cannot validate SendGrid API key: No API key found');
      return false;
    }
    
    try {
      // Print redacted version of the API key for debugging
      const redactedKey = process.env.SENDGRID_API_KEY.substring(0, 4) + '...' + 
                         process.env.SENDGRID_API_KEY.substring(process.env.SENDGRID_API_KEY.length - 4);
      console.log(`Validating SendGrid API key: ${redactedKey}`);
      
      // Use a simple API call to validate the key - fetching the first sender identity
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
      
      // Get the configured sender email or use default
      const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'info@ourcasts.com';
      console.log(`API validation - Using sender email: ${fromEmail}`);
      
      // Setting up a minimal test message
      const msg = {
        to: 'test@example.com', // This won't actually be sent
        from: fromEmail,
        subject: 'API Key Validation',
        text: 'Testing API key validity',
        mail_settings: {
          sandbox_mode: {
            enable: true // This ensures no actual email is sent
          }
        }
      };
      
      // Just initialize the request but don't send it
      await sgMail.send(msg);
      console.log('SendGrid API key is valid');
      return true;
    } catch (error: any) {
      console.error('SendGrid API key validation failed:', error.message);
      if (error.response) {
        console.error('SendGrid API error response:', JSON.stringify(error.response.body));
      }
      return false;
    }
  }

  /**
   * Send an email using SendGrid
   */
  static async sendEmail(to: string, subject: string, text: string, html: string): Promise<boolean> {
    console.log(`\n\n========== EMAIL SENDING ATTEMPT [${new Date().toISOString()}] ==========`);
    
    if (!EmailService.isConfigured()) {
      console.log(`SendGrid not configured - email will not be sent`);
      console.log(`API Key exists: ${!!process.env.SENDGRID_API_KEY}`);
      console.log(`[MOCK EMAIL] To: ${to}, Subject: ${subject}, Text: ${text}`);
      return false;
    }

    try {
      // Check for missing or empty API key
      if (!process.env.SENDGRID_API_KEY || process.env.SENDGRID_API_KEY.trim() === '') {
        console.error('ERROR: SendGrid API key is empty or missing');
        return false;
      }
      
      // Check for missing or empty recipient
      if (!to || to.trim() === '') {
        console.error('ERROR: Email recipient is empty or missing');
        return false;
      }
      
      // Use the configured SENDGRID_FROM_EMAIL or fallback to default
      const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'info@ourcasts.com';
      if (!fromEmail || fromEmail.trim() === '') {
        console.error('ERROR: Sender email is empty');
        return false;
      }
      
      // Log detailed information for debugging
      console.log(`EMAIL DETAILS:`);
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`From: ${fromEmail}`);
      
      // Log environment information for debugging
      console.log(`ENVIRONMENT INFO:`);
      console.log(`NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
      console.log(`SendGrid API key exists: ${!!process.env.SENDGRID_API_KEY}`);
      console.log(`SendGrid API key length: ${process.env.SENDGRID_API_KEY?.length || 0}`);
      
      // Safely display parts of the API key for debugging
      if (process.env.SENDGRID_API_KEY) {
        const apiKey = process.env.SENDGRID_API_KEY;
        console.log(`API key prefix: ${apiKey.substring(0, 5)}`);
        console.log(`API key suffix: ${apiKey.substring(apiKey.length - 5)}`);
      }
      
      console.log(`SENDGRID_FROM_EMAIL: ${process.env.SENDGRID_FROM_EMAIL || 'not set'}`);
      
      // Configure the email message
      const msg = {
        to,
        from: fromEmail,
        subject,
        text,
        html,
      };

      console.log(`Preparing to send email to: ${to}`);
      
      try {
        // Make sure API key is set for this request
        sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
        
        console.log(`Calling sgMail.send() now...`);
        const [response] = await sgMail.send(msg);
        
        console.log(`SendGrid API response status code: ${response?.statusCode || 'unknown'}`);
        console.log(`Email sent successfully to: ${to}`);
        return true;
      } catch (sendError: any) {
        console.error(`\n‼️ SENDGRID ERROR DETAILS ‼️`);
        console.error(`Error type: ${typeof sendError}`);
        console.error(`Error name: ${sendError.name}`);
        console.error(`Error message: ${sendError.message}`);
        console.error(`Error code: ${sendError.code || 'none'}`);
        
        if (sendError.response) {
          console.error(`Status code: ${sendError.response.statusCode}`);
          console.error(`SendGrid API error response:`, sendError.response.body);
          
          // Specific error handling and actionable advice
          if (sendError.response.statusCode === 401) {
            console.error(`DIAGNOSIS: Your SendGrid API key appears to be invalid or has expired`);
          } else if (sendError.response.statusCode === 403) {
            console.error(`DIAGNOSIS: Your SendGrid account doesn't have permission to send emails`);
          } else if (sendError.message.includes('from')) {
            console.error(`DIAGNOSIS: The sender email address "${fromEmail}" may not be verified in SendGrid`);
          }
        }
        
        throw sendError; // Re-throw to be caught by outer catch
      }
    } catch (error: any) {
      console.error('‼️ OUTER ERROR CATCH ‼️');
      console.error('Error sending email:', error);
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error code:', error.code || 'none');
      
      if (error.response) {
        console.error('SendGrid API response:', JSON.stringify(error.response.body));
        
        // Parse error messages from SendGrid response
        const errors = error.response.body?.errors || [];
        if (errors.length > 0) {
          console.error('Specific errors:');
          errors.forEach((err: any, i: number) => {
            console.error(`  ${i+1}. ${err.message} (${err.field || 'unknown field'})`);
          });
          
          // Check for common sender verification errors
          const senderErrors = errors.filter((err: any) => 
            err.message?.includes('sender') || 
            err.message?.includes('from') || 
            err.field === 'from');
            
          if (senderErrors.length > 0) {
            const configuredEmail = process.env.SENDGRID_FROM_EMAIL || 'info@ourcasts.com';
            console.error(`\nSUGGESTION: The sender email (${configuredEmail}) may not be verified in your SendGrid account.`);
            console.error(`Please verify this sender in your SendGrid dashboard or use a different verified sender.`);
          }
        }
      }
      
      return false;
    }
  }

  /**
   * Generate HTML email with site branding
   */
  static generateThemedEmail(title: string, content: string): string {
    // Site colors - these should match your theme
    const primaryColor = '#3b82f6'; // Blue color
    const bgColor = '#f8fafc';
    const textColor = '#334155';
    const footerColor = '#94a3b8';
    
    // Generate URLs with special handling for development vs production
    const host = process.env.NODE_ENV !== 'production' ? 'localhost:5000' : 'ourcasts.com';
    const protocol = process.env.NODE_ENV !== 'production' ? 'http' : 'https';
    const logoUrl = `${protocol}://${host}/assets/logo-large.png`;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: ${textColor}; 
            background-color: ${bgColor}; 
            margin: 0; 
            padding: 0; 
          }
          .container { max-width: 600px; margin: 0 auto; background-color: white; }
          .header { background-color: ${primaryColor}; padding: 20px; text-align: center; }
          .header img { max-width: 200px; height: auto; }
          .content { padding: 30px 20px; }
          .button { 
            display: inline-block; 
            background-color: ${primaryColor}; 
            color: white; 
            text-decoration: none; 
            padding: 10px 20px; 
            border-radius: 4px; 
            margin: 15px 0; 
          }
          .footer { 
            text-align: center; 
            padding: 20px; 
            font-size: 12px; 
            color: ${footerColor}; 
            border-top: 1px solid #eaeaea; 
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="${logoUrl}" alt="OurCasts.com" />
          </div>
          <div class="content">
            ${content}
          </div>
          <div class="footer">
            &copy; ${new Date().getFullYear()} OurCasts.com - All Rights Reserved<br>
            This email was sent to you because you have an account with OurCasts.com.
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Send an email verification email
   */
  static async sendVerificationEmail(user: { email: string, username: string, verificationToken: string }): Promise<boolean> {
    // Create the verification URL using our utility function
    const verificationUrl = getApplicationUrl('/verify-email', { token: user.verificationToken });
    
    console.log(`Generating email verification link: ${verificationUrl}`);
    
    const subject = 'Verify Your OurCasts.com Email Address';
    const text = `
      Hello ${user.username},
      
      Please verify your email address by clicking the link below:
      
      ${verificationUrl}
      
      If you did not create an account, please ignore this email.
      
      Thank you,
      The OurCasts.com Team
    `;
    
    const htmlContent = `
      <h2>Hello ${user.username},</h2>
      <p>Thank you for creating an account with OurCasts.com!</p>
      <p>Please verify your email address by clicking the button below:</p>
      <p style="text-align: center;">
        <a href="${verificationUrl}" class="button">Verify Email Address</a>
      </p>
      <p>If the button doesn't work, you can also copy and paste the following link into your browser:</p>
      <p style="word-break: break-all;">${verificationUrl}</p>
      <p>If you did not create an account, please ignore this email.</p>
      <p>Thank you,<br>The OurCasts.com Team</p>
    `;
    
    const html = EmailService.generateThemedEmail('Verify Your Email Address', htmlContent);
    
    return await EmailService.sendEmail(user.email, subject, text, html);
  }

  /**
   * Send a password reset email
   */
  static async sendPasswordResetEmail(user: { email: string, username: string, resetToken: string }): Promise<boolean> {
    // Create the reset URL using our utility function
    const resetUrl = getApplicationUrl('/reset-password', { token: user.resetToken });
    
    console.log(`Generating password reset link: ${resetUrl}`);
    
    const subject = 'OurCasts.com Password Reset';
    const text = `
      Hello ${user.username},
      
      Someone requested a password reset for your account. If this was you, click the link below to reset your password:
      
      ${resetUrl}
      
      This link will expire in 1 hour.
      
      If you did not request a password reset, please ignore this email.
      
      Thank you,
      The OurCasts.com Team
    `;
    
    const htmlContent = `
      <h2>Hello ${user.username},</h2>
      <p>Someone requested a password reset for your account.</p>
      <p>If this was you, click the button below to reset your password:</p>
      <p style="text-align: center;">
        <a href="${resetUrl}" class="button">Reset Password</a>
      </p>
      <p>If the button doesn't work, you can also copy and paste the following link into your browser:</p>
      <p style="word-break: break-all;">${resetUrl}</p>
      <p>This link will expire in 1 hour.</p>
      <p>If you did not request a password reset, please ignore this email.</p>
      <p>Thank you,<br>The OurCasts.com Team</p>
    `;
    
    const html = EmailService.generateThemedEmail('Reset Your Password', htmlContent);
    
    return await EmailService.sendEmail(user.email, subject, text, html);
  }

  /**
   * Send a notification email
   */
  static async sendNotificationEmail(user: { email: string, username: string }, subject: string, message: string): Promise<boolean> {
    const text = `
      Hello ${user.username},
      
      ${message}
      
      Thank you,
      The OurCasts.com Team
    `;
    
    const htmlContent = `
      <h2>Hello ${user.username},</h2>
      <p>${message.replace(/\n/g, '</p><p>')}</p>
      <p>Thank you,<br>The OurCasts.com Team</p>
    `;
    
    const html = EmailService.generateThemedEmail(subject, htmlContent);
    
    return await EmailService.sendEmail(user.email, subject, text, html);
  }

  /**
   * Send a mass email to multiple recipients
   */
  static async sendMassEmail(recipients: Array<{ email: string, username: string }>, subject: string, htmlMessage: string, textMessage?: string): Promise<{ 
    success: boolean, 
    sentCount: number,
    failedCount: number,
    errors: any[]
  }> {
    if (!EmailService.isConfigured()) {
      console.log(`[MOCK MASS EMAIL] To: ${recipients.length} recipients, Subject: ${subject}`);
      return { 
        success: false, 
        sentCount: 0,
        failedCount: recipients.length,
        errors: ['SendGrid not configured']
      };
    }

    let sentCount = 0;
    let failedCount = 0;
    const errors: any[] = [];
    
    // SendGrid recommends sending in smaller batches to avoid rate limits
    // For testing, we'll start with a smaller batch size and increase it later
    const batchSize = 1; 

    try {
      // Generate default text version if not provided
      const defaultTextMessage = textMessage || htmlMessage.replace(/<[^>]*>/g, '');

      // Process in batches to avoid rate limits
      for (let i = 0; i < recipients.length; i += batchSize) {
        const batch = recipients.slice(i, i + batchSize);
        
        try {
          // For small batches or single recipients, it's easier to just send individually
          for (const recipient of batch) {
            // Personalize the content for each recipient
            const personalizedText = defaultTextMessage.replace(/{username}/g, recipient.username);
            const personalizedHtml = htmlMessage.replace(/{username}/g, recipient.username);
            const themedHtml = EmailService.generateThemedEmail(subject, personalizedHtml);
            
            // Use the configured sender email from env variables or fallback to default
            const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'info@ourcasts.com';
            console.log(`Mass email sending: Using sender email: ${fromEmail}`);
            
            const msg = {
              to: recipient.email,
              from: fromEmail,
              subject,
              text: personalizedText,
              html: themedHtml
            };

            try {
              await sgMail.send(msg);
              console.log(`Email sent to ${recipient.email}`);
              sentCount++;
            } catch (err: any) {
              console.error(`Failed to send email to ${recipient.email}:`, err);
              
              // Log detailed SendGrid error information
              if (err.response && err.response.body) {
                console.error("SendGrid error details:", JSON.stringify(err.response.body));
              }
              
              failedCount++;
              errors.push({
                recipient: recipient.email,
                error: err.message || 'Unknown error',
                details: err.response?.body || {}
              });
            }
            
            // Add a small delay between emails
            if (i + 1 < recipients.length) {
              await new Promise(resolve => setTimeout(resolve, 500));
            }
          }
        } catch (batchError) {
          console.error(`Error processing batch ${i / batchSize + 1}:`, batchError);
          failedCount += batch.length;
          errors.push(batchError);
        }
      }

      return {
        success: failedCount === 0,
        sentCount,
        failedCount,
        errors
      };
    } catch (error) {
      console.error('Error sending mass email:', error);
      return {
        success: false,
        sentCount,
        failedCount: recipients.length - sentCount,
        errors: [error]
      };
    }
  }
}

export default EmailService;