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
      
      // Define the basic properties that are guaranteed to exist in schema
      const userValues = {
        username,
        password: hashedPassword,
        email: profile.emails?.[0]?.value || `${username}@google.placeholder.com`,
        emailVerified: true, // Auto-verify for Google logins
        avatarUrl: profile._json.picture || null,
      };
      
      // Log user creation attempt but without sensitive information
      console.log('Creating new Google user with values:', {
        ...userValues,
        password: '[REDACTED]' // Don't log the actual password
      });
      
      // First insert the basic user
      const [newUser] = await db
        .insert(users)
        .values(userValues)
        .returning();
        
      // Then update with Google-specific info in a separate query
      if (newUser && newUser.id) {
        await db
          .update(users)
          .set({
            googleId: profile.id,
            googleProfileUrl: profile._json.picture || null
          })
          .where(eq(users.id, newUser.id));
          
        // Retrieve the updated user with Google info
        const [updatedUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, newUser.id))
          .limit(1);
          
        console.log('Successfully created and updated Google user with ID:', updatedUser.id);
        
        // Use the updated user for the rest of the function
        return done(null, updatedUser);
      }
      
      // If for some reason we couldn't update the user with Google info,
      // still return the basic user so login works
      console.log('Created basic user (without Google info) with ID:', newUser.id);
      
      return done(null, {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        isAdmin: newUser.isAdmin || false,
        avatarUrl: newUser.avatarUrl,
        emailVerified: newUser.emailVerified
      });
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
      // Successful authentication, redirect to home or a success page
      res.redirect('/');
    }
  );
  
  console.log('Google authentication routes configured successfully');
  return true;
}