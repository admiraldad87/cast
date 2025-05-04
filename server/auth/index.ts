/**
 * Authentication module index
 * 
 * This module sets up all authentication strategies and provides
 * a clean interface for initializing authentication in the application.
 */

import passport from 'passport';
import express from 'express';
import { setupTikTokAuth } from './tiktok-conditional';

export async function setupAuthentication(app: express.Express) {
  // Initialize passport
  app.use(passport.initialize());

  // Setup TikTok authentication (only if configuration is available)
  const tiktokConfigured = await setupTikTokAuth(app);

  // Setup TikTok auth routes
  if (tiktokConfigured) {
    // TikTok login route
    app.get('/api/auth/tiktok', passport.authenticate('tiktok'));

    // TikTok callback route
    app.get('/api/auth/tiktok/callback', 
      passport.authenticate('tiktok', { 
        failureRedirect: '/login',
        session: false
      }),
      (req: express.Request, res: express.Response) => {
        // Handle successful authentication
        const user = req.user;

        // Create session or token here

        // Redirect to app
        res.redirect('/');
      }
    );
  } else {
    // Add dummy routes for TikTok auth to prevent 404 errors
    app.get('/api/auth/tiktok', (req: express.Request, res: express.Response) => {
      res.status(503).json({
        error: 'TikTok authentication is not configured',
        message: 'Please configure TIKTOK_CLIENT_ID, TIKTOK_CLIENT_SECRET, and TIKTOK_CALLBACK_URL environment variables'
      });
    });

    app.get('/api/auth/tiktok/callback', (req: express.Request, res: express.Response) => {
      res.status(503).json({
        error: 'TikTok authentication is not configured',
        message: 'Please configure TIKTOK_CLIENT_ID, TIKTOK_CLIENT_SECRET, and TIKTOK_CALLBACK_URL environment variables'
      });
    });
  }

  // Authentication status endpoint
  app.get('/api/auth/status', (req: express.Request, res: express.Response) => {
    res.json({
      services: {
        google: {
          configured: googleConfigured,
          enabled: googleConfigured,
          loginUrl: '/auth/google'
        },
        tiktok: {
          configured: tiktokConfigured,
          enabled: tiktokConfigured,
          loginUrl: '/api/auth/tiktok'
        }
      },
      version: '1.0.0'
    });
  });

  return {
    tiktokConfigured
  };
}