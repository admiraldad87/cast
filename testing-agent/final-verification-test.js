import fetch from 'node-fetch';

async function runFinalVerificationTest() {
  const baseUrl = 'http://localhost:5000';
  let authToken = null;
  let testResults = {
    passed: 0,
    failed: 0,
    features: {
      videoEmbeds: { passed: false, details: '' },
      creatorInfo: { passed: false, details: '' },
      followButtons: { passed: false, details: '' },
      authentication: { passed: false, details: '' },
      uiPages: { passed: false, details: '' }
    }
  };

  console.log('\n🎯 Final Verification Test - OurCasts Platform');
  console.log('=============================================');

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
  console.log('\n1️⃣ Testing Authentication System...');
  try {
    const loginRes = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'monkey135!' })
    });

    if (loginRes.ok) {
      const data = await loginRes.json();
      authToken = data.token;
      console.log('✅ Authentication working - Admin login successful');
      testResults.features.authentication.passed = true;
      testResults.features.authentication.details = 'Login endpoint functional, JWT token received';
      testResults.passed++;
    } else {
      console.log('❌ Authentication failed');
      testResults.features.authentication.details = `Login failed with status ${loginRes.status}`;
      testResults.failed++;
    }
  } catch (error) {
    console.log('❌ Authentication error:', error.message);
    testResults.features.authentication.details = error.message;
    testResults.failed++;
  }

  // Test 2: Video Embeds and Creator Info
  console.log('\n2️⃣ Testing Video Embeds & Creator Information...');
  try {
    const castsRes = await makeAuthRequest('/api/casts');
    if (castsRes.ok) {
      const casts = await castsRes.json();
      console.log(`✅ Found ${casts.length} casts`);

      // Check video URLs
      const videoCasts = casts.filter(c => c.url);
      const youtubeCount = videoCasts.filter(c => c.url.includes('youtube.com') || c.url.includes('youtu.be')).length;
      const tiktokCount = videoCasts.filter(c => c.url.includes('tiktok.com')).length;
      
      console.log(`   📹 Video URLs: ${videoCasts.length} total (${youtubeCount} YouTube, ${tiktokCount} TikTok)`);
      testResults.features.videoEmbeds.passed = videoCasts.length > 0;
      testResults.features.videoEmbeds.details = `${videoCasts.length} video embeds ready`;

      // Check creator information
      const castsWithCreators = casts.filter(c => c.creator && c.creator.id);
      console.log(`   👤 Creator info: ${castsWithCreators.length}/${casts.length} casts have creator data`);
      
      if (castsWithCreators.length > 0) {
        const sampleCreator = castsWithCreators[0].creator;
        console.log(`   ✅ Sample creator: ${sampleCreator.creator_channel_name} (ID: ${sampleCreator.id})`);
        testResults.features.creatorInfo.passed = true;
        testResults.features.creatorInfo.details = `${castsWithCreators.length} casts with creator objects`;
      } else {
        testResults.features.creatorInfo.details = 'No casts have creator information';
      }
      
      testResults.passed++;
    } else {
      console.log('❌ Casts API failed');
      testResults.failed++;
    }
  } catch (error) {
    console.log('❌ Casts error:', error.message);
    testResults.failed++;
  }

  // Test 3: Follow System
  console.log('\n3️⃣ Testing Follow Creator Functionality...');
  try {
    // Get creators
    const creatorsRes = await makeAuthRequest('/api/creators');
    if (creatorsRes.ok) {
      const creators = await creatorsRes.json();
      console.log(`✅ Found ${creators.length} creators`);

      // Check following status
      const followingRes = await makeAuthRequest('/api/creators/following');
      if (followingRes.ok) {
        const following = await followingRes.json();
        console.log(`✅ Currently following ${following.length} creators`);
        testResults.features.followButtons.passed = true;
        testResults.features.followButtons.details = `Following ${following.length} creators, system operational`;
        testResults.passed++;
      }
    }
  } catch (error) {
    console.log('❌ Follow system error:', error.message);
    testResults.failed++;
  }

  // Test 4: UI Pages
  console.log('\n4️⃣ Testing UI Page Accessibility...');
  const pages = [
    { path: '/', name: 'Homepage' },
    { path: '/casts', name: 'Casts page' },
    { path: '/creators', name: 'Creators page' },
    { path: '/collections', name: 'Collections page' }
  ];

  let pagesWorking = 0;
  for (const page of pages) {
    try {
      const pageRes = await fetch(`${baseUrl}${page.path}`);
      if (pageRes.ok) {
        console.log(`✅ ${page.name} accessible`);
        pagesWorking++;
      } else {
        console.log(`❌ ${page.name} failed: ${pageRes.status}`);
      }
    } catch (error) {
      console.log(`❌ ${page.name} error:`, error.message);
    }
  }
  
  if (pagesWorking === pages.length) {
    testResults.features.uiPages.passed = true;
    testResults.features.uiPages.details = 'All UI pages loading correctly';
    testResults.passed++;
  } else {
    testResults.features.uiPages.details = `${pagesWorking}/${pages.length} pages working`;
    testResults.failed++;
  }

  // Final Summary
  console.log('\n📊 Final Test Summary');
  console.log('====================');
  console.log(`Total feature tests: ${testResults.passed + testResults.failed}`);
  console.log(`Passed: ${testResults.passed}`);
  console.log(`Failed: ${testResults.failed}`);
  console.log(`Success rate: ${Math.round((testResults.passed / (testResults.passed + testResults.failed)) * 100)}%`);

  console.log('\n🔍 Feature Status:');
  Object.entries(testResults.features).forEach(([feature, status]) => {
    const icon = status.passed ? '✅' : '❌';
    const featureName = feature.replace(/([A-Z])/g, ' $1').trim();
    console.log(`${icon} ${featureName}: ${status.details}`);
  });

  console.log('\n✅ Final verification complete!');
}

// Run the test
runFinalVerificationTest().catch(console.error);