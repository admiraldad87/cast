/**
 * TikTok Authentication Debug Tool
 * This script helps diagnose TikTok app configuration issues
 */

import fetch from 'node-fetch';

async function debugTikTokConfiguration() {
  console.log('🔍 TIKTOK APP CONFIGURATION DEBUGGING');
  console.log('=====================================');
  
  try {
    // Get current configuration
    const statusResponse = await fetch('http://localhost:5000/api/auth/tiktok-status');
    const config = await statusResponse.json();
    
    console.log('Current TikTok Configuration:');
    console.log('-----------------------------');
    console.log(`✓ Enabled: ${config.enabled}`);
    console.log(`✓ Client ID configured: ${config.clientIdConfigured}`);
    console.log(`✓ Callback URL: ${config.callbackUrl}`);
    console.log(`✓ Authorization URL: ${config.authorizationURL}`);
    console.log(`✓ Uses client_key: ${config.usesClientKey}`);
    
    // Generate auth URL
    const authResponse = await fetch('http://localhost:5000/api/auth/tiktok', { 
      redirect: 'manual' 
    });
    
    const authUrl = authResponse.headers.get('location');
    console.log('\nGenerated Authentication URL:');
    console.log('-----------------------------');
    console.log(authUrl);
    
    const url = new URL(authUrl);
    const params = Object.fromEntries(url.searchParams);
    
    console.log('\nURL Parameters Analysis:');
    console.log('-----------------------');
    Object.entries(params).forEach(([key, value]) => {
      console.log(`${key}: ${value}`);
    });
    
    console.log('\n🚨 TIKTOK APP CONFIGURATION REQUIREMENTS:');
    console.log('==========================================');
    console.log('In your TikTok Developer Console, verify these settings:');
    console.log('');
    console.log('1. CLIENT KEY CONFIGURATION:');
    console.log(`   ✓ App ID (Client Key): ${params.client_key}`);
    console.log('   ✓ Make sure this matches your TikTok app\'s Client Key exactly');
    console.log('');
    console.log('2. REDIRECT URI CONFIGURATION:');
    console.log(`   ✓ Redirect URI: ${params.redirect_uri}`);
    console.log('   ✓ Must be exactly configured in TikTok Developer Console');
    console.log('   ✓ Include the exact protocol (https://)');
    console.log('');
    console.log('3. SCOPE CONFIGURATION:');
    console.log(`   ✓ Scope: ${params.scope}`);
    console.log('   ✓ Ensure "user.info.basic" is enabled in your TikTok app');
    console.log('');
    console.log('4. APP STATUS:');
    console.log('   ✓ App must be "Live" or "In Review" status');
    console.log('   ✓ App cannot be in "Draft" status');
    console.log('');
    console.log('5. LOGIN KIT CONFIGURATION:');
    console.log('   ✓ Login Kit must be enabled in your TikTok app');
    console.log('   ✓ Web platform must be configured');
    console.log('');
    console.log('📱 TO FIX THE "client_key" ERROR:');
    console.log('==================================');
    console.log('1. Go to https://developers.tiktok.com/');
    console.log('2. Select your app');
    console.log('3. Check "Basic Info" tab:');
    console.log(`   - Verify Client Key matches: ${params.client_key}`);
    console.log('4. Check "Login Kit" configuration:');
    console.log('   - Enable Login Kit if not enabled');
    console.log('   - Add Web platform');
    console.log(`   - Add redirect URI: ${params.redirect_uri}`);
    console.log('5. Check app status - must be "Live" not "Draft"');
    console.log('');
    console.log('⚠️  COMMON ISSUES:');
    console.log('==================');
    console.log('• App in Draft mode (must be Live)');
    console.log('• Redirect URI mismatch (case sensitive)');
    console.log('• Login Kit not enabled');
    console.log('• Wrong Client Key in environment variables');
    console.log('• Scope not configured in TikTok app settings');
    
    return true;
    
  } catch (error) {
    console.error('🚨 DEBUG FAILED:', error.message);
    return false;
  }
}

// Run the debug
debugTikTokConfiguration().then(success => {
  console.log('\n' + '='.repeat(50));
  if (success) {
    console.log('✅ DEBUG COMPLETED - Check TikTok Developer Console settings above');
  } else {
    console.log('❌ DEBUG FAILED - Check server logs for errors');
  }
}).catch(error => {
  console.error('🚨 CRITICAL ERROR:', error);
});