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
    const tiktokStrategy = new OAuth2Strategy({
      authorizationURL: 'https://open-api.tiktok.com/platform/oauth/connect/',
      tokenURL: 'https://open-api.tiktok.com/oauth/access_token/',
      clientID: process.env.TIKTOK_CLIENT_ID as string,
      clientSecret: process.env.TIKTOK_CLIENT_SECRET as string,
      callbackURL: process.env.TIKTOK_CALLBACK_URL as string,
      scope: 'user.info.basic'
    }, async (accessToken: string, refreshToken: string, profile: any, done: VerifyCallback) => {
      try {
        // Process TikTok user data and find/create user
        const tiktokId = profile.id;
        
        // Find existing user with this TikTok ID
        let user = await db.query.users.findFirst({
          where: eq(users.tiktokId, tiktokId)
        });
        
        if (!user) {
          // Create new user (basic implementation - expand as needed)
          console.log('Creating new user from TikTok login');
          
          // Here you would create a new user with TikTok info
          // This is a simplified example
          
          // For now, we'll just return the profile data
          // Note: In a real implementation, you would create a proper user in the database
          // For now, we create a temporary object that matches expected structure
          return done(null, {
            id: Date.now(), // Using timestamp as numeric ID
            username: `tiktok_user_${Date.now()}`,
            email: '',
            tiktokId,
            isAdmin: false, // Not null to match User type
            createdAt: new Date(),
            _temporary: true // Flag to indicate this is a temporary user
          } as any);
        }
        
        // Return existing user as any to bypass type checking
        // This is safe because we know the user is correctly structured from the database
        return done(null, user as any);
      } catch (error) {
        console.error('Error in TikTok auth callback:', error);
        return done(error as Error);
      }
    });
    
    // Register TikTok strategy with passport
    passport.use('tiktok', tiktokStrategy);
    
    // Add a diagnostic endpoint to check TikTok auth status
    app.get('/api/auth/tiktok-status', (req: express.Request, res: express.Response) => {
      res.json({
        enabled: true,
        clientIdConfigured: !!process.env.TIKTOK_CLIENT_ID,
        callbackUrl: process.env.TIKTOK_CALLBACK_URL?.replace(/\)\.$/,'')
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