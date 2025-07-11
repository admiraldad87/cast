/**
 * Comprehensive TikTok Authentication Flow Test
 * Tests the complete authentication process including URL generation and callback handling
 */

import fetch from 'node-fetch';

async function testTikTokAuthFlow() {
  console.log('🔍 TESTING COMPLETE TIKTOK AUTHENTICATION FLOW');
  console.log('================================================');
  
  try {
    // Step 1: Test TikTok status endpoint
    console.log('1. Testing TikTok status endpoint...');
    const statusResponse = await fetch('http://localhost:5000/api/auth/tiktok-status');
    const statusData = await statusResponse.json();
    
    console.log('   Status Response:', JSON.stringify(statusData, null, 2));
    
    if (!statusData.enabled) {
      console.error('❌ TikTok authentication is not enabled!');
      return false;
    }
    
    // Step 2: Test authentication URL generation 
    console.log('\n2. Testing TikTok authentication URL generation...');
    const authResponse = await fetch('http://localhost:5000/api/auth/tiktok', { 
      redirect: 'manual' 
    });
    
    console.log('   Auth Response Status:', authResponse.status);
    console.log('   Auth Response Headers:', Object.fromEntries(authResponse.headers));
    
    if (authResponse.status !== 302) {
      console.error('❌ Expected 302 redirect, got:', authResponse.status);
      return false;
    }
    
    const redirectLocation = authResponse.headers.get('location');
    console.log('   Redirect Location:', redirectLocation);
    
    // Step 3: Analyze the generated URL
    console.log('\n3. Analyzing TikTok authentication URL...');
    const url = new URL(redirectLocation);
    const params = Object.fromEntries(url.searchParams);
    
    console.log('   URL Domain:', url.hostname);
    console.log('   URL Path:', url.pathname);
    console.log('   URL Parameters:', JSON.stringify(params, null, 2));
    
    // Step 4: Verify client_key parameter
    console.log('\n4. Verifying client_key parameter...');
    if (params.client_key) {
      console.log('✅ SUCCESS: URL contains client_key parameter:', params.client_key);
    } else {
      console.error('❌ FAILURE: URL missing client_key parameter');
      console.error('   Available parameters:', Object.keys(params));
      return false;
    }
    
    if (params.client_id) {
      console.error('❌ FAILURE: URL still contains client_id parameter:', params.client_id);
      return false;
    }
    
    // Step 5: Verify other required parameters
    console.log('\n5. Verifying other required parameters...');
    const requiredParams = ['response_type', 'redirect_uri', 'scope', 'state'];
    let allParamsPresent = true;
    
    for (const param of requiredParams) {
      if (params[param]) {
        console.log(`   ✅ ${param}: ${params[param]}`);
      } else {
        console.error(`   ❌ Missing required parameter: ${param}`);
        allParamsPresent = false;
      }
    }
    
    if (!allParamsPresent) {
      return false;
    }
    
    // Step 6: Test callback URL format
    console.log('\n6. Testing callback URL format...');
    console.log('   Callback URL:', params.redirect_uri);
    
    if (params.redirect_uri.includes(').')) {
      console.error('❌ FAILURE: Callback URL contains malformed characters:', params.redirect_uri);
      return false;
    }
    
    console.log('   ✅ Callback URL format is clean');
    
    // Step 7: Simulate callback test (without actual TikTok interaction)
    console.log('\n7. Testing callback endpoint availability...');
    const callbackTestResponse = await fetch('http://localhost:5000/api/auth/tiktok/callback?error=test_error', {
      redirect: 'manual'
    });
    
    console.log('   Callback Test Status:', callbackTestResponse.status);
    
    if (callbackTestResponse.status === 302) {
      const callbackRedirect = callbackTestResponse.headers.get('location');
      console.log('   Callback Redirect:', callbackRedirect);
      console.log('   ✅ Callback endpoint is responsive');
    } else {
      console.error('   ❌ Callback endpoint not responding correctly');
      return false;
    }
    
    console.log('\n🎉 TIKTOK AUTHENTICATION TEST RESULTS:');
    console.log('=====================================');
    console.log('✅ TikTok authentication is enabled');
    console.log('✅ Authentication URL generation works');
    console.log('✅ client_key parameter is correctly used');
    console.log('✅ No client_id parameter present');
    console.log('✅ All required OAuth parameters present');
    console.log('✅ Callback URL format is clean');
    console.log('✅ Callback endpoint is responsive');
    console.log('\n🔧 FINAL URL FOR MANUAL TESTING:');
    console.log(redirectLocation);
    
    return true;
    
  } catch (error) {
    console.error('🚨 TEST FAILED WITH ERROR:', error.message);
    console.error('   Error details:', error);
    return false;
  }
}

// Run the test
testTikTokAuthFlow().then(success => {
  if (success) {
    console.log('\n✅ ALL TESTS PASSED - TikTok authentication should work correctly');
    process.exit(0);
  } else {
    console.log('\n❌ TESTS FAILED - TikTok authentication has issues');
    process.exit(1);
  }
}).catch(error => {
  console.error('🚨 CRITICAL ERROR:', error);
  process.exit(1);
});