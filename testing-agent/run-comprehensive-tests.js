#!/usr/bin/env node

/**
 * Comprehensive Real Browser Testing Runner
 * Executes the full testing suite with real browser automation
 */

import ComprehensiveTestingAgent from './comprehensive-testing-system.js';

async function runComprehensiveTests() {
  console.log('🎯 Starting Comprehensive Real Browser Testing Suite...');
  
  const agent = new ComprehensiveTestingAgent();
  
  try {
    const report = await agent.run();
    
    // Output summary for the backend
    console.log('\n=== TESTING COMPLETE ===');
    console.log(`Total Tests: ${report.testResults.total}`);
    console.log(`Passed: ${report.testResults.passed}`);
    console.log(`Failed: ${report.testResults.failed}`);
    console.log(`Total Bugs Found: ${report.bugSummary.total}`);
    console.log(`Critical: ${report.bugSummary.critical}`);
    console.log(`High: ${report.bugSummary.high}`);
    console.log(`Medium: ${report.bugSummary.medium}`);
    console.log(`Low: ${report.bugSummary.low}`);
    
    // Output JSON for backend parsing
    console.log('\n=== JSON_REPORT_START ===');
    console.log(JSON.stringify(report, null, 2));
    console.log('=== JSON_REPORT_END ===');
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Testing failed:', error.message);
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
  }
}

runComprehensiveTests();