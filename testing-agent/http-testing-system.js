#!/usr/bin/env node

/**
 * Comprehensive HTTP Testing System for Fishing Platform
 * Tests all API endpoints and functionality as an authenticated user
 */

import fetch from 'node-fetch';
import fs from 'fs/promises';

class HTTPTestingSystem {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.bugs = [];
    this.testStats = { passed: 0, failed: 0, warnings: 0 };
    this.authToken = null;
    this.userId = null;
    this.isManualTest = false;
    this.manualTestConfig = null;
  }

  async initialize() {
    console.log('🚀 Initializing HTTP Testing System...');
    
    // Test basic connectivity
    try {
      const response = await fetch(this.baseUrl);
      if (!response.ok) {
        throw new Error(`Server not responding: ${response.status}`);
      }
      console.log('✅ Server connectivity confirmed');
      return true;
    } catch (error) {
      console.log('❌ Server connectivity failed:', error.message);
      return false;
    }
  }

  async authenticate() {
    console.log('🔐 Testing Authentication...');
    
    try {
      // Test login endpoint
      const loginResponse = await fetch(`${this.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'admin',
          password: 'admin123'
        })
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        this.authToken = loginData.token;
        this.userId = loginData.user?.id;
        
        if (this.authToken) {
          console.log('✅ Authentication successful');
          this.testStats.passed++;
          return true;
        }
      }
      
      this.reportBug('auth_failure', 'critical', 'Authentication endpoint failed or returned invalid token');
      this.testStats.failed++;
      return false;
      
    } catch (error) {
      this.reportBug('auth_error', 'critical', `Authentication test failed: ${error.message}`);
      this.testStats.failed++;
      return false;
    }
  }

  async testUserEndpoints() {
    console.log('👤 Testing User Endpoints...');
    
    const userTests = [
      { endpoint: '/api/user', method: 'GET', description: 'Get current user' },
      { endpoint: '/api/users/me/balance', method: 'GET', description: 'Get user balance' },
      { endpoint: '/api/notifications', method: 'GET', description: 'Get notifications' }
    ];

    for (const test of userTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          if (test.endpoint === '/api/user' && !data.username) {
            this.reportBug('user_data_incomplete', 'medium', 'User endpoint missing username');
          }
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('user_endpoint_error', 'high', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('user_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testTournamentEndpoints() {
    console.log('🏆 Testing Tournament System...');
    
    const tournamentTests = [
      { endpoint: '/api/tournaments', method: 'GET', description: 'Get tournaments list' },
      { endpoint: '/api/tournaments/active', method: 'GET', description: 'Get active tournaments' },
      { endpoint: '/api/tournaments/upcoming', method: 'GET', description: 'Get upcoming tournaments' }
    ];

    for (const test of tournamentTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data)) {
            console.log(`✅ ${test.description} (${data.length} items)`);
          } else {
            console.log(`✅ ${test.description}`);
          }
          this.testStats.passed++;
        } else {
          this.reportBug('tournament_endpoint_error', 'high', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('tournament_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }

    // Test tournament creation
    await this.testTournamentCreation();
  }

  async testTournamentCreation() {
    console.log('📝 Testing Tournament Creation...');
    
    try {
      const tournamentData = {
        title: 'Test Tournament',
        description: 'Automated test tournament',
        startDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        endDate: new Date(Date.now() + 172800000).toISOString(), // Day after tomorrow
        entryFee: '10.00',
        maxParticipants: 50,
        rules: 'Test rules'
      };

      const response = await this.makeAuthenticatedRequest('/api/tournaments', 'POST', tournamentData);
      
      if (response.ok) {
        const createdTournament = await response.json();
        console.log('✅ Tournament creation successful');
        this.testStats.passed++;
        
        // Test tournament update
        await this.testTournamentUpdate(createdTournament.id);
        
      } else {
        const errorText = await response.text();
        this.reportBug('tournament_creation_failed', 'high', `Tournament creation failed: ${response.status} - ${errorText}`);
        this.testStats.failed++;
      }
    } catch (error) {
      this.reportBug('tournament_creation_error', 'high', `Tournament creation error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testTournamentUpdate(tournamentId) {
    console.log('✏️ Testing Tournament Update...');
    
    try {
      const updateData = {
        title: 'Updated Test Tournament',
        description: 'Updated description'
      };

      const response = await this.makeAuthenticatedRequest(`/api/tournaments/${tournamentId}`, 'PUT', updateData);
      
      if (response.ok) {
        console.log('✅ Tournament update successful');
        this.testStats.passed++;
      } else {
        const errorText = await response.text();
        this.reportBug('tournament_update_failed', 'medium', `Tournament update failed: ${response.status} - ${errorText}`);
        this.testStats.failed++;
      }
    } catch (error) {
      this.reportBug('tournament_update_error', 'medium', `Tournament update error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testCreekEndpoints() {
    console.log('🌊 Testing Creek System...');
    
    const creekTests = [
      { endpoint: '/api/creeks', method: 'GET', description: 'Get creeks list' },
      { endpoint: '/api/creeks/popular', method: 'GET', description: 'Get popular creeks' },
      { endpoint: '/api/creek-favorites', method: 'GET', description: 'Get creek favorites' }
    ];

    for (const test of creekTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description} (${Array.isArray(data) ? data.length : 'OK'} items)`);
          this.testStats.passed++;
        } else {
          this.reportBug('creek_endpoint_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('creek_endpoint_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testCastEndpoints() {
    console.log('🎣 Testing Cast System...');
    
    const castTests = [
      { endpoint: '/api/casts', method: 'GET', description: 'Get casts list' },
      { endpoint: '/api/casts/recent', method: 'GET', description: 'Get recent casts' }
    ];

    for (const test of castTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description} (${Array.isArray(data) ? data.length : 'OK'} items)`);
          this.testStats.passed++;
        } else {
          this.reportBug('cast_endpoint_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('cast_endpoint_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testAdminEndpoints() {
    console.log('⚙️ Testing Admin Endpoints...');
    
    const adminTests = [
      { endpoint: '/api/admin/users', method: 'GET', description: 'Get admin users list' },
      { endpoint: '/api/admin/tournaments', method: 'GET', description: 'Get admin tournaments' },
      { endpoint: '/api/admin/permissions', method: 'GET', description: 'Get admin permissions' }
    ];

    for (const test of adminTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else if (response.status === 403) {
          this.reportBug('admin_access_denied', 'high', `${test.description} access denied - check admin permissions`);
          this.testStats.failed++;
        } else {
          this.reportBug('admin_endpoint_error', 'high', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('admin_endpoint_exception', 'high', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testPaymentEndpoints() {
    console.log('💳 Testing Payment System...');
    
    const paymentTests = [
      { endpoint: '/api/bass-coins/balance', method: 'GET', description: 'Get BASS coins balance' },
      { endpoint: '/api/bass-coins/transactions', method: 'GET', description: 'Get BASS coins transactions' }
    ];

    for (const test of paymentTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method);
        
        if (response.ok) {
          console.log(`✅ ${test.description}`);
          this.testStats.passed++;
        } else {
          this.reportBug('payment_endpoint_error', 'medium', `${test.description} failed: ${response.status}`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('payment_endpoint_exception', 'medium', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testValidationErrors() {
    console.log('🔍 Testing Input Validation...');
    
    const validationTests = [
      {
        endpoint: '/api/tournaments',
        method: 'POST',
        data: { title: '' }, // Empty title should fail
        description: 'Tournament creation with empty title'
      },
      {
        endpoint: '/api/tournaments',
        method: 'POST', 
        data: { title: 'Test', startDate: 'invalid-date' }, // Invalid date
        description: 'Tournament creation with invalid date'
      }
    ];

    for (const test of validationTests) {
      try {
        const response = await this.makeAuthenticatedRequest(test.endpoint, test.method, test.data);
        
        if (response.status >= 400 && response.status < 500) {
          console.log(`✅ ${test.description} - validation working`);
          this.testStats.passed++;
        } else {
          this.reportBug('validation_missing', 'medium', `${test.description} - validation not working`);
          this.testStats.failed++;
        }
      } catch (error) {
        this.reportBug('validation_test_error', 'low', `${test.description} error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async testPerformance() {
    console.log('⚡ Testing Performance...');
    
    const performanceTests = [
      { endpoint: '/api/casts', description: 'Casts endpoint' },
      { endpoint: '/api/tournaments', description: 'Tournaments endpoint' },
      { endpoint: '/api/creeks', description: 'Creeks endpoint' }
    ];

    for (const test of performanceTests) {
      try {
        const startTime = Date.now();
        const response = await this.makeAuthenticatedRequest(test.endpoint, 'GET');
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        if (response.ok) {
          if (responseTime > 5000) {
            this.reportBug('slow_response', 'medium', `${test.description} slow response: ${responseTime}ms`);
          } else {
            console.log(`✅ ${test.description} response time: ${responseTime}ms`);
          }
          this.testStats.passed++;
        }
      } catch (error) {
        this.reportBug('performance_test_error', 'low', `${test.description} performance test error: ${error.message}`);
        this.testStats.failed++;
      }
    }
  }

  async makeAuthenticatedRequest(endpoint, method = 'GET', data = null) {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (this.authToken) {
      options.headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      options.body = JSON.stringify(data);
    }

    return fetch(`${this.baseUrl}${endpoint}`, options);
  }

  reportBug(type, severity, description) {
    const bug = {
      id: `BUG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      severity,
      description,
      timestamp: new Date().toISOString(),
      endpoint: 'HTTP API'
    };
    
    this.bugs.push(bug);
    console.log(`🐛 ${severity.toUpperCase()}: ${description}`);
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      testResults: {
        ...this.testStats,
        total: this.testStats.passed + this.testStats.failed + this.testStats.warnings
      },
      bugSummary: {
        total: this.bugs.length,
        critical: this.bugs.filter(b => b.severity === 'critical').length,
        high: this.bugs.filter(b => b.severity === 'high').length,
        medium: this.bugs.filter(b => b.severity === 'medium').length,
        low: this.bugs.filter(b => b.severity === 'low').length
      },
      bugs: this.bugs,
      recommendations: this.generateRecommendations()
    };
    
    // Save report
    const filename = `http-test-${Date.now()}.json`;
    await fs.mkdir('testing-agent/reports', { recursive: true });
    await fs.writeFile(`testing-agent/reports/${filename}`, JSON.stringify(report, null, 2));
    
    return report;
  }

  generateRecommendations() {
    const recommendations = [];
    
    const criticalBugs = this.bugs.filter(b => b.severity === 'critical');
    if (criticalBugs.length > 0) {
      recommendations.push({
        priority: 'Critical',
        action: 'Fix critical API failures immediately - these prevent core functionality',
        count: criticalBugs.length
      });
    }
    
    const authBugs = this.bugs.filter(b => b.type.includes('auth'));
    if (authBugs.length > 0) {
      recommendations.push({
        priority: 'High',
        action: 'Fix authentication and authorization issues',
        count: authBugs.length
      });
    }
    
    const validationBugs = this.bugs.filter(b => b.type.includes('validation'));
    if (validationBugs.length > 0) {
      recommendations.push({
        priority: 'Medium',
        action: 'Improve API input validation and error handling',
        count: validationBugs.length
      });
    }
    
    const performanceBugs = this.bugs.filter(b => b.type.includes('slow') || b.type.includes('performance'));
    if (performanceBugs.length > 0) {
      recommendations.push({
        priority: 'Medium',
        action: 'Optimize slow API endpoints for better performance',
        count: performanceBugs.length
      });
    }
    
    return recommendations;
  }

  async run() {
    try {
      console.log('🎯 Starting Comprehensive HTTP Testing Suite...');
      
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize testing system');
      }
      
      const authenticated = await this.authenticate();
      if (!authenticated) {
        console.log('⚠️ Authentication failed - continuing with limited tests');
      }
      
      // Run all test suites
      await this.testUserEndpoints();
      await this.testTournamentEndpoints();
      await this.testCreekEndpoints();
      await this.testCastEndpoints();
      await this.testAdminEndpoints();
      await this.testPaymentEndpoints();
      await this.testValidationErrors();
      await this.testPerformance();
      
      // Generate final report
      const report = await this.generateReport();
      
      console.log('\n🎯 Testing Complete!');
      console.log(`📊 Results: ${this.testStats.passed} passed, ${this.testStats.failed} failed`);
      console.log(`🐛 Bugs Found: ${this.bugs.length} total`);
      console.log(`   Critical: ${report.bugSummary.critical}, High: ${report.bugSummary.high}`);
      console.log(`   Medium: ${report.bugSummary.medium}, Low: ${report.bugSummary.low}`);
      
      return report;
      
    } catch (error) {
      console.error('❌ Testing failed:', error.message);
      throw error;
    }
  }
}

// Load manual test configuration if provided
async function loadManualTestConfig() {
  try {
    const configPath = './manual-test-config.json';
    const configContent = await fs.readFile(configPath, 'utf-8');
    return JSON.parse(configContent);
  } catch (error) {
    return null;
  }
}

// Run tests if called directly
if (process.argv[1].includes('http-testing-system.js')) {
  const tester = new HTTPTestingSystem();
  
  // Check for manual test mode
  const isManualMode = process.argv.includes('--manual');
  const testId = process.argv[process.argv.indexOf('--manual') + 1] || null;
  
  if (isManualMode && testId) {
    loadManualTestConfig().then(config => {
      if (config && config.testId === testId) {
        tester.isManualTest = true;
        tester.manualTestConfig = config;
        console.log(`🎯 Running manual test: ${config.testType}`);
        console.log(`📋 Instructions: ${config.instructions}`);
      }
      
      return tester.run();
    }).then(report => {
      console.log('\n=== JSON_REPORT_START ===');
      console.log(JSON.stringify(report, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(0);
    }).catch(error => {
      console.log('\n=== JSON_REPORT_START ===');
      console.log(JSON.stringify({
        error: true,
        message: error.message,
        timestamp: new Date().toISOString(),
        testResults: { passed: 0, failed: 1, total: 1 },
        bugSummary: { total: 1, critical: 1, high: 0, medium: 0, low: 0 },
        bugs: [{
          id: 'SYSTEM-ERROR-' + Date.now(),
          type: 'system_failure',
          severity: 'critical',
          description: `Testing system failure: ${error.message}`,
          timestamp: new Date().toISOString()
        }]
      }, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(1);
    });
  } else {
    tester.run()
      .then(report => {
        console.log('\n=== JSON_REPORT_START ===');
        console.log(JSON.stringify(report, null, 2));
        console.log('=== JSON_REPORT_END ===');
        process.exit(0);
      })
      .catch(error => {
        console.log('\n=== JSON_REPORT_START ===');
        console.log(JSON.stringify({
          error: true,
          message: error.message,
          timestamp: new Date().toISOString(),
          testResults: { passed: 0, failed: 1, total: 1 },
          bugSummary: { total: 1, critical: 1, high: 0, medium: 0, low: 0 },
          bugs: [{
            id: 'SYSTEM-ERROR-' + Date.now(),
            type: 'system_failure',
            severity: 'critical',
            description: `Testing system failure: ${error.message}`,
            timestamp: new Date().toISOString()
          }]
        }, null, 2));
        console.log('=== JSON_REPORT_END ===');
        process.exit(1);
      });
  }
}

export default HTTPTestingSystem;