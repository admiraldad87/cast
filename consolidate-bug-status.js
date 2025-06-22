/**
 * Bug Status Consolidation Script
 * Changes all 'patched' bug statuses to 'fixed' across all testing reports
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function consolidateBugStatus() {
  try {
    const reportsDir = path.join(__dirname, 'testing-reports');
    const files = await fs.readdir(reportsDir);
    const reportFiles = files.filter(f => f.startsWith('report-') && f.endsWith('.json'));
    
    console.log(`Consolidating bug statuses in ${reportFiles.length} testing reports...`);
    
    let totalReportsUpdated = 0;
    let totalBugsChanged = 0;
    
    for (const filename of reportFiles) {
      const filepath = path.join(reportsDir, filename);
      const content = await fs.readFile(filepath, 'utf8');
      const report = JSON.parse(content);
      
      if (!report.bugs || !Array.isArray(report.bugs)) {
        continue;
      }
      
      let reportChanged = false;
      let bugsChangedInReport = 0;
      
      // Update all 'patched' statuses to 'fixed'
      report.bugs.forEach(bug => {
        if (bug.status === 'patched') {
          bug.status = 'fixed';
          reportChanged = true;
          bugsChangedInReport++;
          totalBugsChanged++;
        }
      });
      
      if (reportChanged) {
        // Update summary counts if they exist
        if (report.summary) {
          const openBugs = report.bugs.filter(bug => bug.status !== 'fixed').length;
          const fixedBugs = report.bugs.filter(bug => bug.status === 'fixed').length;
          
          report.summary.openBugs = openBugs;
          report.summary.patchedBugs = fixedBugs; // Keep the field name for compatibility
          report.summary.lastUpdated = new Date().toISOString();
        }
        
        // Write updated report
        await fs.writeFile(filepath, JSON.stringify(report, null, 2));
        totalReportsUpdated++;
        
        console.log(`✓ Updated ${filename}: changed ${bugsChangedInReport} bugs from 'patched' to 'fixed'`);
      }
    }
    
    console.log(`\n🎯 Bug Status Consolidation Complete:`);
    console.log(`   Reports updated: ${totalReportsUpdated}`);
    console.log(`   Bugs changed from 'patched' to 'fixed': ${totalBugsChanged}`);
    
    return { totalReportsUpdated, totalBugsChanged };
    
  } catch (error) {
    console.error('Error consolidating bug statuses:', error);
    throw error;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  consolidateBugStatus()
    .then((result) => {
      if (result.totalBugsChanged > 0) {
        console.log('\n✅ Bug status consolidation completed successfully');
      } else {
        console.log('\n✅ No patched bugs found - all statuses are already consistent!');
      }
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Bug status consolidation failed:', error);
      process.exit(1);
    });
}

export { consolidateBugStatus };