import express from 'express';
import { EmailService } from '../utils/email-service';
import sgMail from '@sendgrid/mail';

const router = express.Router();

// Diagnostic endpoint to check SendGrid configuration
router.get('/check-sendgrid', async (req, res) => {
  console.log('Checking SendGrid configuration...');
  
  try {
    const isConfigured = EmailService.isConfigured();
    console.log(`SendGrid configured: ${isConfigured}`);
    
    // Check environment variables
    const apiKeyExists = !!process.env.SENDGRID_API_KEY;
    const fromEmailExists = !!process.env.SENDGRID_FROM_EMAIL;
    const apiKeyLength = process.env.SENDGRID_API_KEY?.length || 0;
    const redactedKey = apiKeyExists 
      ? process.env.SENDGRID_API_KEY!.substring(0, 4) + '...' + process.env.SENDGRID_API_KEY!.substring(apiKeyLength - 4)
      : 'not set';
    
    console.log(`API Key exists: ${apiKeyExists}, length: ${apiKeyLength}`);
    console.log(`From Email exists: ${fromEmailExists}, value: ${process.env.SENDGRID_FROM_EMAIL || 'not set'}`);
    
    // Validate API key with a test call
    const isValid = await EmailService.validateApiKey();
    console.log(`API key validation result: ${isValid}`);
    
    res.json({
      success: true,
      sendgridConfigured: isConfigured,
      apiKeyExists,
      apiKeyLength,
      redactedKey,
      fromEmailExists,
      fromEmail: process.env.SENDGRID_FROM_EMAIL || 'not set',
      apiKeyValid: isValid,
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error: any) {
    console.error('Error checking SendGrid configuration:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      stack: error.stack
    });
  }
});

// Send a test email to verify functionality
router.post('/send-test-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email address is required' });
    }
    
    // Verify SendGrid is configured
    if (!EmailService.isConfigured()) {
      return res.status(500).json({ 
        success: false, 
        error: 'SendGrid is not properly configured. Please check your environment variables.' 
      });
    }
    
    // Validate API key
    const isValid = await EmailService.validateApiKey();
    if (!isValid) {
      return res.status(500).json({ 
        success: false, 
        error: 'SendGrid API key is invalid. Please check your credentials.' 
      });
    }
    
    console.log(`Sending test email to ${email}`);
    
    // Attempt to send a test email
    const result = await EmailService.sendEmail(
      email,
      'OurCasts.com - Test Email',
      'This is a test email to verify that the email delivery system is working correctly.',
      '<h1>Test Email</h1><p>This is a test email to verify that the email delivery system is working correctly.</p>'
    );
    
    if (result) {
      return res.json({ success: true, message: 'Test email sent successfully.' });
    } else {
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to send test email. Please check the server logs for details.' 
      });
    }
  } catch (error: any) {
    console.error('Error sending test email:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      stack: error.stack
    });
  }
});

// Get SendGrid service status - checks if SendGrid's APIs are functioning
router.get('/sendgrid-status', async (req, res) => {
  try {
    if (!process.env.SENDGRID_API_KEY) {
      return res.status(500).json({ 
        success: false, 
        error: 'SendGrid API key is not configured' 
      });
    }
    
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    
    // We'll simulate a request with sandbox mode enabled so no actual email is sent
    const msg = {
      to: 'test@example.com',
      from: 'info@ourcasts.com',
      subject: 'API Status Check',
      text: 'This is just a test to check API status',
      mail_settings: {
        sandbox_mode: {
          enable: true // Ensures no actual email is sent
        }
      }
    };
    
    const response = await sgMail.send(msg);
    console.log('SendGrid status check response:', response);
    
    res.json({
      success: true,
      status: 'online',
      statusCode: response[0]?.statusCode || 'unknown',
      message: 'SendGrid API is functioning properly'
    });
  } catch (error: any) {
    console.error('Error checking SendGrid status:', error);
    
    const errorResponse: {
      success: boolean;
      status: string;
      error: string;
      details?: any;
      statusCode?: string | number;
    } = {
      success: false,
      status: 'offline',
      error: error.message || 'Unknown error'
    };
    
    if (error.response) {
      errorResponse.details = error.response.body;
      errorResponse.statusCode = error.code || error.response.statusCode;
    }
    
    res.status(500).json(errorResponse);
  }
});

export default router;