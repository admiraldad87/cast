/**
 * Facebook Debugging Routes
 * 
 * This module adds special routes to help debug Facebook authentication issues,
 * particularly around domain recognition and OAuth configuration.
 */

import express from 'express';
import https from 'https';

/**
 * Sets up Facebook debugging routes on the Express app
 */
export function setupFacebookDebugRoutes(app: express.Express): void {
  console.log('Setting up Facebook debugging routes');
  
  // Facebook auth echo - returns information about the request that can help diagnose issues
  app.get('/fb-debug-echo', (req, res) => {
    const requestInfo = {
      headers: {
        host: req.headers.host,
        'x-forwarded-host': req.headers['x-forwarded-host'],
        'x-forwarded-proto': req.headers['x-forwarded-proto'],
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'user-agent': req.headers['user-agent'],
        'referer': req.headers.referer,
        'origin': req.headers.origin
      },
      connection: {
        secure: req.secure,
        protocol: req.protocol,
        ip: req.ip,
        hostname: req.hostname,
        originalUrl: req.originalUrl,
        path: req.path
      },
      env: {
        nodeEnv: process.env.NODE_ENV,
        port: process.env.PORT,
        domain: process.env.DOMAIN,
        replitDomain: process.env.REPLIT_DEV_DOMAIN,
        replitDomains: process.env.REPLIT_DOMAINS
      },
      facebook: {
        appId: process.env.FACEBOOK_APP_ID ? 'configured' : 'missing',
        appSecret: process.env.FACEBOOK_APP_SECRET ? 'configured' : 'missing'
      },
      possibleRedirectUrls: [
        `https://ourcasts.com/auth/facebook/callback`,
        `https://${req.hostname}/auth/facebook/callback`,
        `${req.protocol}://${req.hostname}/auth/facebook/callback`
      ],
      recommendedDomains: [
        'ourcasts.com',
        req.hostname,
        process.env.REPLIT_DEV_DOMAIN,
        process.env.REPLIT_DOMAINS,
        'replit.app',
        'replit.com',
        'currentcasts.replit.app'
      ]
    };
    
    res.json({
      diagnosticInfo: requestInfo,
      timestamp: new Date().toISOString(),
      message: 'This information can help diagnose Facebook domain recognition issues',
      suggestions: [
        'Ensure all domains shown in recommendedDomains are added to your Facebook App\'s list of Valid OAuth Redirect URIs',
        'Ensure ourcasts.com is properly added as an App Domain in Facebook App settings',
        'Verify your Facebook App settings have "Client OAuth Login" and "Web OAuth Login" turned ON'
      ]
    });
  });
  
  // Test domain connectivity - checks if domains are accessible via HTTPS
  app.get('/fb-test-domains', async (req, res) => {
    const domainsToTest = [
      'ourcasts.com',
      req.hostname,
      process.env.REPLIT_DEV_DOMAIN || '',
      process.env.REPLIT_DOMAINS || '',
      'replit.app',
      'replit.com'
    ].filter(Boolean);
    
    const results: any[] = [];
    
    for (const domain of domainsToTest) {
      try {
        const testResult = await testDomainHttps(domain);
        results.push({
          domain,
          ...testResult
        });
      } catch (error: any) {
        results.push({
          domain,
          success: false,
          error: error?.message || 'Unknown error'
        });
      }
    }
    
    res.json({
      domainTests: results,
      timestamp: new Date().toISOString(),
      message: 'Test results for HTTPS connectivity to possible callback domains',
      suggestions: [
        'Facebook requires HTTPS for OAuth callbacks',
        'Ensure any domain used for the callback URL supports HTTPS',
        'For local development, you may need to use the bypass mechanism'
      ]
    });
  });
  
  // Helper function to test if a domain supports HTTPS
  function testDomainHttps(domain: string): Promise<{success: boolean, statusCode?: number, error?: string}> {
    return new Promise((resolve) => {
      const req = https.request({
        hostname: domain,
        port: 443,
        path: '/',
        method: 'HEAD',
        timeout: 5000
      }, (res) => {
        const statusCode = res.statusCode || 0;
        resolve({
          success: statusCode >= 200 && statusCode < 400,
          statusCode: statusCode
        });
      });
      
      req.on('error', (error: Error) => {
        resolve({
          success: false,
          error: error.message
        });
      });
      
      req.on('timeout', () => {
        req.destroy();
        resolve({
          success: false,
          error: 'Connection timeout'
        });
      });
      
      req.end();
    });
  }
  
  // Facebook callback test - simulates a simplified OAuth callback to test configurations
  app.get('/fb-debug-callback', (req, res) => {
    // This would be a real callback handling in production
    res.send(`
      <html>
        <head>
          <title>Facebook Debug Callback</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
            pre { background: #f4f4f4; padding: 20px; border-radius: 4px; overflow-x: auto; }
            .success { color: green; }
            .warning { color: orange; }
            .error { color: red; }
            h1 { border-bottom: 1px solid #eee; padding-bottom: 10px; }
          </style>
        </head>
        <body>
          <h1>Facebook Callback Debug</h1>
          <p>This page simulates a Facebook OAuth callback.</p>
          
          <h2>Request Information:</h2>
          <pre>${JSON.stringify({
            protocol: req.protocol,
            secure: req.secure,
            hostname: req.hostname,
            originalUrl: req.originalUrl,
            headers: {
              host: req.headers.host,
              'x-forwarded-host': req.headers['x-forwarded-host'],
              'x-forwarded-proto': req.headers['x-forwarded-proto']
            }
          }, null, 2)}</pre>
          
          <h2>Generated Callback URLs:</h2>
          <pre>${JSON.stringify({
            productionUrl: `https://ourcasts.com/auth/facebook/callback`,
            dynamicUrl: `${req.protocol}://${req.hostname}/auth/facebook/callback`,
            httpsUrl: `https://${req.hostname}/auth/facebook/callback`,
          }, null, 2)}</pre>
          
          <h3>Facebook App Configuration:</h3>
          <div class="${process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET ? 'success' : 'error'}">
            App ID: ${process.env.FACEBOOK_APP_ID ? 'Configured ✓' : 'Missing ✗'}<br>
            App Secret: ${process.env.FACEBOOK_APP_SECRET ? 'Configured ✓' : 'Missing ✗'}
          </div>
          
          <h3>Recommendations:</h3>
          <ul>
            <li>Add all the URLs shown above to your Facebook App's Valid OAuth Redirect URIs</li>
            <li>Add ${req.hostname} and ourcasts.com to your Facebook App Domains</li>
            <li>Ensure Client OAuth Login and Web OAuth Login are both enabled</li>
          </ul>
        </body>
      </html>
    `);
  });
}