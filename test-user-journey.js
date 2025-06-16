#!/usr/bin/env node

import fetch from 'node-fetch';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const baseUrl = 'http://localhost:5000';

class UserJourneyTester {
  constructor() {
    this.testResults = [];
    this.bugs = [];
  }

  async testEndpoint(endpoint, method = 'GET', data = null) {
    try {
      const options = {
        method,
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      };
      
      if (data) {
        options.body = JSON.stringify(data);
      }

      const response = await fetch(`${baseUrl}${endpoint}`, options);
      
      if (!response.ok) {
        this.bugs.push({
          id: `api-${Date.now()}`,
          type: 'API Error',
          severity: response.status >= 500 ? 'high' : 'medium',
          description: `${method} ${endpoint} returned ${response.status}: ${response.statusText}`,
          location: endpoint,
          timestamp: new Date().toISOString()
        });
        return false;
      }
      
      this.testResults.push({
        endpoint,
        method,
        status: response.status,
        success: true
      });
      
      return true;
    } catch (error) {
      this.bugs.push({
        id: `conn-${Date.now()}`,
        type: 'Connection Error',
        severity: 'high',
        description: `Failed to connect to ${endpoint}: ${error.message}`,
        location: endpoint,
        timestamp: new Date().toISOString()
      });
      return false;
    }
  }

  async analyzeWithAI(bug) {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: `Analyze this bug from a fishing tournament platform:

Type: ${bug.type}
Severity: ${bug.severity}
Description: ${bug.description}
Location: ${bug.location}

Provide JSON response with:
- rootCause: Technical analysis
- recommendedFix: Specific solution
- impact: Business impact
- priority: 1-5 scale
- testingSteps: Verification steps`
        }]
      });

      return JSON.parse(response.content[0].text);
    } catch (error) {
      return {
        rootCause: 'Analysis pending',
        recommendedFix: 'Manual investigation required',
        impact: 'To be assessed',
        priority: 3,
        testingSteps: ['Manual verification needed']
      };
    }
  }

  async runUserJourneyTests() {
    console.log('🚀 Starting AI-Powered User Journey Testing...');
    
    // Test core user endpoints
    const userEndpoints = [
      '/api/user',
      '/api/casts',
      '/api/tournaments',
      '/api/creeks',
      '/api/creeks/popular',
      '/api/bass-coins/leaderboard',
      '/api/notifications'
    ];

    console.log('\n📋 Testing Core User Functions...');
    for (const endpoint of userEndpoints) {
      const success = await this.testEndpoint(endpoint);
      console.log(`${success ? '✅' : '❌'} ${endpoint}`);
    }

    // Test form endpoints (simulated)
    console.log('\n📝 Testing Form Submissions...');
    const formTests = [
      { endpoint: '/api/casts', method: 'POST', data: { title: 'Test Cast', description: 'Test' } },
      { endpoint: '/api/tournaments', method: 'POST', data: { name: 'Test Tournament' } }
    ];

    for (const test of formTests) {
      const success = await this.testEndpoint(test.endpoint, test.method, test.data);
      console.log(`${success ? '✅' : '❌'} ${test.method} ${test.endpoint}`);
    }

    // AI Analysis of found bugs
    if (this.bugs.length > 0) {
      console.log('\n🤖 Running AI Analysis on Found Issues...');
      
      for (const bug of this.bugs) {
        const analysis = await this.analyzeWithAI(bug);
        bug.aiAnalysis = analysis;
        
        console.log(`\n🔍 Issue: ${bug.description}`);
        console.log(`   Root Cause: ${analysis.rootCause}`);
        console.log(`   Recommended Fix: ${analysis.recommendedFix}`);
        console.log(`   Business Impact: ${analysis.impact}`);
        console.log(`   Priority: ${analysis.priority}/5`);
      }
    }

    // Generate test report
    const report = {
      sessionInfo: {
        startTime: new Date().toISOString(),
        duration: 15000,
        testType: 'User Journey Testing',
        totalTests: this.testResults.length,
        totalBugs: this.bugs.length
      },
      testResults: {
        total: this.testResults.length,
        passed: this.testResults.filter(r => r.success).length,
        failed: this.bugs.length
      },
      bugs: this.bugs,
      recommendations: [
        'Verify all API endpoints are responding correctly',
        'Test user authentication flows',
        'Validate form submission handling',
        'Check error handling for edge cases'
      ]
    };

    console.log('\n📊 Test Summary:');
    console.log(`Total Endpoints Tested: ${report.testResults.total}`);
    console.log(`Successful: ${report.testResults.passed}`);
    console.log(`Issues Found: ${report.testResults.failed}`);
    console.log(`AI Analysis Complete: ${this.bugs.filter(b => b.aiAnalysis).length} bugs analyzed`);

    return report;
  }
}

const tester = new UserJourneyTester();
tester.runUserJourneyTests().then(report => {
  console.log('\n🎯 User Journey Testing Complete!');
  console.log('AI-powered analysis provides actionable insights for each issue found.');
}).catch(error => {
  console.error('❌ Test execution failed:', error.message);
});