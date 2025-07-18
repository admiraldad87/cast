import HTTPTestingSystem from './http-testing-system.js';

async function runComprehensiveUsabilityTest() {
  const testing = new HTTPTestingSystem();
  testing.baseUrl = 'http://localhost:5000';

  console.log('\n🎯 Starting Comprehensive Usability Test of OurCasts Platform');
  console.log('========================================================');

  // Test 1: Initialize and authenticate
  console.log('\n🔐 Initializing and Authenticating...');
  const initialized = await testing.initialize();
  
  if (!initialized) {
    console.log('❌ Failed to initialize testing system');
    return;
  }
  
  // Login with admin using correct password
  const loginResponse = await fetch(`${testing.baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'admin',
      password: 'monkey135!'
    })
  });

  if (loginResponse.ok) {
    const loginData = await loginResponse.json();
    testing.authToken = loginData.token;
    testing.userId = loginData.user?.id;
    console.log('✅ Admin authentication successful');
  } else {
    console.log('❌ Admin authentication failed');
    return;
  }

  // Test 3: Casts display and functionality
  console.log('\n🎣 Testing Casts System...');
  
  const castsResult = await testing.testEndpoint('GET', '/api/casts', {
    description: 'Fetch all casts',
    expectedStatus: 200
  });

  if (castsResult.success && castsResult.data) {
    console.log(`  📊 Found ${castsResult.data.length} casts`);
    
    // Check cast structure
    if (castsResult.data.length > 0) {
      const firstCast = castsResult.data[0];
      console.log('\n  🔍 Analyzing cast structure:');
      console.log(`    - Has title: ${!!firstCast.title}`);
      console.log(`    - Has description: ${!!firstCast.description}`);
      console.log(`    - Has URL: ${!!firstCast.url}`);
      console.log(`    - Has thumbnail: ${!!firstCast.thumbnailUrl || !!firstCast.thumbnail_url}`);
      console.log(`    - Has creator info: ${!!firstCast.creator}`);
      
      if (firstCast.creator) {
        console.log('\n  👤 Creator info structure:');
        console.log(`    - ID: ${firstCast.creator.id}`);
        console.log(`    - Channel name: ${firstCast.creator.creator_channel_name}`);
        console.log(`    - Avatar URL: ${firstCast.creator.avatarUrl || firstCast.creator.avatar_url}`);
      } else {
        console.log('  ⚠️  No creator info in cast object!');
      }
    }
  }

  // Test 4: Creators endpoint
  console.log('\n👥 Testing Creators System...');
  
  const creatorsResult = await testing.testEndpoint('GET', '/api/creators', {
    description: 'Fetch all creators',
    expectedStatus: 200
  });

  if (creatorsResult.success && creatorsResult.data) {
    console.log(`  📊 Found ${creatorsResult.data.length} creators`);
    
    if (creatorsResult.data.length > 0) {
      const firstCreator = creatorsResult.data[0];
      console.log('\n  🔍 Analyzing creator structure:');
      console.log(`    - ID: ${firstCreator.id}`);
      console.log(`    - Channel name: ${firstCreator.creator_channel_name}`);
      console.log(`    - Description: ${firstCreator.creator_channel_description?.substring(0, 50)}...`);
      console.log(`    - Avatar URL: ${firstCreator.avatarUrl || firstCreator.avatar_url}`);
      console.log(`    - Username: ${firstCreator.username}`);
    }
  }

  // Test 5: Creator following functionality
  console.log('\n💙 Testing Creator Following System...');
  
  const followingResult = await testing.testEndpoint('GET', '/api/creators/following', {
    description: 'Get current user following list',
    expectedStatus: 200
  });

  if (followingResult.success) {
    console.log(`  📊 Currently following ${followingResult.data?.length || 0} creators`);
  }

  // Test follow/unfollow if creators exist
  if (creatorsResult.data && creatorsResult.data.length > 0) {
    const testCreatorId = creatorsResult.data[0].id;
    
    await testing.testEndpoint('POST', `/api/creators/${testCreatorId}/follow`, {
      description: `Follow creator ${testCreatorId}`,
      expectedStatus: 200
    });

    await testing.testEndpoint('POST', `/api/creators/${testCreatorId}/unfollow`, {
      description: `Unfollow creator ${testCreatorId}`,
      expectedStatus: 200
    });
  }

  // Test 6: Video URL analysis
  console.log('\n🎬 Testing Video URLs in Casts...');
  
  if (castsResult.data && castsResult.data.length > 0) {
    const videoCasts = castsResult.data.filter(cast => cast.url);
    console.log(`  📊 Found ${videoCasts.length} casts with video URLs`);
    
    videoCasts.slice(0, 5).forEach((cast, index) => {
      console.log(`\n  Cast ${index + 1}: "${cast.title}"`);
      console.log(`    - URL: ${cast.url}`);
      console.log(`    - Is YouTube: ${cast.url.includes('youtube.com') || cast.url.includes('youtu.be')}`);
      console.log(`    - Is TikTok: ${cast.url.includes('tiktok.com')}`);
    });
  }

  // Test 7: Collections and user interactions
  console.log('\n📚 Testing Collections System...');
  
  await testing.testEndpoint('GET', '/api/collections', {
    description: 'Get user collections',
    expectedStatus: 200
  });

  // Test 8: Comments system
  console.log('\n💬 Testing Comments System...');
  
  if (castsResult.data && castsResult.data.length > 0) {
    const testCastId = castsResult.data[0].id;
    
    await testing.testEndpoint('GET', `/api/casts/${testCastId}/comments`, {
      description: `Get comments for cast ${testCastId}`,
      expectedStatus: 200
    });
  }

  // Test 9: Creek system
  console.log('\n🏞️ Testing Creek System...');
  
  await testing.testEndpoint('GET', '/api/creeks', {
    description: 'Get all creeks',
    expectedStatus: 200
  });

  await testing.testEndpoint('GET', '/api/creeks/popular', {
    description: 'Get popular creeks',
    expectedStatus: 200
  });

  // Test 10: Weather alerts
  console.log('\n🌦️ Testing Weather System...');
  
  await testing.testEndpoint('GET', '/api/weather-enhanced/alerts', {
    description: 'Get weather alerts',
    expectedStatus: 200
  });

  // Test 11: User profile and balance
  console.log('\n👤 Testing User Profile...');
  
  await testing.testEndpoint('GET', '/api/user', {
    description: 'Get current user profile',
    expectedStatus: 200
  });

  await testing.testEndpoint('GET', '/api/users/me/balance', {
    description: 'Get user bass coins balance',
    expectedStatus: 200
  });

  // Test 12: Check for common UI issues
  console.log('\n🎨 Checking for Common UI Issues...');
  
  // Check casts page
  const castsPageResult = await testing.testEndpoint('GET', '/casts', {
    description: 'Casts page loads',
    expectedStatus: 200
  });

  // Check creators page
  const creatorsPageResult = await testing.testEndpoint('GET', '/creators', {
    description: 'Creators page loads',
    expectedStatus: 200
  });

  // Summary
  console.log('\n📋 Test Summary');
  console.log('================');
  console.log(`Total tests run: ${testing.getStats().totalTests}`);
  console.log(`Passed: ${testing.getStats().passed}`);
  console.log(`Failed: ${testing.getStats().failed}`);
  console.log(`Success rate: ${Math.round((testing.getStats().passed / testing.getStats().totalTests) * 100)}%`);

  // Specific issues found
  console.log('\n⚠️  Key Issues Identified:');
  
  if (!castsResult.data || castsResult.data.length === 0 || !castsResult.data[0].creator) {
    console.log('  ❌ Creator information missing from cast objects');
  }
  
  const videoCasts = castsResult.data?.filter(cast => cast.url) || [];
  if (videoCasts.length > 0) {
    console.log(`  ⚠️  ${videoCasts.length} casts have video URLs that need embedding functionality`);
  }
  
  if (!followingResult.data || followingResult.data.length === 0) {
    console.log('  ⚠️  No creators being followed - follow functionality may need testing');
  }

  console.log('\n✅ Usability test complete!');
}

// Run the test
runComprehensiveUsabilityTest().catch(console.error);