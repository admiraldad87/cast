/**
 * Google Authentication Conditional Setup
 *
 * This module sets up Google authentication only if the required environment
 * variables are available.
 */

import passport from 'passport';
import express from 'express';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { users } from '@db/schema';
import { db } from '@db';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import { crypto } from '../auth';

export async function setupGoogleAuth(app: express.Express): Promise<boolean> {
  // Check if Google credentials are configured
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && 
    process.env.GOOGLE_CLIENT_SECRET
  );

  if (!googleConfigured) {
    console.log('Google authentication credentials not available - Google auth disabled');
    return false;
  }

  // In development mode, just set up a placeholder route that shows a message
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    console.log('Google authentication disabled in development mode - will only work in production');
    
    // Add placeholder routes that explain why Google auth is disabled in dev
    app.get('/auth/google', (req, res) => {
      res.send(`
        <html>
          <head><title>Google Auth Disabled in Development</title></head>
          <body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 2rem;">
            <h1>Google Authentication is Disabled in Development</h1>
            <p>Google login is only enabled in the production environment.</p>
            <p>For development testing, please use regular username/password login.</p>
            <p><a href="/login">Return to Login Page</a></p>
          </body>
        </html>
      `);
    });
    
    app.get('/auth/google/callback', (req, res) => {
      res.redirect('/login?msg=google-auth-dev-disabled');
    });
    
    return false;
  }

  console.log('Setting up Google authentication for production environment');

  // Use the custom domain for callbacks in production
  // This URL must be registered in Google Cloud Console as an authorized redirect URI
  const callbackURL = 'https://ourcasts.com/auth/google/callback';
  
  console.log('Using production callback URL for Google auth:', callbackURL);
  console.log('This URL must be registered in Google Cloud Console as an authorized redirect URI');
  
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    callbackURL,
    scope: ['profile', 'email']
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      console.log('Google authentication successful, profile:', profile);
      
      // Check if the user already exists by Google ID
      const [existingUserByGoogleId] = await db
        .select()
        .from(users)
        .where(eq(users.googleId, profile.id))
        .limit(1);
        
      if (existingUserByGoogleId) {
        // User exists, update their Google information
        await db
          .update(users)
          .set({
            googleProfileUrl: profile._json.picture || null,
            avatarUrl: existingUserByGoogleId.avatarUrl || profile._json.picture || null
          })
          .where(eq(users.id, existingUserByGoogleId.id));
          
        const [updatedUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, existingUserByGoogleId.id))
          .limit(1);
          
        return done(null, {
          id: updatedUser.id,
          username: updatedUser.username,
          email: updatedUser.email,
          isAdmin: updatedUser.isAdmin || false,
          avatarUrl: updatedUser.avatarUrl,
          emailVerified: updatedUser.emailVerified,
          googleId: updatedUser.googleId,
          googleProfileUrl: updatedUser.googleProfileUrl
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
          // Link Google account to existing user
          await db
            .update(users)
            .set({
              googleId: profile.id,
              googleProfileUrl: profile._json.picture || null,
              avatarUrl: existingUserByEmail.avatarUrl || profile._json.picture || null,
              emailVerified: true // Auto-verify email for Google accounts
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
            googleId: updatedUser.googleId,
            googleProfileUrl: updatedUser.googleProfileUrl
          });
        }
      }
      
      // Create a new user if they don't exist
      // Use email or part of email as username if available, or use unique Google ID
      let username = profile.displayName?.replace(/\s+/g, '') || '';
      if (profile.emails && profile.emails[0]?.value) {
        username = profile.emails[0].value.split('@')[0];
      }
      
      // Make sure username is unique by adding Google ID
      username = `${username}_g${profile.id.substring(0, 6)}`;
      
      // Generate a random password for the new user
      const generatedPassword = randomBytes(16).toString('hex');
      const hashedPassword = await crypto.hash(generatedPassword);
      
      try {
        // Define the basic properties that are guaranteed to exist in schema
        const userValues = {
          username,
          password: hashedPassword,
          email: profile.emails?.[0]?.value || `${username}@google.placeholder.com`,
          email_verified: true, // Auto-verify for Google logins
          avatar_url: profile._json.picture || null,
        };
        
        // Log user creation attempt but without sensitive information
        console.log('Creating new Google user with values:', {
          ...userValues,
          password: '[REDACTED]' // Don't log the actual password
        });
        
        // First insert the basic user with raw SQL query to ensure column names match exactly
        const createUserResult = await db.execute`
          INSERT INTO users (username, password, email, email_verified, avatar_url) 
          VALUES (${userValues.username}, ${userValues.password}, ${userValues.email}, ${userValues.email_verified}, ${userValues.avatar_url}) 
          RETURNING *
        `;
        
        if (!createUserResult || !createUserResult.rows || createUserResult.rows.length === 0) {
          throw new Error('Failed to create user - no rows returned');
        }
        
        const newUser = createUserResult.rows[0];
        console.log('Successfully created basic user with ID:', newUser.id);
        
        // Update with Google-specific info using raw SQL to ensure column names match DB exactly
        const googleUpdateResult = await db.execute`
          UPDATE users 
          SET google_id = ${profile.id}, google_profile_url = ${profile._json.picture || null} 
          WHERE id = ${newUser.id} 
          RETURNING *
        `;
        
        if (!googleUpdateResult || !googleUpdateResult.rows || googleUpdateResult.rows.length === 0) {
          console.warn('Failed to update Google fields, using basic user');
          return done(null, newUser);
        }
        
        const updatedUser = googleUpdateResult.rows[0];
        console.log('Successfully updated user with Google info, ID:', updatedUser.id);
        
        // Use the updated user for the rest of the function
        return done(null, updatedUser);
      } catch (insertError) {
        console.error('Error creating new Google user:', insertError);
        return done(new Error('Failed to create user account with Google authentication'));
      }
      
      // This part is now handled inside the try/catch block above
    } catch (err) {
      console.error('Google authentication error:', err);
      
      // Log more detailed error information for debugging SQL issues
      if (err instanceof Error) {
        console.error('Error details:', {
          message: err.message,
          stack: err.stack,
          name: err.name
        });
        
        // Log specific SQL error information if available
        if ('code' in err) {
          console.error('SQL error code:', (err as any).code);
        }
        if ('detail' in err) {
          console.error('SQL error detail:', (err as any).detail);
        }
      }
      
      // Pass a more user-friendly error to the callback
      return done(new Error('Authentication failed. Please try again or contact support.'));
    }
  }));

  // Setup Google auth routes
  app.get('/auth/google', 
    passport.authenticate('google', { 
      scope: ['profile', 'email'],
      prompt: 'select_account' // Always show account selector
    })
  );

  app.get('/auth/google/callback', 
    passport.authenticate('google', { 
      failureRedirect: '/login?error=google-auth-failed',
      session: true 
    }),
    (req, res) => {
      // Check if authentication was successful
      if (!req.user) {
        console.error('Google auth callback: Authentication successful but no user object');
        return res.redirect('/login?error=missing-user');
      }
      
      // Get the JWT sign function from JWT auth
      const jwt = require('jsonwebtoken');
      const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fishing-app-jwt-secret';
      
      // Create a JWT token with the user information
      const token = jwt.sign({ 
        id: req.user.id, 
        username: req.user.username,
        isAdmin: !!req.user.isAdmin
      }, JWT_SECRET, { 
        expiresIn: '7d' // Token expires in 7 days
      });
      
      // Set the token as a cookie for future requests
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });
      
      console.log('Google authentication successful for user:', { 
        id: req.user.id, 
        username: req.user.username 
      });
      
      // Successful authentication, redirect to home or a success page
      res.redirect('/');
    }
  );
  
  console.log('Google authentication routes configured successfully');
  return true;
}