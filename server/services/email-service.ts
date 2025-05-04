import sgMail from '@sendgrid/mail';

interface EmailParams {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  from?: string;
}

export class EmailService {
  private initialized: boolean = false;
  
  constructor() {
    this.initialize();
  }
  
  /**
   * Initialize SendGrid client
   */
  private initialize(): void {
    const apiKey = process.env.SENDGRID_API_KEY;
    
    if (!apiKey) {
      console.warn('SendGrid API key not found in environment variables');
      return;
    }
    
    try {
      sgMail.setApiKey(apiKey);
      this.initialized = true;
      console.log('SendGrid client initialized');
    } catch (error) {
      console.error('Error initializing SendGrid client:', error);
    }
  }
  
  /**
   * Send email
   */
  async sendEmail(params: EmailParams): Promise<boolean> {
    if (!this.initialized) {
      console.warn('SendGrid client not initialized. Email not sent.');
      return false;
    }
    
    // Default from address from environment or use a default
    const from = params.from || process.env.EMAIL_FROM || 'noreply@ourcasts.com';
    
    try {
      await sgMail.send({
        to: params.to,
        from,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });
      
      console.log(`Email sent to ${params.to}`);
      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  }
  
  /**
   * Send email with template
   */
  async sendTemplateEmail(params: EmailParams & { templateId: string, dynamicTemplateData: any }): Promise<boolean> {
    if (!this.initialized) {
      console.warn('SendGrid client not initialized. Template email not sent.');
      return false;
    }
    
    const from = params.from || process.env.EMAIL_FROM || 'noreply@ourcasts.com';
    
    try {
      await sgMail.send({
        to: params.to,
        from,
        subject: params.subject,
        templateId: params.templateId,
        dynamicTemplateData: params.dynamicTemplateData,
      });
      
      console.log(`Template email sent to ${params.to}`);
      return true;
    } catch (error) {
      console.error('Error sending template email:', error);
      return false;
    }
  }
}

// Singleton instance
export const emailService = new EmailService();