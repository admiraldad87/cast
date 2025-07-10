/**
 * Conditional TikTok authentication module
 * 
 * This module provides TikTok authentication that only activates if the
 * required environment variables are set. This allows the application to
 * run even without TikTok credentials configured.
 */

import passport from 'passport';
import { Strategy as OAuth2Strategy, VerifyCallback } from 'passport-oauth2';
import { db } from '../../db';
import { users, type User } from '../../db/schema';
import { eq } from 'drizzle-orm';
import express from 'express';

// Define a TikTok profile interface
interface TikTokProfile {
  id: string;
  displayName?: string;
  username?: string;
  photos?: { value: string }[];
  [key: string]: any;
}

export async function setupTikTokAuth(app: express.Application) {
  // Check if required TikTok environment variables are available
  const hasTikTokConfig = process.env.TIKTOK_CLIENT_ID && 
                          process.env.TIKTOK_CLIENT_SECRET && 
                          process.env.TIKTOK_CALLBACK_URL;
  
  if (!hasTikTokConfig) {
    console.log('TikTok authentication disabled: missing environment variables');
    
    // Add a diagnostic endpoint to check TikTok auth status
    app.get('/api/auth/tiktok-status', (req: express.Request, res: express.Response) => {
      res.json({
        enabled: false,
        reason: 'Missing required environment variables',
        requiredVariables: [
          { name: 'TIKTOK_CLIENT_ID', present: !!process.env.TIKTOK_CLIENT_ID },
          { name: 'TIKTOK_CLIENT_SECRET', present: !!process.env.TIKTOK_CLIENT_SECRET },
          { name: 'TIKTOK_CALLBACK_URL', present: !!process.env.TIKTOK_CALLBACK_URL }
        ]
      });
    });
    
    return false;
  }
  
  // All required variables are available, set up TikTok authentication
  try {
    // Get the callback URL and clean it up (remove trailing ).)
    const callbackURL = process.env.TIKTOK_CALLBACK_URL?.replace(/\)\.?$/, '') || 'https://ourcasts.com/api/auth/tiktok/callback';
    
    console.log('🔍 TIKTOK STRATEGY SETUP DEBUG');
    console.log('TikTok Strategy: Client ID:', process.env.TIKTOK_CLIENT_ID ? 'Present' : 'MISSING');
    console.log('TikTok Strategy: Client Secret:', process.env.TIKTOK_CLIENT_SECRET ? 'Present' : 'MISSING');
    console.log('TikTok Strategy: Callback URL:', callbackURL);
    console.log('TikTok Strategy: Scope:', 'user.info.basic');
    
    // Create custom TikTok strategy that uses client_key instead of client_id
    const tiktokStrategy = new OAuth2Strategy({
      authorizationURL: 'https://www.tiktok.com/auth/authorize/',
      tokenURL: 'https://open-api.tiktok.com/oauth/access_token/',
      clientID: process.env.TIKTOK_CLIENT_ID as string,
      clientSecret: process.env.TIKTOK_CLIENT_SECRET as string,
      callbackURL: callbackURL,
      scope: 'user.info.basic'
    }, async (accessToken: string, refreshToken: string, profile: any, done: VerifyCallback) => {
      try {
        console.log('🔍 TIKTOK VERIFY CALLBACK DEBUG');
        console.log('TikTok Auth: Access token received:', !!accessToken);
        console.log('TikTok Auth: Refresh token received:', !!refreshToken);
        console.log('TikTok Auth: Profile received:', !!profile);
        console.log('TikTok Auth: Profile ID:', profile?.id);
        console.log('TikTok Auth: Profile displayName:', profile?.displayName);
        console.log('TikTok Auth: Profile username:', profile?.username);
        console.log('TikTok Auth: Full profile object:', JSON.stringify(profile, null, 2));
        
        // Use the social integration system instead of direct user creation
        const { handleSocialAuthCallback } = await import('./social-integration');
        
        // Use the social integration handler
        const result = await handleSocialAuthCallback(profile, 'tiktok', done);
        
        console.log('TikTok Auth: Social integration result:', result);
        
        // The social integration handler will call done() internally
        // so we don't need to call it here
        
      } catch (error) {
        console.error('🚨 Error in TikTok auth callback:', error);
        console.error('🚨 Error type:', typeof error);
        console.error('🚨 Error message:', error.message);
        console.error('🚨 Error stack:', error.stack);
        return done(error as Error);
      }
    });
    
    // Override the getOAuthAuthorizationUrl method to use client_key instead of client_id
    const originalGetOAuthAuthorizationUrl = tiktokStrategy.getOAuthAuthorizationUrl;
    tiktokStrategy.getOAuthAuthorizationUrl = function(params: any) {
      // Call original method to get the URL
      const url = originalGetOAuthAuthorizationUrl.call(this, params);
      
      // Replace client_id with client_key for TikTok's non-standard OAuth
      const correctedUrl = url.replace('client_id=', 'client_key=');
      
      console.log('🔍 TIKTOK URL TRANSFORMATION DEBUG');
      console.log('Original OAuth URL:', url);
      console.log('Corrected TikTok URL:', correctedUrl);
      
      return correctedUrl;
    };

    // Override the getOAuthAccessToken method to use client_key in token exchange
    const originalGetOAuthAccessToken = tiktokStrategy.getOAuthAccessToken;
    tiktokStrategy.getOAuthAccessToken = function(code: string, params: any, callback: any) {
      // Modify params to use client_key instead of client_id
      const tiktokParams = {
        client_key: this._oauth2._clientId,  // Use client_key instead of client_id
        client_secret: this._oauth2._clientSecret,
        grant_type: 'authorization_code',
        code: code
        // Don't include redirect_uri as TikTok doesn't want it in token exchange
      };
      
      console.log('🔍 TIKTOK TOKEN EXCHANGE DEBUG');
      console.log('Original params:', params);
      console.log('TikTok-compatible params:', tiktokParams);
      
      // Use the modified params
      originalGetOAuthAccessToken.call(this, code, tiktokParams, callback);
    };

    // Register TikTok strategy with passport
    passport.use('tiktok', tiktokStrategy);
    
    // Add a diagnostic endpoint to check TikTok auth status
    app.get('/api/auth/tiktok-status', (req: express.Request, res: express.Response) => {
      res.json({
        enabled: true,
        clientIdConfigured: !!process.env.TIKTOK_CLIENT_ID,
        callbackUrl: callbackURL,
        authorizationURL: 'https://www.tiktok.com/auth/authorize/',
        tokenURL: 'https://open-api.tiktok.com/oauth/access_token/',
        scope: 'user.info.basic',
        usesClientKey: true,
        clientKeyParam: 'client_key'
      });
    });
    
    console.log('TikTok authentication successfully configured');
    return true;
  } catch (error) {
    console.error('Failed to initialize TikTok authentication:', error);
    
    // Add error information to the diagnostic endpoint
    app.get('/api/auth/tiktok-status', (req: express.Request, res: express.Response) => {
      res.json({
        enabled: false,
        reason: 'Initialization error',
        error: (error as Error).message,
        requiredVariables: [
          { name: 'TIKTOK_CLIENT_ID', present: !!process.env.TIKTOK_CLIENT_ID },
          { name: 'TIKTOK_CLIENT_SECRET', present: !!process.env.TIKTOK_CLIENT_SECRET },
          { name: 'TIKTOK_CALLBACK_URL', present: !!process.env.TIKTOK_CALLBACK_URL }
        ]
      });
    });
    
    return false;
  }
}