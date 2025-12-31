import { Router } from "express";
import path from "path";
import { globalDeduplicator } from "../utils/bug-deduplication.js";
import { requireAdmin } from "../middleware/session-auth";
import { testingReports } from "../../shared/schema.js";

// In development allow admin routes without authentication to simplify local testing
const maybeRequireAdmin = process.env.NODE_ENV === 'production' ? requireAdmin : ((req, res, next) => next());

const router = Router();

// Execution status tracking
let executionStatus = {
  isRunning: false,
  lastExecution: null as string | null,
  lastResult: null as any,
  currentJobId: null as string | null
};

// Manual test results storage
const manualTestResults: any[] = [];

// Initialize deduplicator with existing bugs
let deduplicatorInitialized = false;
async function initializeDeduplicator() {
  if (!deduplicatorInitialized) {
    const reportsDir = path.join(process.cwd(), "testing-reports");
    await globalDeduplicator.loadExistingBugs(reportsDir);
    deduplicatorInitialized = true;
  }
}

async function deduplicateBug(bug: any): Promise<any> {
  try {
    await initializeDeduplicator();
    return globalDeduplicator.deduplicate(bug);
  } catch (error: any) {
    console.error('Bug deduplication error:', error.message);
    return bug; // Return original if deduplication fails
  }
}

// Get all testing reports from the database
router.get("/reports", maybeRequireAdmin, async (req, res) => {
  try {
    const { db } = await import("../../db/index.js");

    // Query reports from database
    const reportsResult = await db.select().from(testingReports).orderBy(testingReports.timestamp);

    const reports = [];
    let totalBugs = 0;
    let openBugs = 0;
    let patchedBugs = 0;
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };

    for (const dbReport of reportsResult) {
      try {
        const report = dbReport.reportData as any;

        reports.push({
          id: dbReport.reportId,
          filename: `${dbReport.reportId}.json`,
          timestamp: dbReport.timestamp?.toISOString() || report.timestamp,
          testType: dbReport.testType,
          bugsFound: dbReport.bugsFound,
          totalTests: dbReport.totalTests,
          successRate: dbReport.successRate,
          bugs: report.bugs || [],
          summary: report.bugSummary || {}
        });

        // Count bugs by status and severity
        if (report.bugs && Array.isArray(report.bugs)) {
          totalBugs += report.bugs.length;

          report.bugs.forEach((bug: any) => {
            if (bug.status === 'open') {
              openBugs++;
            } else if (bug.status === 'patched') {
              patchedBugs++;
            }

            if (bug.severity && severityCounts[bug.severity as keyof typeof severityCounts] !== undefined) {
              severityCounts[bug.severity as keyof typeof severityCounts]++;
            }
          });
        }
      } catch (error: any) {
        console.error(`Error parsing report ${dbReport.reportId}:`, error.message);
      }
    }

    // Prevent client caching of admin reports and include a cache-buster
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('X-Cache-Buster', Date.now().toString());

    reports.reverse();
    const averageBugsPerReport = reports.length > 0 ? Math.round((totalBugs / reports.length) * 10) / 10 : 0;

    res.json({
      overview: {
        totalReports: reportsResult.length,
        totalBugs,
        openBugs,
        patchedBugs,
        severityCounts,
        averageBugsPerReport
      },
      recentReports: reports
    });
  } catch (error: any) {
    console.error("Error fetching testing reports:", error);
    if (process.env.NODE_ENV !== 'production') {
      try {
        const fs = await import('fs');
        const out = `[${new Date().toISOString()}] Error fetching testing reports:\n${error.stack || String(error)}\n\n`;
        fs.appendFileSync('C:\\Windows\\Temp\\testing_reports_error.log', out);
      } catch (e) {
        console.error('Failed to write debug error file:', e);
      }
      // In dev return details to help debugging
      res.status(500).json({ error: 'Failed to fetch testing reports', details: String(error) });
    } else {
      // Production: don't leak internals
      res.status(500).json({ error: 'Failed to fetch testing reports' });
    }
  }
});

