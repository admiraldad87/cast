#!/usr/bin/env node

/**
 * AI Testing Agent Runner
 * 
 * Command-line interface to run automated testing
 */

import AITestingAgent from './ai-testing-system.js';
import DemoTestingSystem from './demo-mode.js';
import fs from 'fs/promises';

async function main() {
  const args = process.argv.slice(2);
  const options = {
    baseUrl: 'http://localhost:5000',
    headless: true,
    scenarios: []
  };

  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--url':
        options.baseUrl = args[++i];
        break;
      case '--headless':
        options.headless = args[++i] === 'true';
        break;
      case '--scenarios':
        options.scenarios = args[++i].split(',');
        break;
      case '--help':
        console.log(`
AI Testing Agent - Automated Bug Discovery

Usage: node run-tests.js [options]

Options:
  --url <url>           Base URL to test (default: http://localhost:5000)
  --headless <bool>     Run browser in headless mode (default: true)
  --scenarios <list>    Comma-separated list of scenarios to test
  --help               Show this help message

Scenarios:
  user_authentication   Test login/logout flows and security
  tournament_creation   Test tournament creation workflow
  tournament_editing    Test tournament modification features
  cast_submission       Test fishing cast submission process
  payment_flows        Test payment processing (Bass Coins, PayPal)
  creek_management     Test creek data and favorites
  responsive_design    Test mobile/tablet compatibility
  api_edge_cases       Test API security and error handling

Examples:
  node run-tests.js --url http://localhost:5000
  node run-tests.js --scenarios user_authentication,tournament_creation
  node run-tests.js --headless false --url https://your-site.com
        `);
        process.exit(0);
        break;
    }
  }

  console.log('🚀 Starting AI Testing Agent...');
  console.log(`Target URL: ${options.baseUrl}`);
  console.log(`Headless mode: ${options.headless}`);

  try {
    const agent = new AITestingAgent({
      baseUrl: options.baseUrl,
      headless: options.headless,
      scenarios: options.scenarios
    });

    const report = await agent.run();

    // Display summary
    console.log('\n📊 Testing Summary:');
    console.log(`Duration: ${Math.round(report.sessionInfo.duration / 1000)}s`);
    console.log(`Total bugs found: ${report.sessionInfo.totalBugs}`);
    console.log(`Critical: ${report.bugSummary.critical}`);
    console.log(`High: ${report.bugSummary.high}`);
    console.log(`Medium: ${report.bugSummary.medium}`);
    console.log(`Low: ${report.bugSummary.low}`);

    // Display top issues
    if (report.detailedBugs.length > 0) {
      console.log('\n🔥 Top Priority Issues:');
      report.detailedBugs.slice(0, 5).forEach((bug, index) => {
        console.log(`${index + 1}. ${bug.type} - ${bug.description}`);
        console.log(`   Severity: ${bug.severity} | Location: ${bug.location || bug.url}`);
        if (bug.aiAnalysis) {
          console.log(`   Fix: ${bug.aiAnalysis.recommendedFix}`);
        }
        console.log('');
      });
    }

    // Display recommendations
    if (report.recommendations.length > 0) {
      console.log('💡 AI Recommendations:');
      report.recommendations.forEach((rec, index) => {
        console.log(`${index + 1}. [${rec.priority}] ${rec.category}: ${rec.action}`);
      });
    }

    console.log(`\n📁 Full report saved to: testing-agent/reports/`);
    
    // Generate human-readable report
    await generateHumanReport(report);

  } catch (error) {
    console.error('❌ Testing failed:', error.message);
    process.exit(1);
  }
}

async function generateHumanReport(report) {
  const timestamp = new Date().toISOString().split('T')[0];
  const humanReport = `
# AI Testing Report - ${timestamp}

## Executive Summary
- **Testing Duration**: ${Math.round(report.sessionInfo.duration / 1000)} seconds
- **Total Issues Found**: ${report.sessionInfo.totalBugs}
- **Critical Issues**: ${report.bugSummary.critical}
- **High Priority Issues**: ${report.bugSummary.high}
- **Medium Priority Issues**: ${report.bugSummary.medium}
- **Low Priority Issues**: ${report.bugSummary.low}

## Priority Issues Requiring Immediate Attention

${report.detailedBugs.filter(b => b.severity === 'critical' || b.severity === 'high').map((bug, index) => `
### ${index + 1}. ${bug.type.replace(/_/g, ' ').toUpperCase()}

**Description**: ${bug.description}
**Severity**: ${bug.severity.toUpperCase()}
**Location**: ${bug.location || bug.url}
**Expected Behavior**: ${bug.expectedBehavior || 'Not specified'}
**Actual Behavior**: ${bug.actualBehavior || 'See description'}

${bug.aiAnalysis ? `
**AI Analysis**:
- Root Cause: ${bug.aiAnalysis.rootCause}
- Impact: ${bug.aiAnalysis.impact}
- Recommended Fix: ${bug.aiAnalysis.recommendedFix}
- Testing Strategy: ${bug.aiAnalysis.testingStrategy}
` : ''}

**Screenshot**: ${bug.screenshot || 'Not available'}

---
`).join('')}

## Detailed Issue List

${report.detailedBugs.map((bug, index) => `
### Issue #${index + 1}: ${bug.type}
- **Severity**: ${bug.severity}
- **Description**: ${bug.description}
- **Location**: ${bug.location || bug.url}
- **Timestamp**: ${bug.timestamp}
- **Reproducibility Score**: ${bug.reproducibilityScore ? Math.round(bug.reproducibilityScore * 100) + '%' : 'Unknown'}
${bug.payload ? `- **Test Payload**: \`${bug.payload}\`` : ''}
${bug.errorMessage ? `- **Error Message**: ${bug.errorMessage}` : ''}
`).join('')}

## AI Recommendations

${report.recommendations.map((rec, index) => `
### ${index + 1}. ${rec.category} Improvements
**Priority**: ${rec.priority}
**Action Required**: ${rec.action}
**Related Issues**: ${rec.bugs.length} bug(s)
`).join('')}

## Testing Methodology

This report was generated by an AI-powered testing system that:

1. **Automated Navigation**: Systematically explored all major user flows
2. **Security Testing**: Attempted common attack vectors (SQL injection, XSS, etc.)
3. **Validation Testing**: Tested form validation and error handling
4. **Responsive Testing**: Verified mobile and tablet compatibility
5. **API Testing**: Checked endpoints for proper error handling and rate limiting
6. **AI Analysis**: Applied machine learning to prioritize and categorize issues

## Next Steps

1. **Immediate Actions**: Address all Critical and High severity issues
2. **Security Review**: Implement input validation and security measures
3. **User Experience**: Improve form validation and error messaging
4. **Performance**: Add rate limiting and optimize slow endpoints
5. **Testing**: Add automated tests to prevent regression

---

*Generated by AI Testing Agent on ${new Date().toISOString()}*
`;

  await fs.writeFile(`testing-agent/reports/human-report-${timestamp}.md`, humanReport);
  console.log(`📝 Human-readable report saved to: testing-agent/reports/human-report-${timestamp}.md`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}