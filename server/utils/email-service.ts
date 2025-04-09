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

// Base URL for the application
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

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
    return !!process.env.SENDGRID_API_KEY;
  }

  /**
   * Send an email using SendGrid
   */
  static async sendEmail(to: string, subject: string, text: string, html: string): Promise<boolean> {
    if (!EmailService.isConfigured()) {
      console.log(`[MOCK EMAIL] To: ${to}, Subject: ${subject}, Text: ${text}`);
      return false;
    }

    try {
      const msg = {
        to,
        from: process.env.SENDGRID_FROM_EMAIL || 'noreply@ourcasts.com',
        subject,
        text,
        html,
      };

      await sgMail.send(msg);
      console.log(`Email sent successfully to: ${to}`);
      return true;
    } catch (error) {
      console.error('Error sending email:', error);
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
            <img src="${BASE_URL}/assets/logo-large.png" alt="OurCasts.com" />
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
    const verificationUrl = `${BASE_URL}/verify-email?token=${user.verificationToken}`;
    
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
    const resetUrl = `${BASE_URL}/reset-password?token=${user.resetToken}`;
    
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
    const batchSize = 50; // SendGrid recommends sending in batches

    try {
      // Process in batches to avoid rate limits
      for (let i = 0; i < recipients.length; i += batchSize) {
        const batch = recipients.slice(i, i + batchSize);
        const messages = batch.map(recipient => {
          // Personalize the content for each recipient
          const personalizedText = textMessage?.replace(/{username}/g, recipient.username) || '';
          const personalizedHtml = htmlMessage.replace(/{username}/g, recipient.username);
          
          return {
            to: recipient.email,
            from: process.env.SENDGRID_FROM_EMAIL || 'noreply@ourcasts.com',
            subject,
            text: personalizedText,
            html: EmailService.generateThemedEmail(subject, personalizedHtml)
          };
        });

        try {
          await sgMail.send(messages);
          sentCount += messages.length;
        } catch (error) {
          console.error(`Error sending batch email (batch ${i / batchSize + 1}):`, error);
          failedCount += messages.length;
          errors.push(error);
        }
        
        // Add a small delay between batches
        if (i + batchSize < recipients.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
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