// Dev-only unauthenticated reports endpoint (useful when session/JWT plumbing isn't available locally)
if (process.env.NODE_ENV !== 'production') {
  router.get('/dev/reports', async (req, res) => {
    try {
      const { db } = await import("../../db/index.js");

      const reportsResult = await db.select().from(testingReports).orderBy(testingReports.timestamp);

      const reports = [];
      let totalBugs = 0;
      let openBugs = 0;
      let patchedBugs = 0;
      const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };

      for (const dbReport of reportsResult) {
        try {
          const report = dbReport.reportData as any;

          reports.push({
            id: dbReport.reportId,
            filename: `${dbReport.reportId}.json`,
            timestamp: dbReport.timestamp?.toISOString() || report.timestamp,
            testType: dbReport.testType,
            bugsFound: dbReport.bugsFound,
            totalTests: dbReport.totalTests,
            successRate: dbReport.successRate,
            bugs: report.bugs || [],
            summary: report.bugSummary || {}
          });

          if (report.bugs && Array.isArray(report.bugs)) {
            totalBugs += report.bugs.length;

            report.bugs.forEach((bug: any) => {
              if (bug.status === 'open') {
                openBugs++;
              } else if (bug.status === 'patched') {
                patchedBugs++;
              }

              if (bug.severity && severityCounts[bug.severity as keyof typeof severityCounts] !== undefined) {
                severityCounts[bug.severity as keyof typeof severityCounts]++;
              }
            });
          }
        } catch (error: any) {
          console.error(`Error parsing report ${dbReport.reportId}:`, error.message);
        }
      }

      res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      res.set('X-Cache-Buster', Date.now().toString());

      reports.reverse();
      const averageBugsPerReport = reports.length > 0 ? Math.round((totalBugs / reports.length) * 10) / 10 : 0;

      res.json({
        overview: {
          totalReports: reportsResult.length,
          totalBugs,
          openBugs,
          patchedBugs,
          severityCounts,
          averageBugsPerReport
        },
        recentReports: reports
      });
    } catch (error: any) {
        console.error("Error fetching testing reports (dev):", error);
        if (process.env.NODE_ENV !== 'production') {
          try {
            const fs = await import('fs');
            const out = `[{new Date().toISOString()}] Error fetching testing reports (dev):\n${error.stack || String(error)}\n\n`;
            fs.appendFileSync('C:\\Windows\\Temp\\testing_reports_error.log', out);
          } catch (e) {
            console.error('Failed to write debug error file:', e);
          }
          res.status(500).json({ error: 'Failed to fetch testing reports (dev)', details: String(error) });
        } else {
          res.status(500).json({ error: 'Failed to fetch testing reports (dev)' });
        }
    }
  });
}

// Get execution status
router.get("/execution-status", maybeRequireAdmin, async (req, res) => {
  try {
    const { db } = await import("../../db/index.js");
    const rows = await db.select().from(testingReports).where(testingReports.reportId.eq('execution-status')).limit(1);
    if (rows && rows.length > 0) {
      const row = rows[0];
      return res.json(row.reportData || { isRunning: false, lastRun: null, currentTest: null, progress: 0 });
    }

    // Default if not set
    res.json({ isRunning: false, lastRun: null, currentTest: null, progress: 0 });
  } catch (error: any) {
    console.error("Error fetching execution status:", error.message);
    res.status(500).json({ error: "Failed to fetch execution status" });
  }
});

// Get detailed report by ID
router.get("/reports/:reportId", maybeRequireAdmin, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { db } = await import("../../db/index.js");

    // Query specific report from database
    const reportResult = await db.select().from(testingReports).where(testingReports.reportId.eq(reportId)).limit(1);

    if (reportResult.length === 0) {
      return res.status(404).json({ error: "Report not found" });
    }

    const dbReport = reportResult[0];
    const report = dbReport.reportData as any;

    res.json({
      id: dbReport.reportId,
      filename: `${dbReport.reportId}.json`,
      timestamp: dbReport.timestamp?.toISOString() || report.timestamp,
      testType: dbReport.testType,
      bugsFound: dbReport.bugsFound,
      totalTests: dbReport.totalTests,
      successRate: dbReport.successRate,
      bugs: report.bugs || [],
      summary: report.bugSummary || {},
      ...report // Include any additional report data
    });
  } catch (error: any) {
    console.error(`Error fetching report ${req.params.reportId}:`, error.message);
    res.status(500).json({ error: "Failed to fetch report" });
  }
});

// Run manual test endpoint
router.post("/run-manual-test", maybeRequireAdmin, async (req, res) => {
  try {
    const { testType, instructions, timestamp } = req.body;
    
    if (!testType || !instructions) {
      return res.status(400).json({ error: "Test type and instructions are required" });
    }

    // Update execution status
    executionStatus = {
      isRunning: true,
      lastExecution: new Date().toISOString(),
      lastResult: null,
      currentJobId: `manual-${Date.now()}`
    };

    // Simulate manual test execution (in a real system, this would trigger actual testing)
    setTimeout(async () => {
      try {
        const mockResult = {
          success: true,
          exitCode: 0,
          output: `Manual test "${testType}" completed successfully`,
          timestamp: new Date().toISOString(),
          reportFile: `manual-test-${Date.now()}.json`
        };

        executionStatus = {
          isRunning: false,
          lastExecution: executionStatus.lastExecution,
          lastResult: mockResult,
          currentJobId: null
        };

        // Persist execution status to DB under report_id 'execution-status'
        try {
          const { db } = await import("../../db/index.js");
          await db
            .insert(testingReports)
            .values({ reportId: 'execution-status', timestamp: new Date(), testType: 'execution-status', instructions: null, bugsFound: 0, totalTests: 0, successRate: null, reportData: executionStatus })
            .onConflictDoUpdate({ target: testingReports.reportId, set: { reportData: executionStatus, timestamp: new Date() } });
        } catch (dbErr) {
          console.error('Failed to persist execution status to DB:', dbErr.message || dbErr);
        }
      } catch (error: any) {
        executionStatus = {
          isRunning: false,
          lastExecution: executionStatus.lastExecution,
          lastResult: {
            success: false,
            exitCode: 1,
            output: `Manual test failed: ${error.message}`,
            timestamp: new Date().toISOString()
          },
          currentJobId: null
        };
      }
    }, 3000);

    res.json({ message: "Manual test started", jobId: executionStatus.currentJobId });
  } catch (error: any) {
    console.error("Error running manual test:", error.message);
    res.status(500).json({ error: "Failed to run manual test" });
  }
});

