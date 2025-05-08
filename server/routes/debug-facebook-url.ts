import express from 'express';

export function setupFacebookUrlDebugRoutes(app: express.Express): void {
  /**
   * Dedicated endpoint for analyzing Facebook encrypted query strings
   * 
   * This is useful for debugging Facebook OAuth issues on the live server
   * 
   * Usage: /api/debug/facebook/encrypted-string?url=<facebook-redirect-url>
   */
  app.get('/api/debug/facebook/encrypted-string', (req, res) => {
    const { url } = req.query;
    
    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        error: 'Missing URL parameter',
        usage: '/api/debug/facebook/encrypted-string?url=<facebook-redirect-url>'
      });
    }
    
    try {
      // Extract parameters from the URL
      const parsedUrl = new URL(url);
      const queryParams = Object.fromEntries(parsedUrl.searchParams);
      
      // Check for encrypted query string
      const encryptedString = parsedUrl.searchParams.get('encrypted_query_string');
      
      if (!encryptedString) {
        return res.json({
          success: false,
          url: url,
          message: 'No encrypted query string found in the URL',
          query_params: queryParams
        });
      }
      
      // Analyze the encrypted string
      const analysis = {
        url: url,
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname,
        encrypted_string: encryptedString,
        query_params: queryParams,
        success: true,
        recommendations: [
          'Verify that your app ID is correctly configured in .env',
          'Make sure you have the correct callback URL registered in Facebook App settings',
          'Confirm that ourcasts.com is in the App domains list in Facebook App settings',
          'Check that your app is in public mode (not development mode)'
        ]
      };
      
      res.json(analysis);
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: 'Failed to parse URL',
        message: error.message || 'Unknown error'
      });
    }
  });
  
  /**
   * Special endpoint for testing the callback URL configuration
   * 
   * This endpoint will tell you what URL Facebook expects for redirects
   */
  app.get('/api/debug/facebook/callback-info', (req, res) => {
    const reqHost = req.headers.host || req.hostname || 'unknown';
    const protocol = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
    
    const possibleCallbacks = [
      `https://ourcasts.com/auth/facebook/callback`,
      `${protocol}://${reqHost}/auth/facebook/callback`,
      `https://${process.env.REPL_SLUG}.replit.app/auth/facebook/callback`
    ];
    
    res.json({
      success: true,
      request_info: {
        host: reqHost,
        protocol: protocol,
        secure: !!req.secure,
        headers: {
          host: req.headers.host,
          'x-forwarded-proto': req.headers['x-forwarded-proto']
        }
      },
      callback_urls: {
        production: 'https://ourcasts.com/auth/facebook/callback',
        current_request: `${protocol}://${reqHost}/auth/facebook/callback`,
        replit_app: `https://${process.env.REPL_SLUG}.replit.app/auth/facebook/callback`,
        dynamic: true
      },
      facebook_app_settings: {
        app_id: process.env.FACEBOOK_APP_ID ? 'configured' : 'missing',
        app_secret: process.env.FACEBOOK_APP_SECRET ? 'configured' : 'missing',
        recommended_domains: [
          'ourcasts.com',
          `${reqHost}`,
          'replit.app',
          'replit.dev'
        ]
      }
    });
  });
  
  console.log('Facebook URL special debug routes configured');
}