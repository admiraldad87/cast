#!/usr/bin/env node

import Anthropic from '@anthropic-ai/sdk';
import fetch from 'node-fetch';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

class AIAnalysisDemo {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.findings = [];
  }

  async analyzeWithAI(issue) {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514', // the newest Anthropic model is "claude-sonnet-4-20250514" which was released May 14, 2025. Use this by default unless user has already selected claude-3-7-sonnet-20250219
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: `As an expert software tester analyzing a fishing tournament platform, provide analysis for this issue:

Issue: ${issue.description}
Type: ${issue.type}
Severity: ${issue.severity}

Please provide:
1. Root cause analysis
2. Business impact assessment
3. Recommended priority level
4. Suggested fix approach

Format as JSON with fields: rootCause, businessImpact, priority, suggestedFix`
        }]
      });

      return JSON.parse(response.content[0].text);
    } catch (error) {
      return {
        rootCause: 'AI analysis unavailable',
        businessImpact: 'Manual assessment required',
        priority: issue.severity,
        suggestedFix: 'Manual investigation needed'
      };
    }
  }

  async checkEndpoint(endpoint) {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        timeout: 5000
      });
      
      if (!response.ok) {
        return {
          type: 'endpoint_error',
          severity: response.status >= 500 ? 'high' : 'medium',
          description: `API endpoint ${endpoint} returned ${response.status}`,
          endpoint
        };
      }
      
      return null;
    } catch (error) {
      return {
        type: 'connection_error',
        severity: 'high',
        description: `Failed to connect to ${endpoint}: ${error.message}`,
        endpoint
      };
    }
  }

  async generateSmartTestScenarios() {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 800,
        messages: [{
          role: 'user',
          content: `Generate 5 intelligent test scenarios for a fishing tournament platform with features like:
- Tournament registration and management
- Cast submission with photo verification
- Creek exploration and favorites
- Payment processing (Stripe, PayPal, BASS COINS)
- User authentication and profiles
- Administrative controls

For each scenario, provide:
- name: Brief test name
- description: What to test
- expectedBehavior: What should happen
- riskLevel: high/medium/low
- businessImpact: Why this matters

Format as JSON array.`
        }]
      });

      return JSON.parse(response.content[0].text);
    } catch (error) {
      return [{
        name: 'Basic Platform Access',
        description: 'Verify platform loads correctly',
        expectedBehavior: 'Homepage displays without errors',
        riskLevel: 'high',
        businessImpact: 'Users cannot access the platform'
      }];
    }
  }

  async runAnalysis() {
    console.log('Starting AI-Powered Analysis Demo...');
    
    // Generate smart test scenarios
    console.log('\nGenerating AI test scenarios...');
    const scenarios = await this.generateSmartTestScenarios();
    console.log(`Generated ${scenarios.length} intelligent test scenarios:`);
    
    scenarios.forEach((scenario, i) => {
      console.log(`${i + 1}. ${scenario.name} (${scenario.riskLevel} risk)`);
      console.log(`   ${scenario.description}`);
    });

    // Test key endpoints
    console.log('\nTesting critical endpoints...');
    const endpoints = ['/api/user', '/api/tournaments', '/api/casts', '/api/creeks'];
    
    for (const endpoint of endpoints) {
      const issue = await this.checkEndpoint(endpoint);
      if (issue) {
        this.findings.push(issue);
        console.log(`Found issue: ${issue.description}`);
      } else {
        console.log(`✓ ${endpoint} responding correctly`);
      }
    }

    // AI analysis of findings
    if (this.findings.length > 0) {
      console.log('\nRunning AI analysis on findings...');
      
      for (const finding of this.findings) {
        const analysis = await this.analyzeWithAI(finding);
        console.log(`\nAI Analysis for: ${finding.description}`);
        console.log(`Root Cause: ${analysis.rootCause}`);
        console.log(`Business Impact: ${analysis.businessImpact}`);
        console.log(`Priority: ${analysis.priority}`);
        console.log(`Suggested Fix: ${analysis.suggestedFix}`);
      }
    } else {
      console.log('\nNo critical issues detected. Platform appears stable.');
    }

    // Generate overall assessment
    console.log('\nGenerating AI-powered platform assessment...');
    const assessment = await this.generatePlatformAssessment();
    console.log(assessment);

    return {
      scenarios: scenarios.length,
      issues: this.findings.length,
      recommendations: assessment
    };
  }

  async generatePlatformAssessment() {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        messages: [{
          role: 'user',
          content: `Based on testing a fishing tournament platform with ${this.findings.length} issues found, provide a brief quality assessment and 3 key recommendations for improvement. Focus on user experience and business continuity.`
        }]
      });

      return response.content[0].text;
    } catch (error) {
      return 'Platform assessment complete. Manual review recommended for detailed insights.';
    }
  }
}

const demo = new AIAnalysisDemo();
demo.runAnalysis().then(results => {
  console.log(`\nDemo complete: ${results.scenarios} scenarios generated, ${results.issues} issues analyzed`);
}).catch(error => {
  console.error('Demo failed:', error.message);
});