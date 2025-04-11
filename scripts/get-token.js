/**
 * Get JWT Token for API Testing
 * 
 * This script generates a valid JWT token for a specific user
 * Run with: node scripts/get-token.js <userId> <username>
 */

const jwt = require('jsonwebtoken');

// Parse command line arguments
const userId = process.argv[2] || 4; // Default to user ID 4
const username = process.argv[3] || 'admin'; // Default to admin user

// JWT secret (must match the one in your application)
// This should be kept secure in production settings
const JWT_SECRET = process.env.JWT_SECRET || 'development-secret-key';

// Create a token that expires in 24 hours
const token = jwt.sign(
  { 
    id: parseInt(userId), 
    username,
    isAdmin: true, // Force admin access for testing
    email: 'test@example.com',
    avatarUrl: null,
    emailVerified: true
  }, 
  JWT_SECRET,
  { expiresIn: '24h' }
);

// Output the token
console.log('\nJWT Auth Token for Testing:');
console.log('------------------------------------------------------');
console.log(token);
console.log('------------------------------------------------------');
console.log('\nSet this token as an environment variable:');
console.log('export AUTH_TOKEN="' + token + '"');
console.log('\nOr set it directly in the test script.');