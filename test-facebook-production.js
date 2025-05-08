/**
 * Facebook Production Authentication Test Script
 * 
 * This script tests the production-focused Facebook authentication implementation
 * by simulating a production environment and checking if the auth flow works correctly.
 * 
 * Usage:
 * NODE_ENV=production node test-facebook-production.js
 */

// Set production environment
process.env.NODE_ENV = 'production';

const express = require('express');
const session = require('express-session');
const passport = require('passport');
const { setupFacebookProductionAuth } = require('./server/auth/facebook-production');

async function runTest() {
  console.log('------------------------');
  console.log('FACEBOOK PRODUCTION AUTH TEST');
  console.log('------------------------');
  console.log('Testing production Facebook authentication implementation');
  console.log('Environment:', process.env.NODE_ENV);
  
  // Create test Express app
  const app = express();
  
  // Configure session middleware
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: false
  }));
  
  // Initialize Passport
  app.use(passport.initialize());
  app.use(passport.session());
  
  // Configure passport serialization
  passport.serializeUser((user, done) => {
    console.log('Serializing user:', user.id);
    done(null, user.id);
  });
  
  passport.deserializeUser((id, done) => {
    console.log('Deserializing user:', id);
    // Dummy deserialization since we're not actually connecting to a database
    done(null, { id });
  });
  
  // Test Facebook auth setup
  console.log('Setting up Facebook production authentication...');
  const result = await setupFacebookProductionAuth(app);
  
  console.log('Facebook production auth setup result:', result);
  
  // Check routes
  console.log('Checking registered routes:');
  const routes = [];
  
  app._router.stack.forEach((layer) => {
    if (layer.route) {
      routes.push({
        path: layer.route.path,
        methods: Object.keys(layer.route.methods).join(', ')
      });
    }
  });
  
  console.log('Registered routes:');
  routes.forEach(route => {
    console.log(`- ${route.methods.toUpperCase()}: ${route.path}`);
  });
  
  // Test Facebook configuration settings
  console.log('\nTesting Facebook configuration:');
  console.log('App ID:', process.env.FACEBOOK_APP_ID ? 'Configured' : 'Missing');
  console.log('App Secret:', process.env.FACEBOOK_APP_SECRET ? 'Configured' : 'Missing');
  
  console.log('\nTest complete. In production, this configuration will be used.');
  console.log('To test the actual login flow, deploy to production environment.');
}

runTest().catch(err => {
  console.error('Test failed with error:', err);
});