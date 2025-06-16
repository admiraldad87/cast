#!/usr/bin/env node

import ComprehensiveTestingAgent from './testing-agent/comprehensive-testing-system.js';

async function runAITest() {
  console.log('🤖 Starting AI-Powered Testing Agent...');
  
  const agent = new ComprehensiveTestingAgent();
  
  try {
    // Run the comprehensive test
    const report = await agent.run();
    
    console.log('\n📊 AI Testing Results:');
    console.log(`Total tests: ${report.testResults.total}`);
    console.log(`Passed: ${report.testResults.passed}`);
    console.log(`Failed: ${report.testResults.failed}`);
    console.log(`Bugs found: ${report.bugs.length}`);
    
    if (report.aiInsights) {
      console.log(`\n🤖 AI Quality Score: ${report.aiInsights.qualityScore}`);
      console.log(`AI Recommendations: ${report.aiInsights.recommendations.length}`);
    }
    
    // Show sample bugs found
    if (report.bugs.length > 0) {
      console.log('\n🐛 Sample Issues Found:');
      report.bugs.slice(0, 3).forEach((bug, i) => {
        console.log(`${i + 1}. ${bug.description} (${bug.severity})`);
      });
    }
    
    console.log(`\n📄 Full report saved to: ${report.reportPath}`);
    
  } catch (error) {
    console.error('❌ Testing failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

runAITest();