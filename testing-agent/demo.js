/**
 * AI Testing Agent Demo
 * 
 * Quick demonstration of the testing system capabilities
 */

import AITestingAgent from './ai-testing-system.js';

async function runDemo() {
  console.log('🚀 AI Testing Agent Demo');
  console.log('Testing your fishing platform for bugs and vulnerabilities...\n');

  const agent = new AITestingAgent({
    baseUrl: 'http://localhost:5000',
    headless: false // Show browser for demo
  });

  try {
    await agent.initialize();
    
    console.log('✅ Browser initialized');
    console.log('🔍 Starting bug discovery process...\n');

    // Run a focused test on tournament functionality
    console.log('📊 Testing tournament creation workflow...');
    await agent.testTournamentCreation();
    
    console.log('✏️ Testing tournament editing functionality...');
    await agent.testTournamentEditing();
    
    console.log('🔐 Testing authentication security...');
    await agent.testUserAuthentication();
    
    console.log('💳 Testing payment flows...');
    await agent.testPaymentFlows();

    // Run AI analysis
    console.log('🧠 Running AI analysis on discovered issues...');
    await agent.runQualityCheckerAgent();

    // Generate report
    const report = await agent.generateReport();
    
    // Display results
    console.log('\n📊 Demo Results:');
    console.log(`Bugs discovered: ${report.sessionInfo.totalBugs}`);
    console.log(`Critical issues: ${report.bugSummary.critical}`);
    console.log(`High priority: ${report.bugSummary.high}`);
    console.log(`Medium priority: ${report.bugSummary.medium}`);
    console.log(`Low priority: ${report.bugSummary.low}`);

    if (report.detailedBugs.length > 0) {
      console.log('\n🔥 Sample discovered issues:');
      report.detailedBugs.slice(0, 3).forEach((bug, index) => {
        console.log(`${index + 1}. ${bug.type}: ${bug.description}`);
        console.log(`   Location: ${bug.location || bug.url}`);
        console.log(`   Severity: ${bug.severity}`);
        if (bug.aiAnalysis && bug.aiAnalysis.recommendedFix) {
          console.log(`   AI Fix Recommendation: ${bug.aiAnalysis.recommendedFix}`);
        }
        console.log('');
      });
    }

    console.log('📁 Full reports saved to testing-agent/reports/');
    console.log('📸 Screenshots saved to testing-agent/screenshots/');
    
    return report;

  } catch (error) {
    console.error('❌ Demo failed:', error.message);
  } finally {
    await agent.cleanup();
  }
}

// Run demo if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runDemo()
    .then((report) => {
      if (report && report.sessionInfo.totalBugs > 0) {
        console.log('\n💡 The AI testing system has successfully identified issues in your application.');
        console.log('Review the generated reports for detailed analysis and fix recommendations.');
      } else {
        console.log('\n✅ No major issues discovered in this demo run.');
        console.log('The AI testing system is ready for comprehensive testing.');
      }
    })
    .catch(console.error);
}

export default runDemo;