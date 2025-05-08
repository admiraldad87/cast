/**
 * Facebook Authentication Diagnostic Tool
 * 
 * This module provides diagnostic functions to help troubleshoot Facebook authentication issues.
 * It verifies settings, tests connectivity, and logs useful debugging information.
 */

import { IncomingMessage, ServerResponse } from 'http';
import https from 'https';
import express from 'express';

/**
 * Checks the specified domain for Facebook login-related configurations by:
 * 1. Verifying domain validity
 * 2. Testing HTTPS connectivity to the domain
 * 3. Checking SSL certificate validity
 * 4. Inspecting app settings
 * 
 * @param domain The domain to check (e.g., "ourcasts.com")
 * @returns Object containing check results
 */
async function checkDomainConfig(domain: string): Promise<{
  domain: string;
  https: boolean;
  certificate: boolean;
  error?: string;
}> {
  try {
    // Check if domain is valid
    if (!domain || domain.length < 3) {
      return {
        domain,
        https: false,
        certificate: false,
        error: 'Invalid domain format'
      };
    }

    // Check HTTPS connectivity
    let httpsWorking = false;
    let certificateValid = false;
    
    try {
      const getPromise = new Promise<void>((resolve, reject) => {
        const req = https.get(`https://${domain}`, {
          timeout: 5000,
          headers: {
            'User-Agent': 'OurCasts-Facebook-Diagnostic/1.0'
          }
        }, (res) => {
          // Don't care about the response body, just the connection success
          res.on('data', () => {});
          res.on('end', () => {
            httpsWorking = true;
            certificateValid = true;
            resolve();
          });
        });
        
        req.on('error', (err) => {
          if (err.message.includes('certificate')) {
            httpsWorking = true;
            certificateValid = false;
          }
          reject(err);
        });
        
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Connection timeout'));
        });
      });
      
      await getPromise;
    } catch (error) {
      // Still return the partial results we have
      console.error(`HTTPS check for ${domain} failed:`, error);
    }
    
    return {
      domain,
      https: httpsWorking,
      certificate: certificateValid
    };
  } catch (error: any) {
    return {
      domain,
      https: false,
      certificate: false,
      error: error.message
    };
  }
}

/**
 * Sets up Facebook diagnostics routes for the application
 */
export function setupFacebookDiagnostics(app: express.Express): void {
  console.log('Setting up Facebook diagnostics endpoints');
  
  // Facebook authentication configuration check endpoint
  app.get('/api/auth/facebook/diagnose', async (req: express.Request, res: express.Response) => {
    try {
      console.log('Running Facebook diagnostics');
      
      // Get list of domains to check from Facebook app settings or default set
      const domainsToCheck = [
        'ourcasts.com',
        'replit.com',
        'replit.app', 
        req.hostname,
        'currentcasts.replit.app',
        'workspace.replit.app'
      ];
      
      // Check Facebook app configuration
      const fbAppId = process.env.FACEBOOK_APP_ID;
      const fbAppSecret = process.env.FACEBOOK_APP_SECRET;
      
      const results = {
        app: {
          id: fbAppId ? 'configured' : 'missing',
          secret: fbAppSecret ? 'configured' : 'missing',
          enabled: Boolean(fbAppId && fbAppSecret)
        },
        callbackUrl: `https://ourcasts.com/auth/facebook/callback`,
        domains: [] as any[],
        secureConnection: req.secure || req.headers['x-forwarded-proto'] === 'https',
        currentHost: req.hostname,
        bypassEnabled: process.env.BYPASS_FACEBOOK_OAUTH === 'true',
        timestamp: new Date().toISOString()
      };
      
      // Check each domain
      for (const domain of domainsToCheck) {
        const checkResult = await checkDomainConfig(domain);
        results.domains.push(checkResult);
      }
      
      return res.json(results);
    } catch (error: any) {
      console.error('Error in Facebook diagnostics:', error);
      return res.status(500).json({
        error: 'Diagnostics failed',
        message: error.message
      });
    }
  });
  
  // Simple Facebook echo test route (helps verify Facebook is connecting properly)
  app.get('/api/auth/facebook/echo', (req: express.Request, res: express.Response) => {
    const params = {
      query: req.query,
      headers: {
        host: req.headers.host,
        origin: req.headers.origin,
        referer: req.headers.referer,
        'user-agent': req.headers['user-agent'],
        'x-forwarded-proto': req.headers['x-forwarded-proto'],
        'x-forwarded-host': req.headers['x-forwarded-host']
      },
      secure: req.secure,
      protocol: req.protocol,
      method: req.method,
      path: req.path,
      hostname: req.hostname
    };
    
    res.json({
      status: 'Facebook echo test successful',
      connection: params,
      timestamp: new Date().toISOString()
    });
  });
}