/**
 * This script directly modifies production Google authentication to fix issues with
 * Google account selection being skipped.
 * 
 * To run: 
 * 1. Upload this file to the production server
 * 2. Run: node fix-google-auth-live.js
 */

const fs = require('fs');
const path = require('path');

// Paths for different environments
const PROD_AUTH_PATH = '/path/to/server/auth/google-conditional.js'; // Change this to actual path on production

// Check the environment and determine correct path
const authFilePath = PROD_AUTH_PATH;

console.log(`Fixing Google authentication issues in: ${authFilePath}`);

try {
  if (!fs.existsSync(authFilePath)) {
    console.error(`File not found: ${authFilePath}`);
    console.error('Please ensure server is deployed and the path is correct');
    process.exit(1);
  }

  // Read current file
  let fileContent = fs.readFileSync(authFilePath, 'utf8');
  
  // Find the Google authentication configuration
  const passportAuthPattern = /passport\.authenticate\('google',\s*\{([^}]*)\}\)\(req,\s*res,\s*next\);/;
  const match = fileContent.match(passportAuthPattern);
  
  if (!match) {
    console.error('Failed to find Google authentication configuration in file.');
    process.exit(1);
  }
  
  // Check if necessary parameters already exist
  const hasPrompt = match[1].includes('prompt:');
  const hasApprovalPrompt = match[1].includes('approvalPrompt:');
  const hasAccessType = match[1].includes('accessType:');
  
  // Backup original file
  const backupPath = `${authFilePath}.backup-${Date.now()}`;
  fs.writeFileSync(backupPath, fileContent, 'utf8');
  console.log(`Created backup at: ${backupPath}`);
  
  // Replace authentication config with fixed version
  const updatedConfig = `
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      prompt: 'select_account',
      accessType: 'online',
      // These options force Google to show the account selection screen every time
      // This prevents Google from remembering the last account and skipping the selection screen
      includeGrantedScopes: false, 
      approvalPrompt: 'force'
    })(req, res, next);`;
  
  // Replace in file content
  fileContent = fileContent.replace(passportAuthPattern, updatedConfig);
  
  // Write updated file
  fs.writeFileSync(authFilePath, fileContent, 'utf8');
  console.log('Successfully updated Google authentication configuration.');
  console.log('Added forced account selection parameters:');
  console.log('  - prompt: select_account');
  console.log('  - approvalPrompt: force');
  console.log('  - accessType: online');
  console.log('  - includeGrantedScopes: false');
  
  // Test if fix is properly applied
  const updatedContent = fs.readFileSync(authFilePath, 'utf8');
  const newMatch = updatedContent.match(/prompt:\s*'select_account'/);
  const newMatch2 = updatedContent.match(/approvalPrompt:\s*'force'/);
  
  if (newMatch && newMatch2) {
    console.log('Fix verified: Google authentication will now always show account selection.');
    console.log('Restart the server to apply changes.');
  } else {
    console.error('Fix not properly applied. File was modified but expected patterns were not found.');
  }
  
} catch (error) {
  console.error('Error fixing Google authentication:', error);
  process.exit(1);
}