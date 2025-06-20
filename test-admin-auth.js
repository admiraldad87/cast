// Quick test to verify admin authentication is working
import fetch from 'node-fetch';

async function testAdminAuth() {
  try {
    // Test 1: Check if admin login works
    console.log('Testing admin login...');
    const loginResponse = await fetch('http://localhost:5000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    
    const loginData = await loginResponse.json();
    console.log('Login response:', loginData.ok ? 'SUCCESS' : 'FAILED');
    
    if (!loginData.ok || !loginData.token) {
      console.log('Login failed, cannot test admin routes');
      return;
    }
    
    const token = loginData.token;
    console.log('Got admin token:', token ? 'YES' : 'NO');
    
    // Test 2: Try accessing admin reports endpoint
    console.log('Testing admin reports endpoint...');
    const reportsResponse = await fetch('http://localhost:5000/admin/api/reports', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('Reports endpoint status:', reportsResponse.status);
    const reportsData = await reportsResponse.json();
    console.log('Reports data:', reportsData);
    
    // Test 3: Try execution status endpoint
    console.log('Testing execution status endpoint...');
    const statusResponse = await fetch('http://localhost:5000/admin/api/execution-status', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('Status endpoint status:', statusResponse.status);
    const statusData = await statusResponse.json();
    console.log('Status data:', statusData);
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testAdminAuth();