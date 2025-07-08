import express from 'express';
import { EmailService } from '../utils/email-service';
import sgMail from '@sendgrid/mail';

const router = express.Router();

// Diagnostic endpoint to check SendGrid configuration
router.get('/check-sendgrid', async (req, res) => {
  console.log(`========== EMAIL DIAGNOSTICS: CONFIGURATION CHECK ==========`);
  console.log('Checking SendGrid configuration...');
  
  try {
    // Check if SendGrid module is properly loaded
    console.log(`SendGrid module imported: ${!!sgMail}`);
    
    // Check environment variables
    const apiKeyExists = !!process.env.SENDGRID_API_KEY;
    const fromEmailExists = !!process.env.SENDGRID_FROM_EMAIL;
    const apiKeyLength = process.env.SENDGRID_API_KEY?.length || 0;
    
    // Get only a redacted version of the API key for security
    const redactedKey = apiKeyExists 
      ? process.env.SENDGRID_API_KEY!.substring(0, 4) + '...' + process.env.SENDGRID_API_KEY!.substring(apiKeyLength - 4)
      : 'not set';
    
    // Check if SendGrid is properly configured according to our service
    const isConfigured = EmailService.isConfigured();
    
    console.log(`SendGrid configured: ${isConfigured}`);
    console.log(`NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
    console.log(`API Key exists: ${apiKeyExists}, length: ${apiKeyLength}`);
    console.log(`API Key prefix: ${apiKeyExists ? process.env.SENDGRID_API_KEY!.substring(0, 5) : 'n/a'}`);
    console.log(`From Email exists: ${fromEmailExists}, value: ${process.env.SENDGRID_FROM_EMAIL || 'not set'}`);
    
    // Validate API key with a test call to SendGrid
    let isValid = false;
    let validationError = null;
    
    try {
      isValid = await EmailService.validateApiKey();
      console.log(`API key validation result: ${isValid}`);
    } catch (validErr: any) {
      validationError = {
        message: validErr.message,
        code: validErr.code || 'unknown',
        response: validErr.response?.body || null
      };
      console.error('Error validating API key:', validErr);
    }
    
    // Collect all environment variables that might be related to email (without showing values)
    const relevantEnvVars = Object.keys(process.env)
      .filter(key => key.includes('SENDGRID') || key.includes('MAIL') || key.includes('EMAIL'))
      .map(key => ({ name: key, exists: true, length: process.env[key]?.length || 0 }));
    
    console.log('Relevant environment variables:', relevantEnvVars);
    
    // Prepare detailed response with diagnostic information
    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      sendgridConfigured: isConfigured,
      apiKeyExists,
      apiKeyLength,
      apiKeyPrefix: apiKeyExists ? process.env.SENDGRID_API_KEY!.substring(0, 5) : null,
      redactedKey,
      fromEmailExists,
      fromEmail: process.env.SENDGRID_FROM_EMAIL || 'info@ourcasts.com', // Default value
      apiKeyValid: isValid,
      environment: process.env.NODE_ENV || 'development',
      validationError,
      relevantEnvVars,
      suggestedFixes: []
    };
    
    // Add suggested fixes based on diagnostics
    if (!apiKeyExists) {
      response.suggestedFixes.push('Set the SENDGRID_API_KEY environment variable with a valid SendGrid API key');
    } else if (!isValid) {
      response.suggestedFixes.push('The SendGrid API key appears to be invalid. Please verify it in the SendGrid dashboard');
    }
    
    if (!fromEmailExists) {
      response.suggestedFixes.push('Set the SENDGRID_FROM_EMAIL environment variable with a verified sender email');
    }
    
    res.json(response);
  } catch (error: any) {
    console.error('Error checking SendGrid configuration:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      name: error.name,
      code: error.code,
      details: error.response?.body || {},
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
  }
});

// Send a test email to verify functionality
router.post('/send-test-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    console.log(`========== EMAIL DIAGNOSTICS: TEST EMAIL REQUEST ==========`);
    console.log(`Request body:`, req.body);
    console.log(`Email recipient: ${email || 'not provided'}`);
    console.log(`NODE_ENV: ${process.env.NODE_ENV}`);
    console.log(`SendGrid API key exists: ${!!process.env.SENDGRID_API_KEY}`);
    console.log(`SendGrid from email: ${process.env.SENDGRID_FROM_EMAIL || 'not set'}`);
    
    if (!email) {
      console.log(`Error: Email address is required`);
      return res.status(400).json({ success: false, error: 'Email address is required' });
    }
    
    // Verify SendGrid is configured
    if (!EmailService.isConfigured()) {
      console.log(`Error: SendGrid is not properly configured. Check environment variables.`);
      return res.status(500).json({ 
        success: false, 
        error: 'SendGrid is not properly configured. Please check your environment variables.' 
      });
    }
    
    // Validate API key
    const isValid = await EmailService.validateApiKey();
    console.log(`API key validation result: ${isValid}`);
    
    if (!isValid) {
      console.log(`Error: SendGrid API key is invalid. Check credentials.`);
      return res.status(500).json({ 
        success: false, 
        error: 'SendGrid API key is invalid. Please check your credentials.' 
      });
    }
    
    console.log(`Attempting to send test email to ${email}...`);
    
    // Create test email content
    const subject = 'OurCasts.com - Email Diagnostics Test';
    const text = 'This is a test email to verify that the email delivery system is working correctly. ' +
                 'If you received this email, the system is functioning properly.';
    const html = `
      <h1>OurCasts.com Email Test</h1>
      <p>This is a test email to verify that the email delivery system is working correctly.</p>
      <p>If you received this email, the system is functioning properly.</p>
      <p>Details:</p>
      <ul>
        <li>Timestamp: ${new Date().toISOString()}</li>
        <li>Environment: ${process.env.NODE_ENV || 'development'}</li>
      </ul>
    `;
    
    // Add timestamp for tracking in logs
    const timestamp = new Date().toISOString();
    console.log(`Test email request timestamp: ${timestamp}`);
    
    try {
      // Capture SendGrid API key info for debugging (safely)
      const apiKey = process.env.SENDGRID_API_KEY || '';
      console.log(`API key length: ${apiKey.length}`);
      console.log(`API key prefix: ${apiKey.substring(0, 3)}...`);
      console.log(`API key suffix: ...${apiKey.substring(apiKey.length - 3)}`);
      
      // Log sender email
      const fromEmail = process.env.SENDGRID_FROM_EMAIL || '';
      console.log(`From email (SENDGRID_FROM_EMAIL): ${fromEmail}`);
      
      // Attempt to send the test email with more direct error handling
      console.log('Calling EmailService.sendEmail directly...');
      const result = await EmailService.sendEmail(email, subject, text, html);
      
      console.log(`Email sending result: ${result}`);
      
      if (result) {
        console.log(`✓ Test email sent successfully to ${email}`);
        return res.json({ 
          success: true, 
          message: 'Test email sent successfully. Please check your inbox (and spam folder).',
          timestamp: timestamp
        });
      } else {
        console.log(`✗ Failed to send test email to ${email} (EmailService.sendEmail returned false)`);
        return res.status(500).json({ 
          success: false, 
          error: 'Failed to send test email. EmailService.sendEmail returned false.',
          timestamp: timestamp,
          apiKeyExists: !!process.env.SENDGRID_API_KEY,
          apiKeyLength: process.env.SENDGRID_API_KEY?.length || 0,
          fromEmailExists: !!process.env.SENDGRID_FROM_EMAIL
        });
      }
    } catch (sendError) {
      console.error(`Direct error in test email sending attempt:`, sendError);
      throw sendError; // Re-throw to be caught by outer catch
    }
  } catch (error: any) {
    console.error('Error sending test email:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    
    // Log SendGrid-specific error details if available
    if (error.response) {
      console.error('SendGrid API response:', JSON.stringify(error.response.body));
    }
    
    res.status(500).json({ 
      success: false, 
      error: error.message,
      errorType: error.name,
      details: error.response?.body || {},
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
  }
});

// Get SendGrid service status - checks if SendGrid's APIs are functioning
router.get('/sendgrid-status', async (req, res) => {
  console.log(`========== EMAIL DIAGNOSTICS: SENDGRID API STATUS CHECK ==========`);
  
  try {
    // Check if SendGrid API key is configured
    if (!process.env.SENDGRID_API_KEY) {
      console.log('SendGrid API key is not configured');
      return res.status(500).json({ 
        success: false, 
        error: 'SendGrid API key is not configured',
        timestamp: new Date().toISOString()
      });
    }
    
    console.log('SendGrid API key is configured, length:', process.env.SENDGRID_API_KEY.length);
    console.log('API key prefix:', process.env.SENDGRID_API_KEY.substring(0, 5));
    
    // Set the API key for this request
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    
    // We'll simulate a request with sandbox mode enabled so no actual email is sent
    const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'info@ourcasts.com';
    console.log(`Using sender email: ${fromEmail}`);
    
    const msg = {
      to: 'test@example.com',
      from: fromEmail,
      subject: 'API Status Check',
      text: 'This is just a test to check API status',
      mail_settings: {
        sandbox_mode: {
          enable: true // Ensures no actual email is sent
        }
      }
    };
    
    console.log('Sending test request to SendGrid API...');
    const response = await sgMail.send(msg);
    console.log('SendGrid status check response:', JSON.stringify(response));
    
    // Test successful - API is working
    const responseData = {
      success: true,
      timestamp: new Date().toISOString(),
      status: 'online',
      statusCode: response[0]?.statusCode || 'unknown',
      message: 'SendGrid API is functioning properly',
      headers: response[0]?.headers || {},
      environment: process.env.NODE_ENV || 'development',
      fromEmail,
      apiKeyLength: process.env.SENDGRID_API_KEY.length,
      apiKeyPrefix: process.env.SENDGRID_API_KEY.substring(0, 5)
    };
    
    console.log('SendGrid API status check successful:', responseData.status);
    res.json(responseData);
    
  } catch (error: any) {
    console.error('Error checking SendGrid status:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    
    // Format detailed error response
    const errorResponse = {
      success: false,
      timestamp: new Date().toISOString(),
      status: 'offline',
      error: error.message || 'Unknown error',
      name: error.name,
      code: error.code,
      details: null as any,
      suggestions: [] as string[]
    };
    
    // Extract SendGrid-specific error details if available
    if (error.response) {
      console.error('SendGrid API error response:', JSON.stringify(error.response.body));
      errorResponse.details = error.response.body;
      
      // Add suggestions based on error type
      if (error.code === 401 || error.response.statusCode === 401) {
        errorResponse.suggestions.push('The SendGrid API key appears to be invalid or has been revoked. Please check your API key in the SendGrid dashboard.');
      } else if (error.code === 403 || error.response.statusCode === 403) {
        errorResponse.suggestions.push('Your SendGrid account does not have permission to use this feature. Please check your account permissions.');
      } else if (error.message.includes('from')) {
        errorResponse.suggestions.push('The sender email address appears to be invalid or not verified. Verify your sender in the SendGrid dashboard.');
      }
    }
    
    // Add general fallback suggestion
    if (errorResponse.suggestions.length === 0) {
      errorResponse.suggestions.push('Please verify your SendGrid configuration and ensure your account is active.');
    }
    
    res.status(500).json(errorResponse);
  }
});

export default router;