#!/usr/bin/env node

// Trigger a comprehensive AI-powered test via the admin API
import fetch from 'node-fetch';

const baseUrl = 'http://localhost:5000';

async function runComprehensiveTest() {
  try {
    console.log('🚀 Triggering comprehensive user function testing...');
    
    const response = await fetch(`${baseUrl}/admin/api/manual-test`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        testType: 'user_journey',
        instructions: 'Comprehensive test of user functions: API endpoints, authentication flows, form submissions, and navigation'
      })
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Test completed successfully');
      console.log('📊 Results:', result);
      console.log('\n🔍 Check /admin/testing-reports/ to view the AI-powered analysis');
    } else {
      console.log('❌ Test failed:', response.status, response.statusText);
      const error = await response.text();
      console.log('Error details:', error);
    }
  } catch (error) {
    console.error('❌ Failed to run test:', error.message);
  }
}

runComprehensiveTest();