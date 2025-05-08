/**
 * Facebook URL Debugging Tool
 * 
 * This module helps diagnose issues with Facebook authentication URLs
 * by analyzing encrypted query strings and callback URL mismatches.
 */

import express from 'express';
import fetch from 'node-fetch';
import { URL } from 'url';

interface FacebookDebugResponse {
  input_string: string;
  error?: {
    code: number;
    message: string;
  };
  data?: any;
}

/**
 * Extracts and analyzes parameters from Facebook's OAuth URL
 */
export function setupFacebookUrlDebug(app: express.Express): void {
  // Endpoint to check Facebook callback URLs
  app.get('/api/debug/facebook/url', async (req, res) => {
    const { url } = req.query;
    
    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        error: 'Missing URL parameter',
        message: 'Please provide a Facebook OAuth URL to analyze'
      });
    }
    
    try {
      const parsedUrl = new URL(url);
      const encryptedString = parsedUrl.searchParams.get('encrypted_query_string');
      
      // Collect information about this URL
      const result = {
        original_url: url,
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname,
        parameters: Object.fromEntries(parsedUrl.searchParams),
        has_encrypted_string: !!encryptedString,
        app_settings: {
          facebook_app_id: process.env.FACEBOOK_APP_ID,
          registered_callback_domains: [
            process.env.FACEBOOK_AUTH_DOMAIN || 'ourcasts.com',
            req.hostname,
            'replit.app',
            'replit.dev',
            'replit.com'
          ],
          current_callback_url: `https://${req.hostname}/auth/facebook/callback`
        }
      };
      
      if (!encryptedString) {
        return res.json({
          ...result,
          analysis: 'This URL does not contain an encrypted query string, which is required for Facebook OAuth.'
        });
      }
      
      // Attempt to gather more debug information
      res.json({
        ...result,
        encrypted_string: encryptedString,
        analysis: `The URL contains an encrypted query string which is typical for Facebook OAuth. 
        Make sure the callback URL (${result.app_settings.current_callback_url}) is registered in your Facebook App settings.
        For live environments, the domain must be verified and the callback URL must use HTTPS.`,
        recommendations: [
          'Verify that your Facebook App ID and Secret are correct',
          'Make sure the callback domain is registered in Facebook App settings',
          'For production use, verify your domain in Facebook Developer settings',
          'Check that your app has "Public" status in Facebook App settings',
          'Ensure your app has the necessary permissions configured (email, etc.)'
        ]
      });
    } catch (error) {
      res.status(400).json({
        error: 'Invalid URL',
        message: 'The provided URL could not be parsed',
        details: String(error)
      });
    }
  });
  
  // Endpoint to check if app can reach Facebook's servers
  app.get('/api/debug/facebook/connectivity', async (req, res) => {
    try {
      // Try to reach Facebook Graph API
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const graphResponse = await fetch('https://graph.facebook.com/v17.0/app', {
        headers: {
          'User-Agent': 'OurCasts-Connectivity-Test/1.0'
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      // Try to reach Facebook login page
      const loginController = new AbortController();
      const loginTimeoutId = setTimeout(() => loginController.abort(), 5000);
      
      const loginResponse = await fetch('https://www.facebook.com/v17.0/dialog/oauth', {
        headers: {
          'User-Agent': 'OurCasts-Connectivity-Test/1.0'
        },
        signal: loginController.signal
      });
      
      clearTimeout(loginTimeoutId);
      
      res.json({
        can_reach_facebook: true,
        graph_api_status: graphResponse.status,
        login_page_status: loginResponse.status,
        app_settings: {
          facebook_app_id: process.env.FACEBOOK_APP_ID ? 'configured' : 'missing',
          facebook_app_secret: process.env.FACEBOOK_APP_SECRET ? 'configured' : 'missing'
        },
        server_info: {
          environment: process.env.NODE_ENV || 'development',
          hostname: req.hostname,
          https: req.secure || req.headers['x-forwarded-proto'] === 'https'
        }
      });
    } catch (error) {
      res.status(500).json({
        can_reach_facebook: false,
        error: String(error),
        recommendations: [
          'Check network connectivity to Facebook servers',
          'Verify that outbound connections to Facebook are not blocked',
          'Check for any firewall or proxy settings that might impact connections'
        ]
      });
    }
  });
  
  // Endpoint to analyze and debug Facebook's encrypted query string
  app.get('/api/debug/facebook/encrypted-string', async (req, res) => {
    const { url } = req.query;
    
    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        error: 'Missing URL parameter',
        message: 'Please provide a Facebook redirect URL containing an encrypted_query_string parameter'
      });
    }
    
    try {
      const parsedUrl = new URL(url);
      const encryptedString = parsedUrl.searchParams.get('encrypted_query_string');
      
      if (!encryptedString) {
        return res.status(400).json({
          error: 'No encrypted string found',
          message: 'The URL does not contain an encrypted_query_string parameter',
          url: url
        });
      }
      
      // Information about the encrypted string
      const result = {
        original_url: url,
        encrypted_string: encryptedString,
        string_length: encryptedString.length,
        appears_valid: encryptedString.length > 20 && /^[A-Za-z0-9+/=_-]+$/.test(encryptedString),
        facebook_credentials_configured: !!(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
        production_fix_applied: true,
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname,
        action_needed: [
          "The encrypted query string handling has been improved in the application.",
          "Make sure your Facebook App settings include all the domains listed in the recommended settings.",
          "The app now properly handles encrypted strings from Facebook's OAuth flow."
        ]
      };
      
      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: 'Invalid URL',
        message: 'The provided URL could not be parsed',
        details: String(error)
      });
    }
  });
  
  // Endpoint to provide information about the current app configuration
  app.get('/api/debug/facebook/config', (req, res) => {
    const callbackUrls = [
      `https://${req.hostname}/auth/facebook/callback`, // Current host
      'https://ourcasts.com/auth/facebook/callback', // Main domain
      `https://${process.env.REPL_SLUG}.replit.app/auth/facebook/callback`, // Replit app domain
      `https://${process.env.REPL_ID}-00-${process.env.REPLIT_USER_NAME}.replit.dev/auth/facebook/callback` // Replit dev domain
    ];
    
    res.json({
      environment: process.env.NODE_ENV || 'development',
      facebook_app_configured: !!(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
      app_settings: {
        bypass_enabled: process.env.BYPASS_FACEBOOK_OAUTH === 'true',
        facebook_auth_domain: process.env.FACEBOOK_AUTH_DOMAIN || 'ourcasts.com',
        dynamic_callback_enabled: true
      },
      server_info: {
        protocol: req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http',
        hostname: req.hostname,
        headers: {
          host: req.headers.host,
          forwarded_proto: req.headers['x-forwarded-proto']
        }
      },
      possible_callback_urls: callbackUrls,
      recommended_facebook_settings: {
        app_domains: [
          'ourcasts.com',
          'replit.app',
          'replit.dev',
          'replit.com',
          req.hostname.split(':')[0] // Remove port if present
        ],
        privacy_policy_url: 'https://ourcasts.com/privacy-policy',
        site_url: 'https://ourcasts.com',
        authorized_redirect_urls: callbackUrls
      }
    });
  });
  
  console.log('Facebook URL debug endpoints configured');
}