// Add note to bug
router.post("/bug-note", maybeRequireAdmin, async (req, res) => {
  try {
    const { bugId, reportFilename, note, timestamp } = req.body;
    
    if (!bugId || !reportFilename || !note) {
      return res.status(400).json({ error: "Bug ID, report filename, and note are required" });
    }
    // DB-backed note addition
    const reportId = String(reportFilename).replace(/\.json$/i, '');
    const { db } = await import("../../db/index.js");

    const rows = await db.select().from(testingReports).where(testingReports.reportId.eq(reportId)).limit(1);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Report not found in database' });
    }

    const dbReport = rows[0];
    const reportData: any = dbReport.reportData || {};

    if (!reportData.bugs || !Array.isArray(reportData.bugs)) {
      return res.status(404).json({ error: 'No bugs in report data' });
    }

    const bug = reportData.bugs.find((b: any) => b.id === bugId);
    if (!bug) {
      return res.status(404).json({ error: 'Bug not found in report data' });
    }

    if (!bug.notes) bug.notes = [];
    bug.notes.push({ text: note, timestamp: timestamp || new Date().toISOString(), author: req.user?.username || 'admin' });

    // Persist back to DB
    await db.update(testingReports).set({ reportData: reportData }).where(testingReports.reportId.eq(reportId));

    res.json({ message: 'Note added successfully' });
  } catch (error: any) {
    console.error("Error adding bug note:", error.message);
    res.status(500).json({ error: "Failed to add note" });
  }
});

// Mark bug as fixed (DB-backed)
router.post("/mark-fixed", maybeRequireAdmin, async (req, res) => {
  try {
    const { bugId, reportFilename, fixNotes, timestamp } = req.body;

    if (!bugId || !reportFilename || !fixNotes) {
      return res.status(400).json({ error: "Bug ID, report filename, and fix notes are required" });
    }

    // Derive reportId from filename (strip .json if present)
    const reportId = String(reportFilename).replace(/\.json$/i, '');

    const { db } = await import("../../db/index.js");

    // Fetch the report row
    const reportRows = await db.select().from(testingReports).where(testingReports.reportId.eq(reportId)).limit(1);
    if (!reportRows || reportRows.length === 0) {
      return res.status(404).json({ error: "Report not found in database" });
    }

    const dbReport = reportRows[0];
    const reportData: any = dbReport.reportData || {};

    if (!reportData.bugs || !Array.isArray(reportData.bugs)) {
      return res.status(404).json({ error: "No bugs in report" });
    }

    const bug = reportData.bugs.find((b: any) => b.id === bugId);
    if (!bug) {
      return res.status(404).json({ error: "Bug not found" });
    }

    // Update bug fields
    bug.status = 'fixed';
    bug.fixNotes = fixNotes;
    bug.fixedAt = timestamp || new Date().toISOString();
    bug.fixedBy = req.user?.username || 'admin';

    // Recompute summary and counts
    reportData.bugSummary = reportData.bugSummary || {};
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    let totalBugs = 0;
    let patchedBugs = 0;
    let openBugs = 0;

    for (const b of reportData.bugs) {
      totalBugs += 1;
      const sev = (b.severity || '').toLowerCase();
      if (severityCounts.hasOwnProperty(sev)) {
        severityCounts[sev as keyof typeof severityCounts]++;
      }
      if (b.status === 'fixed' || b.status === 'patched') patchedBugs++;
      else if (b.status === 'open' || !b.status) openBugs++;
    }

    reportData.bugSummary.total = totalBugs;
    reportData.bugSummary.critical = severityCounts.critical;
    reportData.bugSummary.high = severityCounts.high;
    reportData.bugSummary.medium = severityCounts.medium;
    reportData.bugSummary.low = severityCounts.low;

    // Persist updated reportData and bugsFound count back to DB
    await db.update(testingReports).set({ reportData: reportData, bugsFound: totalBugs }).where(testingReports.reportId.eq(reportId));

    res.json({
      message: "Bug marked as fixed in database",
      verification: {
        isFixed: true,
        verificationDate: new Date().toISOString()
      }
    });
  } catch (error: any) {
    console.error("Error marking bug as fixed (DB):", error.message || error);
    res.status(500).json({ error: "Failed to mark bug as fixed" });
  }
  });

export const testingReportsRouter = router;
export default router;