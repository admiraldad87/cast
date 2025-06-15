/**
 * Admin Dashboard Demo
 * 
 * Demonstrates the admin backend functionality with sample data
 */

import fetch from 'node-fetch';

const ADMIN_URL = 'http://localhost:3001';

async function demonstrateAdminFeatures() {
  console.log('📊 AI Testing Reports Admin Dashboard Demo');
  console.log('==========================================\n');

  try {
    // Test dashboard overview
    console.log('1. Dashboard Overview:');
    const dashboardResponse = await fetch(`${ADMIN_URL}/api/dashboard`);
    const dashboard = await dashboardResponse.json();
    
    console.log(`   Total Reports: ${dashboard.overview.totalReports}`);
    console.log(`   Total Bugs: ${dashboard.overview.totalBugs}`);
    console.log(`   Critical Issues: ${dashboard.overview.severityCounts.critical}`);
    console.log(`   High Priority: ${dashboard.overview.severityCounts.high}`);
    console.log(`   Medium Priority: ${dashboard.overview.severityCounts.medium}`);
    console.log(`   Low Priority: ${dashboard.overview.severityCounts.low}\n`);

    // Test search functionality
    console.log('2. Bug Search Examples:');
    
    // Search for tournament-related bugs
    const tournamentBugs = await fetch(`${ADMIN_URL}/api/bugs/search?query=tournament`);
    const tournamentResults = await tournamentBugs.json();
    console.log(`   Tournament bugs found: ${tournamentResults.length}`);
    
    // Search for high severity bugs
    const highSeverityBugs = await fetch(`${ADMIN_URL}/api/bugs/search?severity=high`);
    const highResults = await highSeverityBugs.json();
    console.log(`   High severity bugs: ${highResults.length}`);
    
    // Search for validation issues
    const validationBugs = await fetch(`${ADMIN_URL}/api/bugs/search?query=validation`);
    const validationResults = await validationBugs.json();
    console.log(`   Validation-related bugs: ${validationResults.length}\n`);

    // Show sample bug details
    if (highResults.length > 0) {
      console.log('3. Sample High Priority Bug:');
      const bug = highResults[0];
      console.log(`   Type: ${bug.type}`);
      console.log(`   Description: ${bug.description}`);
      console.log(`   Location: ${bug.location}`);
      console.log(`   AI Fix: ${bug.aiAnalysis?.recommendedFix || 'N/A'}\n`);
    }

    // Test statistics
    console.log('4. Statistics Summary:');
    const statsResponse = await fetch(`${ADMIN_URL}/api/statistics`);
    const stats = await statsResponse.json();
    
    console.log(`   Average bugs per report: ${stats.averageBugsPerReport}`);
    console.log('   Top bug types:');
    Object.entries(stats.typeCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .forEach(([type, count]) => {
        console.log(`     - ${type.replace(/_/g, ' ')}: ${count}`);
      });

    console.log('\n5. Available Admin Features:');
    console.log('   ✓ Web dashboard at http://localhost:3001');
    console.log('   ✓ Interactive charts and visualizations');
    console.log('   ✓ Advanced search and filtering');
    console.log('   ✓ CSV export functionality');
    console.log('   ✓ Screenshot viewing');
    console.log('   ✓ AI-powered fix recommendations');
    console.log('   ✓ Real-time bug priority scoring');

    console.log('\n📋 Admin Dashboard Access:');
    console.log('   URL: http://localhost:3001');
    console.log('   Features: Dashboard, Reports, Search, Export');
    console.log('   API: Full REST API for integration');

  } catch (error) {
    console.error('Demo failed - Admin server may not be running:', error.message);
    console.log('\nTo start the admin server:');
    console.log('  cd testing-agent');
    console.log('  npm run admin');
  }
}

demonstrateAdminFeatures();