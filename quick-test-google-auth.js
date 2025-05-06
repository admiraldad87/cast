/**
 * This script tests Google OAuth flows with different parameters
 * Run it to debug Google authentication issues
 */

const querystring = require('querystring');
const https = require('https');

const client_id = process.env.GOOGLE_CLIENT_ID;
if (!client_id) {
  console.error('GOOGLE_CLIENT_ID environment variable not set');
  process.exit(1);
}

// Base parameters that should always be included
const baseParams = {
  client_id,
  redirect_uri: 'https://ourcasts.com/auth/google/callback',
  response_type: 'code',
  scope: 'profile email'
};

// Different parameter combinations to test
const testCases = [
  {
    name: 'Default (no special params)',
    params: {...baseParams}
  },
  {
    name: 'With prompt=select_account',
    params: {...baseParams, prompt: 'select_account'}
  },
  {
    name: 'With prompt=select_account and approval_prompt=force',
    params: {...baseParams, prompt: 'select_account', approval_prompt: 'force'}
  },
  {
    name: 'Complete (all parameters)',
    params: {
      ...baseParams, 
      prompt: 'select_account', 
      approval_prompt: 'force',
      access_type: 'online',
      include_granted_scopes: 'false'
    }
  }
];

// Generate URLs for each test case
console.log('Google Auth Test URLs:\n');

testCases.forEach(test => {
  const url = `https://accounts.google.com/o/oauth2/v2/auth?${querystring.stringify(test.params)}`;
  console.log(`${test.name}:`);
  console.log(`${url}`);
  console.log('');
});

console.log('\n\nTo test these URLs:');
console.log('1. Open each in an incognito/private window');
console.log('2. Verify if the account selection screen appears');
console.log('3. Test with a Google account that uses an email already in your system');
console.log('4. Check server logs for detailed error messages');