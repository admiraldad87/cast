import twilio from 'twilio';

export class SmsService {
  private twilioClient: twilio.Twilio | null = null;
  
  constructor() {
    this.initialize();
  }
  
  /**
   * Initialize Twilio client
   */
  private initialize(): void {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    
    if (!accountSid || !authToken) {
      console.warn('Twilio credentials not found in environment variables');
      return;
    }
    
    try {
      this.twilioClient = twilio(accountSid, authToken);
      console.log('Twilio client initialized');
    } catch (error) {
      console.error('Error initializing Twilio client:', error);
    }
  }
  
  /**
   * Send SMS message
   */
  async sendSms(to: string, message: string): Promise<boolean> {
    if (!this.twilioClient) {
      console.warn('Twilio client not initialized. SMS not sent.');
      return false;
    }
    
    const from = process.env.TWILIO_PHONE_NUMBER;
    
    if (!from) {
      console.warn('Twilio phone number not found in environment variables');
      return false;
    }
    
    try {
      const result = await this.twilioClient.messages.create({
        body: message,
        from,
        to,
      });
      
      console.log(`SMS sent to ${to} with SID: ${result.sid}`);
      return true;
    } catch (error) {
      console.error('Error sending SMS:', error);
      return false;
    }
  }
}

// Singleton instance
export const smsService = new SmsService();