#!/usr/bin/env node

/**
 * Demo Testing Runner
 * 
 * Generates sample test reports without browser dependencies
 */

import DemoTestingSystem from './demo-mode.js';

async function main() {
  console.log('🎭 Starting Demo Testing System...');
  
  try {
    const demoSystem = new DemoTestingSystem();
    const results = await demoSystem.run();
    
    if (results.success) {
      console.log(`✅ Demo testing completed! Generated ${results.bugsFound} sample issues.`);
      console.log(`📊 Report saved: ${results.reportFile}`);
      console.log(`⏱️  Duration: ${Math.round(results.duration / 1000)}s`);
      console.log('📁 Reports available in testing-agent/reports/');
    } else {
      console.log('❌ Demo testing failed.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Demo testing failed:', error.message);
    process.exit(1);
  }
}

main();