import fetch from 'node-fetch';

async function runUsabilityTest() {
  const baseUrl = 'http://localhost:5000';
  let authToken = null;
  let testResults = {
    passed: 0,
    failed: 0,
    issues: []
  };

  console.log('\n🎯 Starting Comprehensive Usability Test of OurCasts Platform');
  console.log('========================================================');

  // Helper function for authenticated requests
  async function makeAuthRequest(endpoint, options = {}) {
    return fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': authToken ? `Bearer ${authToken}` : undefined,
        'Content-Type': 'application/json'
      }
    });
  }

  // Test 1: Authentication
  console.log('\n🔐 Testing Authentication...');
  try {
    const loginRes = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'monkey135!' })
    });

    if (loginRes.ok) {
      const data = await loginRes.json();
      authToken = data.token;
      console.log('✅ Admin login successful');
      testResults.passed++;
    } else {
      console.log('❌ Admin login failed:', loginRes.status);
      testResults.failed++;
      testResults.issues.push('Authentication failed');
    }
  } catch (error) {
    console.log('❌ Login error:', error.message);
    testResults.failed++;
  }

  // Test 2: Casts API
  console.log('\n🎣 Testing Casts System...');
  try {
    const castsRes = await makeAuthRequest('/api/casts');
    if (castsRes.ok) {
      const casts = await castsRes.json();
      console.log(`✅ Found ${casts.length} casts`);
      testResults.passed++;

      // Analyze cast structure
      if (casts.length > 0) {
        const cast = casts[0];
        console.log('\n  🔍 Cast Structure Analysis:');
        console.log(`    - ID: ${cast.id}`);
        console.log(`    - Title: ${cast.title}`);
        console.log(`    - URL: ${cast.url || 'No URL'}`);
        console.log(`    - Creator: ${cast.creator ? 'Present' : '❌ MISSING'}`);
        
        if (!cast.creator) {
          testResults.issues.push('Casts missing creator information');
        } else {
          console.log(`    - Creator name: ${cast.creator.creator_channel_name || cast.creator.name || 'Missing'}`);
          console.log(`    - Creator ID: ${cast.creator.id || cast.creatorId}`);
        }

        // Check video URLs
        const videoCasts = casts.filter(c => c.url);
        console.log(`\n  📹 ${videoCasts.length} casts have video URLs`);
        
        if (videoCasts.length > 0) {
          const youtubeCount = videoCasts.filter(c => c.url.includes('youtube.com') || c.url.includes('youtu.be')).length;
          const tiktokCount = videoCasts.filter(c => c.url.includes('tiktok.com')).length;
          console.log(`    - YouTube videos: ${youtubeCount}`);
          console.log(`    - TikTok videos: ${tiktokCount}`);
        }
      }
    } else {
      console.log('❌ Casts API failed:', castsRes.status);
      testResults.failed++;
      testResults.issues.push('Casts API not working');
    }
  } catch (error) {
    console.log('❌ Casts error:', error.message);
    testResults.failed++;
  }

  // Test 3: Creators API
  console.log('\n👥 Testing Creators System...');
  try {
    const creatorsRes = await makeAuthRequest('/api/creators');
    if (creatorsRes.ok) {
      const creators = await creatorsRes.json();
      console.log(`✅ Found ${creators.length} creators`);
      testResults.passed++;

      if (creators.length > 0) {
        const creator = creators[0];
        console.log('\n  🔍 Creator Structure Analysis:');
        console.log(`    - ID: ${creator.id}`);
        console.log(`    - Channel name: ${creator.creator_channel_name || creator.name || 'Missing'}`);
        console.log(`    - Avatar: ${creator.avatarUrl || creator.avatar_url ? 'Present' : 'Missing'}`);
      }
    } else {
      console.log('❌ Creators API failed:', creatorsRes.status);
      testResults.failed++;
      testResults.issues.push('Creators API not working');
    }
  } catch (error) {
    console.log('❌ Creators error:', error.message);
    testResults.failed++;
  }

  // Test 4: Following System
  console.log('\n💙 Testing Following System...');
  try {
    const followingRes = await makeAuthRequest('/api/creators/following');
    if (followingRes.ok) {
      const following = await followingRes.json();
      console.log(`✅ Currently following ${following.length} creators`);
      testResults.passed++;
    } else {
      console.log('❌ Following API failed:', followingRes.status);
      testResults.failed++;
    }
  } catch (error) {
    console.log('❌ Following error:', error.message);
    testResults.failed++;
  }

  // Test 5: Collections
  console.log('\n📚 Testing Collections...');
  try {
    const collectionsRes = await makeAuthRequest('/api/collections');
    if (collectionsRes.ok) {
      const collections = await collectionsRes.json();
      console.log(`✅ Found ${collections.length} collections`);
      testResults.passed++;
    } else {
      console.log('❌ Collections API failed:', collectionsRes.status);
      testResults.failed++;
    }
  } catch (error) {
    console.log('❌ Collections error:', error.message);
    testResults.failed++;
  }

  // Test 6: UI Pages
  console.log('\n🎨 Testing UI Pages...');
  const pages = [
    { path: '/', name: 'Homepage' },
    { path: '/casts', name: 'Casts page' },
    { path: '/creators', name: 'Creators page' },
    { path: '/creeks', name: 'Creeks page' }
  ];

  for (const page of pages) {
    try {
      const pageRes = await fetch(`${baseUrl}${page.path}`);
      if (pageRes.ok) {
        console.log(`✅ ${page.name} loads`);
        testResults.passed++;
      } else {
        console.log(`❌ ${page.name} failed: ${pageRes.status}`);
        testResults.failed++;
        testResults.issues.push(`${page.name} not loading`);
      }
    } catch (error) {
      console.log(`❌ ${page.name} error:`, error.message);
      testResults.failed++;
    }
  }

  // Summary
  console.log('\n📋 Test Summary');
  console.log('================');
  console.log(`Total tests: ${testResults.passed + testResults.failed}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success rate: ${Math.round((testResults.passed / (testResults.passed + testResults.failed)) * 100)}%`);

  if (testResults.issues.length > 0) {
    console.log('\n⚠️  Key Issues Found:');
    testResults.issues.forEach(issue => {
      console.log(`  ❌ ${issue}`);
    });
  }

  console.log('\n✅ Usability test complete!');
}

// Run the test
runUsabilityTest().catch(console.error);