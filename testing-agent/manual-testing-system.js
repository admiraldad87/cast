#!/usr/bin/env node

/**
 * Manual Testing System for OurCasts Platform
 * Tests functionality without browser automation using API calls and manual checks
 */

import fetch from 'node-fetch';
import fs from 'fs/promises';

class ManualTestingAgent {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.bugs = [];
    this.testResults = {
      passed: 0,
      failed: 0,
      warnings: 0,
      total: 0
    };
    this.authToken = null;
    this.testUser = {
      username: 'fishnrepeat',
      password: 'password123',
      email: 'fishnrepeat@gmail.com'
    };
  }

  async initialize() {
    console.log('🚀 Initializing Manual Testing System...');
    console.log(`Testing against: ${this.baseUrl}`);
    console.log(`Test user: ${this.testUser.username}`);
  }

  async reportBug(bug) {
    const bugReport = {
      id: `MANUAL-BUG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      testType: 'manual',
      ...bug
    };
    
    this.bugs.push(bugReport);
    console.log(`🐛 Bug found: ${bug.type} - ${bug.description}`);
  }

  async authenticateUser() {
    console.log('🔐 Authenticating test user...');
    
    try {
      const response = await fetch(`${this.baseUrl}/api/jwt-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: this.testUser.username,
          password: this.testUser.password
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.token) {
          this.authToken = data.token;
          console.log('✅ Authentication successful');
          return true;
        }
      }
      
      await this.reportBug({
        type: 'authentication_failure',
        severity: 'high',
        description: `Failed to authenticate user ${this.testUser.username}`,
        location: '/api/jwt-login',
        response: await response.text()
      });
      return false;
    } catch (error) {
      await this.reportBug({
        type: 'authentication_error',
        severity: 'critical',
        description: `Authentication request failed: ${error.message}`,
        location: '/api/jwt-login'
      });
      return false;
    }
  }

  async testHomePage() {
    console.log('🏠 Testing Home Page...');
    this.testResults.total++;
    
    try {
      const response = await fetch(`${this.baseUrl}/`);
      
      if (!response.ok) {
        await this.reportBug({
          type: 'page_load_error',
          severity: 'critical',
          description: `Home page returned status ${response.status}`,
          location: '/'
        });
        this.testResults.failed++;
        return;
      }

      const html = await response.text();
      
      // Check for essential elements
      const requiredElements = ['Home', 'Tournaments', 'Creeks', 'Casts'];
      for (const element of requiredElements) {
        if (!html.includes(element)) {
          await this.reportBug({
            type: 'missing_content',
            severity: 'medium',
            description: `Home page missing navigation element: ${element}`,
            location: '/'
          });
        }
      }

      this.testResults.passed++;
      console.log('✅ Home page basic tests passed');
    } catch (error) {
      await this.reportBug({
        type: 'home_page_failure',
        severity: 'critical',
        description: `Home page test failed: ${error.message}`,
        location: '/'
      });
      this.testResults.failed++;
    }
  }

  async testAPIEndpoints() {
    console.log('🔗 Testing API Endpoints...');
    
    const endpoints = [
      { path: '/api/users/me', requiresAuth: true, expected: 'user_data' },
      { path: '/api/tournaments', requiresAuth: false, expected: 'tournaments_list' },
      { path: '/api/creeks', requiresAuth: false, expected: 'creeks_data' },
      { path: '/api/casts', requiresAuth: false, expected: 'casts_list' },
      { path: '/api/creators', requiresAuth: false, expected: 'creators_list' },
      { path: '/api/lures', requiresAuth: false, expected: 'lures_list' }
    ];

    for (const endpoint of endpoints) {
      this.testResults.total++;
      
      try {
        const headers = {};
        if (endpoint.requiresAuth && this.authToken) {
          headers['Authorization'] = `Bearer ${this.authToken}`;
        }

        const response = await fetch(`${this.baseUrl}${endpoint.path}`, { headers });
        
        if (endpoint.requiresAuth && !this.authToken && response.status === 401) {
          // Expected unauthorized response
          this.testResults.passed++;
          console.log(`✅ ${endpoint.path} correctly requires authentication`);
          continue;
        }

        if (!response.ok) {
          await this.reportBug({
            type: 'api_endpoint_error',
            severity: response.status >= 500 ? 'high' : 'medium',
            description: `API endpoint ${endpoint.path} returned status ${response.status}`,
            location: endpoint.path,
            statusCode: response.status
          });
          this.testResults.failed++;
          continue;
        }

        const data = await response.json();
        
        // Basic validation of response structure
        if (typeof data !== 'object') {
          await this.reportBug({
            type: 'api_response_format',
            severity: 'medium',
            description: `API endpoint ${endpoint.path} returned non-object response`,
            location: endpoint.path
          });
        }

        this.testResults.passed++;
        console.log(`✅ ${endpoint.path} responded correctly`);
        
      } catch (error) {
        await this.reportBug({
          type: 'api_endpoint_failure',
          severity: 'high',
          description: `API endpoint ${endpoint.path} failed: ${error.message}`,
          location: endpoint.path
        });
        this.testResults.failed++;
      }
    }
  }

  async testUserFunctionality() {
    console.log('👤 Testing User Functionality...');
    
    if (!this.authToken) {
      console.log('⚠️ Skipping user functionality tests - not authenticated');
      return;
    }

    // Test user profile access
    this.testResults.total++;
    try {
      const response = await fetch(`${this.baseUrl}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${this.authToken}` }
      });

      if (response.ok) {
        const userData = await response.json();
        if (!userData.username || !userData.email) {
          await this.reportBug({
            type: 'user_data_incomplete',
            severity: 'medium',
            description: 'User profile missing required fields (username, email)',
            location: '/api/users/me'
          });
        }
        this.testResults.passed++;
        console.log('✅ User profile access working');
      } else {
        await this.reportBug({
          type: 'user_profile_error',
          severity: 'high',
          description: `User profile access failed with status ${response.status}`,
          location: '/api/users/me'
        });
        this.testResults.failed++;
      }
    } catch (error) {
      await this.reportBug({
        type: 'user_profile_failure',
        severity: 'high',
        description: `User profile test failed: ${error.message}`,
        location: '/api/users/me'
      });
      this.testResults.failed++;
    }
  }

  async testTournamentFeatures() {
    console.log('🏆 Testing Tournament Features...');
    this.testResults.total++;
    
    try {
      const response = await fetch(`${this.baseUrl}/api/tournaments`);
      
      if (response.ok) {
        const tournaments = await response.json();
        
        if (!Array.isArray(tournaments)) {
          await this.reportBug({
            type: 'tournament_data_format',
            severity: 'medium',
            description: 'Tournaments endpoint should return an array',
            location: '/api/tournaments'
          });
        }

        this.testResults.passed++;
        console.log('✅ Tournament listing working');
      } else {
        await this.reportBug({
          type: 'tournament_api_error',
          severity: 'high',
          description: `Tournament API failed with status ${response.status}`,
          location: '/api/tournaments'
        });
        this.testResults.failed++;
      }
    } catch (error) {
      await this.reportBug({
        type: 'tournament_failure',
        severity: 'high',
        description: `Tournament test failed: ${error.message}`,
        location: '/api/tournaments'
      });
      this.testResults.failed++;
    }
  }

  async testCreekFeatures() {
    console.log('🌊 Testing Creek Features...');
    this.testResults.total++;
    
    try {
      const response = await fetch(`${this.baseUrl}/api/creeks`);
      
      if (response.ok) {
        const creeks = await response.json();
        
        if (!Array.isArray(creeks) && !creeks.creeks) {
          await this.reportBug({
            type: 'creek_data_format',
            severity: 'medium',
            description: 'Creeks endpoint should return creeks data',
            location: '/api/creeks'
          });
        }

        this.testResults.passed++;
        console.log('✅ Creek listing working');
      } else {
        await this.reportBug({
          type: 'creek_api_error',
          severity: 'high',
          description: `Creek API failed with status ${response.status}`,
          location: '/api/creeks'
        });
        this.testResults.failed++;
      }
    } catch (error) {
      await this.reportBug({
        type: 'creek_failure',
        severity: 'high',
        description: `Creek test failed: ${error.message}`,
        location: '/api/creeks'
      });
      this.testResults.failed++;
    }
  }

  async testAdminAccess() {
    console.log('👑 Testing Admin Access (should be denied)...');
    this.testResults.total++;
    
    try {
      const response = await fetch(`${this.baseUrl}/admin/api/execution-status`, {
        headers: this.authToken ? { 'Authorization': `Bearer ${this.authToken}` } : {}
      });
      
      if (response.status === 403 || response.status === 401) {
        this.testResults.passed++;
        console.log('✅ Admin access correctly denied for regular user');
      } else {
        await this.reportBug({
          type: 'admin_access_vulnerability',
          severity: 'critical',
          description: `Regular user can access admin endpoints (status: ${response.status})`,
          location: '/admin/api/execution-status'
        });
        this.testResults.failed++;
      }
    } catch (error) {
      await this.reportBug({
        type: 'admin_access_test_failure',
        severity: 'medium',
        description: `Admin access test failed: ${error.message}`,
        location: '/admin/api/execution-status'
      });
      this.testResults.failed++;
    }
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      testType: 'manual_comprehensive',
      testUser: this.testUser.username,
      summary: {
        totalTests: this.testResults.total,
        passed: this.testResults.passed,
        failed: this.testResults.failed,
        successRate: this.testResults.total > 0 ? Math.round((this.testResults.passed / this.testResults.total) * 100) : 0,
        bugsFound: this.bugs.length
      },
      bugs: this.bugs,
      bugCategories: {
        bySeverity: {
          critical: this.bugs.filter(b => b.severity === 'critical').length,
          high: this.bugs.filter(b => b.severity === 'high').length,
          medium: this.bugs.filter(b => b.severity === 'medium').length,
          low: this.bugs.filter(b => b.severity === 'low').length
        },
        byType: this.bugs.reduce((acc, bug) => {
          acc[bug.type] = (acc[bug.type] || 0) + 1;
          return acc;
        }, {})
      },
      recommendations: this.generateRecommendations(),
      testCoverage: [
        'Home page loading',
        'API endpoint functionality', 
        'User authentication',
        'Tournament features',
        'Creek features',
        'Admin access security'
      ]
    };
    
    // Save report
    await fs.mkdir('testing-reports', { recursive: true });
    const filename = `manual-test-report-${Date.now()}.json`;
    await fs.writeFile(`testing-reports/${filename}`, JSON.stringify(report, null, 2));
    
    console.log(`📊 Manual test report generated: testing-reports/${filename}`);
    return report;
  }

  generateRecommendations() {
    const recommendations = [];
    
    const criticalBugs = this.bugs.filter(b => b.severity === 'critical');
    if (criticalBugs.length > 0) {
      recommendations.push({
        priority: 'Critical',
        action: 'Fix critical bugs immediately - these prevent core functionality',
        bugs: criticalBugs.map(b => b.description)
      });
    }
    
    const highBugs = this.bugs.filter(b => b.severity === 'high');
    if (highBugs.length > 0) {
      recommendations.push({
        priority: 'High',
        action: 'Address high-severity bugs - these impact user experience',
        bugs: highBugs.map(b => b.description)
      });
    }
    
    const authBugs = this.bugs.filter(b => b.type.includes('auth'));
    if (authBugs.length > 0) {
      recommendations.push({
        priority: 'Security',
        action: 'Review authentication and authorization systems',
        bugs: authBugs.map(b => b.description)
      });
    }
    
    return recommendations;
  }

  async run() {
    try {
      console.log('🤖 Starting Manual Comprehensive Testing...');
      
      await this.initialize();
      
      // Run all test suites
      await this.testHomePage();
      await this.authenticateUser();
      await this.testAPIEndpoints();
      await this.testUserFunctionality();
      await this.testTournamentFeatures();
      await this.testCreekFeatures();
      await this.testAdminAccess();
      
      // Generate final report
      const report = await this.generateReport();
      
      console.log('\n🎯 Manual Testing Complete!');
      console.log(`📊 Results: ${this.testResults.passed} passed, ${this.testResults.failed} failed, ${this.testResults.warnings} warnings`);
      console.log(`🐛 Bugs Found: ${this.bugs.length} total`);
      console.log(`📈 Success Rate: ${report.summary.successRate}%`);
      
      if (this.bugs.length > 0) {
        console.log('\n🚨 Issues Found:');
        this.bugs.forEach(bug => {
          console.log(`   ${bug.severity.toUpperCase()}: ${bug.description} (${bug.location})`);
        });
      }
      
      return report;
      
    } catch (error) {
      console.error('❌ Manual testing failed:', error);
      throw error;
    }
  }
}

// Execute testing if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const agent = new ManualTestingAgent();
  agent.run().catch(console.error);
}

export default ManualTestingAgent;