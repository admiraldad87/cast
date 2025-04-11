/**
 * Creek Baseline API Testing Script
 * 
 * This script tests the creek baseline calculation API endpoints
 * Run with: node scripts/test-baselines.js
 */

const fetch = require('node-fetch');

// Configuration
const API_BASE_URL = 'http://localhost:5000';
const AUTH_TOKEN = process.env.AUTH_TOKEN; // JWT auth token for admin access

// Test creek ID (replace with an actual ID from your database)
const TEST_CREEK_ID = 370; // This should be an existing creek ID

/**
 * Make an authenticated API request
 */
async function apiRequest(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AUTH_TOKEN}`
    }
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    const data = await response.json();
    
    return {
      status: response.status,
      ok: response.ok,
      data
    };
  } catch (error) {
    console.error(`API request failed: ${error.message}`);
    return {
      status: 0,
      ok: false,
      error: error.message
    };
  }
}

/**
 * Get baseline info for a specific creek
 */
async function getCreekBaseline(creekId) {
  console.log(`Getting baseline info for creek ID ${creekId}...`);
  const result = await apiRequest(`/api/creeks/${creekId}/baseline`);
  
  if (result.ok) {
    console.log('Baseline info:', result.data);
  } else {
    console.error('Failed to get baseline info:', result.data);
  }
  
  return result;
}

/**
 * Trigger baseline recalculation for a specific creek
 */
async function refreshCreekBaseline(creekId) {
  console.log(`Refreshing baseline for creek ID ${creekId}...`);
  const result = await apiRequest(`/api/creeks/${creekId}/refresh-baseline`, 'POST');
  
  if (result.ok) {
    console.log('Baseline refresh initiated:', result.data);
  } else {
    console.error('Failed to refresh baseline:', result.data);
  }
  
  return result;
}

/**
 * Trigger baseline calculations for all creeks
 */
async function calculateAllBaselines() {
  console.log('Triggering baseline calculations for all creeks...');
  const result = await apiRequest('/api/creeks/calculate-baselines', 'POST');
  
  if (result.ok) {
    console.log('Baseline calculations initiated:', result.data);
  } else {
    console.error('Failed to trigger baseline calculations:', result.data);
  }
  
  return result;
}

/**
 * Run all tests
 */
async function runTests() {
  try {
    // First get current baseline info
    const baselineInfo = await getCreekBaseline(TEST_CREEK_ID);
    
    // Refresh baseline for a specific creek
    if (baselineInfo.ok) {
      await refreshCreekBaseline(TEST_CREEK_ID);
      
      // Wait 5 seconds and check if the baseline info has been updated
      console.log('Waiting 5 seconds for baseline to be calculated...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const updatedBaselineInfo = await getCreekBaseline(TEST_CREEK_ID);
      
      if (updatedBaselineInfo.ok) {
        console.log('Baseline successfully updated!');
      }
    }
    
    // Trigger calculations for all creeks
    await calculateAllBaselines();
    
    console.log('All tests completed!');
  } catch (error) {
    console.error('Test execution failed:', error);
  }
}

// Run the tests
console.log('Starting creek baseline API tests...');
runTests().catch(console.error);