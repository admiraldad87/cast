/**
 * SMS Notification Service
 * 
 * Handles sending SMS notifications using Twilio
 */

import twilio from 'twilio';
import { logger } from '../utils/logger';

// Initialize Twilio client with environment variables
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

// Check if we have all the required Twilio credentials
const isTwilioConfigured = !!(accountSid && authToken && twilioPhoneNumber);

// Create Twilio client only if configured
const twilioClient = isTwilioConfigured 
  ? twilio(accountSid, authToken)
  : null;

if (isTwilioConfigured) {
  logger.info('Twilio SMS service initialized successfully');
} else {
  logger.warn('Twilio SMS service not configured - SMS notifications will be disabled');
}

/**
 * Send an SMS message
 * @param to The recipient phone number (must be in E.164 format: +1XXXXXXXXXX)
 * @param message The message content
 * @returns Promise with the message SID if successful
 */
export async function sendSMS(to: string, message: string): Promise<string | null> {
  if (!isTwilioConfigured || !twilioClient) {
    logger.warn('SMS notification skipped: Twilio not configured');
    return null;
  }
  
  try {
    // Validate phone number format (basic check, Twilio will do detailed validation)
    if (!to || !to.match(/^\+[1-9]\d{1,14}$/)) {
      throw new Error(`Invalid phone number format: ${to}. Must be in E.164 format (+1XXXXXXXXXX)`);
    }
    
    const result = await twilioClient.messages.create({
      body: message,
      from: twilioPhoneNumber,
      to: to
    });
    
    logger.info(`SMS sent successfully to ${to}, SID: ${result.sid}`);
    return result.sid;
  } catch (error) {
    logger.error(`Failed to send SMS to ${to}:`, error);
    return null;
  }
}

/**
 * Send a creek update notification via SMS
 * @param phoneNumber Recipient's phone number
 * @param creekName Name of the creek
 * @param updateType Type of update (flow, depth, etc)
 * @param oldValue Previous value
 * @param newValue New value
 * @returns Promise with the message SID if successful
 */
export async function sendCreekUpdateSMS(
  phoneNumber: string,
  creekName: string,
  updateType: string,
  oldValue: string | number | null,
  newValue: string | number
): Promise<string | null> {
  const formatMessage = () => {
    switch (updateType.toLowerCase()) {
      case 'flow':
        return `OurCasts Alert: ${creekName} flow rate has changed from ${oldValue || 'unknown'} to ${newValue} cubic feet per second.`;
      case 'height':
      case 'depth':
        return `OurCasts Alert: ${creekName} water level has changed from ${oldValue || 'unknown'} to ${newValue} feet.`;
      case 'status':
        return `OurCasts Alert: ${creekName} status has changed from ${oldValue || 'unknown'} to ${newValue}.`;
      default:
        return `OurCasts Alert: ${creekName} has been updated with new data.`;
    }
  };
  
  const message = formatMessage();
  return sendSMS(phoneNumber, message);
}