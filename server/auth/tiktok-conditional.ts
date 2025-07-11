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
    
    // Skip Passport OAuth2Strategy completely and handle TikTok auth manually
    // TikTok requires client_key instead of client_id, which breaks standard OAuth2Strategy
    
    // Add TikTok authentication routes with manual URL generation
    app.get('/api/auth/tiktok', (req: express.Request, res: express.Response) => {
      console.log('🔍 TIKTOK AUTH INITIATION DEBUG');
      console.log('TikTok Auth: Request received at /api/auth/tiktok');
      console.log('TikTok Auth: Session ID:', req.sessionID);
      console.log('TikTok Auth: User agent:', req.get('User-Agent'));
      console.log('TikTok Auth: Referer:', req.get('Referer'));
      
      // Build TikTok authorization URL manually using client_key instead of client_id
      const authParams = new URLSearchParams({
        response_type: 'code',
        client_key: process.env.TIKTOK_CLIENT_ID as string,  // Use client_key not client_id
        redirect_uri: callbackURL,
        scope: 'user.info.basic',
        state: req.sessionID  // Use session ID as state for CSRF protection
      });
      
      const tiktokAuthUrl = `https://www.tiktok.com/v2/auth/authorize/?${authParams.toString()}`;
      
      console.log('🔍 TIKTOK MANUAL URL GENERATION DEBUG');
      console.log('Manual TikTok Auth URL (using v2 API):', tiktokAuthUrl);
      console.log('Auth params:', Object.fromEntries(authParams.entries()));
      
      // Store state in session for verification
      req.session.tiktokState = req.sessionID;
      
      // Redirect directly to TikTok using v2 API
      res.redirect(tiktokAuthUrl);
    });

    // Add TikTok callback route with manual token exchange
    app.get('/api/auth/tiktok/callback', async (req: express.Request, res: express.Response) => {
      const { code, state, error } = req.query;
      
      console.log('🔍 TIKTOK CALLBACK DEBUG');
      console.log('TikTok Callback: Code received:', !!code);
      console.log('TikTok Callback: State received:', state);
      console.log('TikTok Callback: Error received:', error);
      console.log('TikTok Callback: Session state:', req.session.tiktokState);
      
      if (error) {
        console.error('🚨 TikTok OAuth Error:', error);
        return res.redirect('/tiktok-integration?error=oauth_error');
      }
      
      if (!code) {
        console.error('🚨 TikTok Callback: No authorization code received');
        return res.redirect('/tiktok-integration?error=no_code');
      }
      
      // Verify state parameter for CSRF protection
      if (state !== req.session.tiktokState) {
        console.error('🚨 TikTok Callback: State mismatch - possible CSRF attack');
        return res.redirect('/tiktok-integration?error=state_mismatch');
      }
      
      try {
        // Manual token exchange using client_key
        const tokenParams = new URLSearchParams({
          client_key: process.env.TIKTOK_CLIENT_ID as string,
          client_secret: process.env.TIKTOK_CLIENT_SECRET as string,
          grant_type: 'authorization_code',
          code: code as string
          // Note: TikTok doesn't want redirect_uri in token exchange
        });
        
        console.log('🔍 TIKTOK TOKEN EXCHANGE DEBUG');
        console.log('Token exchange params:', Object.fromEntries(tokenParams.entries()));
        
        const tokenResponse = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Cache-Control': 'no-cache'
          },
          body: tokenParams.toString()
        });
        
        const tokenData = await tokenResponse.json();
        
        console.log('🔍 TIKTOK TOKEN RESPONSE DEBUG');
        console.log('Token response status:', tokenResponse.status);
        console.log('Token response data:', tokenData);
        
        if (!tokenResponse.ok || tokenData.error) {
          console.error('🚨 TikTok Token Exchange Failed:', tokenData);
          return res.redirect('/tiktok-integration?error=token_exchange_failed');
        }
        
        if (!tokenData.access_token) {
          console.error('🚨 TikTok Token Exchange: No access token received');
          return res.redirect('/tiktok-integration?error=no_access_token');
        }
        
        // Get user profile with access token using v2 API
        const profileResponse = await fetch('https://open.tiktokapis.com/v2/user/info/', {
          headers: {
            'Authorization': `Bearer ${tokenData.access_token}`,
            'Content-Type': 'application/json'
          }
        });
        
        const profileData = await profileResponse.json();
        
        console.log('🔍 TIKTOK PROFILE DEBUG');
        console.log('Profile response status:', profileResponse.status);
        console.log('Profile data:', profileData);
        
        if (!profileResponse.ok || profileData.error) {
          console.error('🚨 TikTok Profile Fetch Failed:', profileData);
          return res.redirect('/tiktok-integration?error=profile_fetch_failed');
        }
        
        // Use the social integration system
        const { handleSocialAuthCallback } = await import('./social-integration');
        
        // Create a passport-compatible profile object
        const profile = {
          id: profileData.data?.user?.open_id || 'unknown',
          displayName: profileData.data?.user?.display_name || 'TikTok User',
          username: profileData.data?.user?.username || '',
          photos: profileData.data?.user?.avatar_url ? [{ value: profileData.data.user.avatar_url }] : [],
          provider: 'tiktok',
          _raw: JSON.stringify(profileData),
          _json: profileData
        };
        
        console.log('🔍 TIKTOK SOCIAL INTEGRATION DEBUG');
        console.log('Processed profile for social integration:', profile);
        
        // Handle the social authentication using our existing system
        await handleSocialAuthCallback(profile, 'tiktok', (error: any, user: any, info: any) => {
          if (error) {
            console.error('🚨 TikTok Social Integration Error:', error);
            return res.redirect('/tiktok-integration?error=integration_failed');
          }
          
          if (!user) {
            console.log('✅ TikTok Social Integration: Redirecting to integration page');
            return res.redirect('/tiktok-integration');
          }
          
          // User was successfully authenticated/created
          console.log('✅ TikTok Authentication Success:', user.id);
          req.login(user, (loginError) => {
            if (loginError) {
              console.error('🚨 TikTok Login Error:', loginError);
              return res.redirect('/tiktok-integration?error=login_failed');
            }
            
            return res.redirect('/dashboard?tiktok_connected=true');
          });
        });
        
      } catch (error) {
        console.error('🚨 TikTok Callback Error:', error);
        return res.redirect('/tiktok-integration?error=callback_error');
      }
    });
    
    // Add a diagnostic endpoint to check TikTok auth status
    app.get('/api/auth/tiktok-status', (req: express.Request, res: express.Response) => {
      res.json({
        enabled: true,
        clientIdConfigured: !!process.env.TIKTOK_CLIENT_ID,
        callbackUrl: callbackURL,
        authorizationURL: 'https://www.tiktok.com/v2/auth/authorize/',
        tokenURL: 'https://open.tiktokapis.com/v2/oauth/token/',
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