/**
 * Facebook Authentication Module
 * 
 * This module implements Facebook authentication for the application
 * using the Passport Facebook strategy.
 */

import passport from 'passport';
import express from 'express';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { randomBytes } from 'crypto';
import { db } from '@db';
import { users } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';
import { crypto } from '../auth';
import jwt from 'jsonwebtoken';
import { SessionData } from 'express-session';
import { setupFacebookDiagnostics } from './facebook-diagnostic';
import { setupFacebookProductionAuth } from './facebook-production';

// Extend SessionData to include our redirect URL
declare module 'express-session' {
  interface SessionData {
    redirectUrl?: string;
  }
}

// JWT secret for token generation
const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'facebook-auth-secret';

export async function setupFacebookAuth(app: express.Express): Promise<boolean> {
  // Check if Facebook authentication is configured
  const hasFacebookConfig = Boolean(
    process.env.FACEBOOK_APP_ID && 
    process.env.FACEBOOK_APP_SECRET
  );

  if (!hasFacebookConfig) {
    console.log('Facebook authentication credentials not found - Facebook auth disabled');
    return false;
  }

  try {
    console.log('Setting up Facebook authentication with available credentials');
    
    // Always use a fully qualified HTTPS callback URL for Facebook
    // This is crucial as Facebook requires secure connections
    const productionDomain = 'ourcasts.com';
    const callbackURL = `https://${productionDomain}/auth/facebook/callback`;
    
    // For local development, we'll rely on our bypass mechanism
    // so the actual callback URL isn't as important
    
    console.log(`Facebook Auth: Using callback URL: ${callbackURL}`);
    
    // Configure Facebook strategy
    passport.use(new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID!,
      clientSecret: process.env.FACEBOOK_APP_SECRET!,
      callbackURL,
      profileFields: ['id', 'displayName', 'email', 'photos']
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        console.log('Facebook authentication successful, profile:', profile);
        
        // Check if the user already exists by Facebook ID
        const [existingUserByFacebookId] = await db
          .select()
          .from(users)
          .where(eq(users.facebookId, profile.id))
          .limit(1);
          
        if (existingUserByFacebookId) {
          // User exists, update their Facebook information
          const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
          
          await db
            .update(users)
            .set({
              facebookProfileUrl: profilePicture,
              avatarUrl: existingUserByFacebookId.avatarUrl || profilePicture
            })
            .where(eq(users.id, existingUserByFacebookId.id));
            
          const [updatedUser] = await db
            .select()
            .from(users)
            .where(eq(users.id, existingUserByFacebookId.id))
            .limit(1);
            
          return done(null, {
            id: updatedUser.id,
            username: updatedUser.username,
            email: updatedUser.email,
            isAdmin: updatedUser.isAdmin || false,
            avatarUrl: updatedUser.avatarUrl,
            emailVerified: updatedUser.emailVerified,
            facebookId: updatedUser.facebookId,
            facebookProfileUrl: updatedUser.facebookProfileUrl
          });
        }
        
        // Check if user exists with the same email
        if (profile.emails && profile.emails[0]?.value) {
          const [existingUserByEmail] = await db
            .select()
            .from(users)
            .where(eq(users.email, profile.emails[0].value))
            .limit(1);
            
          if (existingUserByEmail) {
            // Link Facebook account to existing user
            const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
            
            await db
              .update(users)
              .set({
                facebookId: profile.id,
                facebookProfileUrl: profilePicture,
                avatarUrl: existingUserByEmail.avatarUrl || profilePicture,
                emailVerified: true // Auto-verify email for Facebook accounts
              })
              .where(eq(users.id, existingUserByEmail.id));
              
            const [updatedUser] = await db
              .select()
              .from(users)
              .where(eq(users.id, existingUserByEmail.id))
              .limit(1);
              
            return done(null, {
              id: updatedUser.id,
              username: updatedUser.username,
              email: updatedUser.email,
              isAdmin: updatedUser.isAdmin || false,
              avatarUrl: updatedUser.avatarUrl,
              emailVerified: updatedUser.emailVerified,
              facebookId: updatedUser.facebookId,
              facebookProfileUrl: updatedUser.facebookProfileUrl
            });
          }
        }
        
        // Create a new user if they don't exist
        // Use displayName as username if available, or use unique Facebook ID
        let username = profile.displayName?.replace(/\s+/g, '') || '';
        if (profile.emails && profile.emails[0]?.value) {
          username = profile.emails[0].value.split('@')[0];
        }
        
        // Make sure username is unique by adding Facebook ID
        username = `${username}_fb${profile.id.substring(0, 6)}`;
        
        // Generate a random password for the new user
        const generatedPassword = randomBytes(16).toString('hex');
        const hashedPassword = await crypto.hash(generatedPassword);
        
        const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
        
        const [newUser] = await db
          .insert(users)
          .values({
            username,
            password: hashedPassword,
            email: profile.emails?.[0]?.value || `${username}@facebook.placeholder.com`,
            facebookId: profile.id,
            facebookProfileUrl: profilePicture,
            avatarUrl: profilePicture,
            emailVerified: true // Auto-verify for Facebook logins
          })
          .returning();
          
        return done(null, {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          isAdmin: newUser.isAdmin || false,
          avatarUrl: newUser.avatarUrl,
          emailVerified: newUser.emailVerified,
          facebookId: newUser.facebookId,
          facebookProfileUrl: newUser.facebookProfileUrl
        });
      } catch (err) {
        console.error('Facebook authentication error:', err);
        return done(err);
      }
    }));

    // Configure Facebook auth routes
    
    // Main Facebook login route
    app.get('/auth/facebook', (req, res, next) => {
      // Detect if we're in development mode - this helps bypass the domain validation issues
      if (process.env.NODE_ENV !== 'production' && process.env.BYPASS_FACEBOOK_OAUTH === 'true') {
        console.log('Facebook Auth: Using development bypass mode');
        // In development, we'll bypass the OAuth flow and use a direct authentication method
        // This mock approach will create a "mocked" successful Facebook authentication
        const mockFacebookId = 'dev_fb_12345';
        const mockFacebookProfile = {
          id: mockFacebookId,
          displayName: 'Development User',
          emails: [{ value: 'dev-user@example.com' }],
          photos: [{ value: 'https://via.placeholder.com/150' }]
        };
        
        // Try to find if a user with this Facebook ID already exists
        db.select()
          .from(users)
          .where(sql`facebook_id = ${mockFacebookId}`)
          .limit(1)
          .then(async (existingUsers) => {
            try {
              let user;
              
              // Create a user if one doesn't exist already
              if (existingUsers.length === 0) {
                console.log('Facebook Auth: Creating mock development user');
                
                const hashedPassword = await crypto.hash('devpassword123');
                
                // Use raw SQL to avoid TypeScript errors with missing columns
                const result = await db.execute(sql`
                  INSERT INTO users 
                  (username, email, password, facebook_id, facebook_profile_url, avatar_url, email_verified) 
                  VALUES 
                  ('devuser_fb', 'dev-user@example.com', ${hashedPassword}, ${mockFacebookId}, 
                  'https://via.placeholder.com/150', 'https://via.placeholder.com/150', true)
                  RETURNING *
                `);
                
                user = result.rows?.[0];
              } else {
                user = existingUsers[0];
              }
              
              // Log in the user
              req.login(user, (err) => {
                if (err) {
                  console.error('Facebook Auth: Dev mode login error:', err);
                  return next(err);
                }
                
                // Redirect to success page
                const redirectUrl = req.session.redirectUrl || '/';
                delete req.session.redirectUrl;
                res.redirect(redirectUrl);
              });
            } catch (error) {
              console.error('Facebook Auth: Dev mode error:', error);
              res.redirect('/login?error=dev-facebook-auth-failed');
            }
          })
          .catch(error => {
            console.error('Facebook Auth: Dev mode database error:', error);
            res.redirect('/login?error=dev-facebook-db-error');
          });
      } else {
        // In production, use the normal Facebook authentication flow
        passport.authenticate('facebook', { 
          scope: ['email'] 
        })(req, res, next);
      }
    });

    // Facebook callback route
    app.get('/auth/facebook/callback', 
      passport.authenticate('facebook', { 
        failureRedirect: '/login?error=facebook-auth-failed',
        session: true
      }),
      (req, res) => {
        // Handle successful authentication
        console.log('Facebook authentication successful, redirecting user');
        
        // Check if there was a redirect URL stored in the session
        const redirectUrl = req.session.redirectUrl || '/';
        delete req.session.redirectUrl;
        
        // Redirect to the original URL or home page
        res.redirect(redirectUrl);
      }
    );

    // Facebook auth status endpoint
    app.get('/api/auth/facebook/status', (req, res) => {
      if (!req.isAuthenticated()) {
        return res.json({ 
          authenticated: false,
          facebookConnected: false
        });
      }
      
      const user = req.user as Express.User;
      return res.json({
        authenticated: true,
        facebookConnected: !!user.facebookId,
        facebookProfileUrl: user.facebookProfileUrl || null
      });
    });
    
    // Set up diagnostic endpoints to help troubleshoot Facebook auth issues
    setupFacebookDiagnostics(app);

    return true;
  } catch (error) {
    console.error('Error setting up Facebook authentication:', error);
    return false;
  }
}