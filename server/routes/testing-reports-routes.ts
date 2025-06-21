import { Router } from "express";
import { promises as fs } from "fs";
import path from "path";

const router = Router();

// Admin middleware
function requireAdmin(req: any, res: any, next: any) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: "Admin permission required" });
  }
  next();
}

// Get all testing reports from the testing-reports directory
router.get("/reports", requireAdmin, async (req, res) => {
  try {
    const reportsDir = path.join(process.cwd(), "testing-reports");
    
    // Check if directory exists
    try {
      await fs.access(reportsDir);
    } catch {
      return res.json({
        overview: {
          totalReports: 0,
          totalBugs: 0,
          openBugs: 0,
          patchedBugs: 0,
          severityCounts: {
            critical: 0,
            high: 0,
            medium: 0,
            low: 0
          }
        },
        recentReports: []
      });
    }

    const files = await fs.readdir(reportsDir);
    const reportFiles = files.filter(file => file.startsWith('report-') && file.endsWith('.json'));
    
    const reports = [];
    let totalBugs = 0;
    let openBugs = 0;
    let patchedBugs = 0;
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };

    for (const file of reportFiles.slice(-10)) { // Get last 10 reports
      try {
        const filePath = path.join(reportsDir, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const report = JSON.parse(content);
        
        reports.push({
          id: report.id,
          timestamp: report.timestamp,
          testType: report.testType,
          bugsFound: report.summary?.bugsFound || 0,
          totalTests: report.summary?.totalTests || 0,
          successRate: report.summary?.successRate || 0
        });

        // Count bugs by status and severity
        if (report.bugs && Array.isArray(report.bugs)) {
          totalBugs += report.bugs.length;
          
          report.bugs.forEach(bug => {
            if (bug.status === 'open') {
              openBugs++;
            } else if (bug.status === 'patched') {
              patchedBugs++;
            }
            
            if (severityCounts[bug.severity]) {
              severityCounts[bug.severity]++;
            }
          });
        }
      } catch (error) {
        console.error(`Error reading report ${file}:`, error);
      }
    }

    res.json({
      overview: {
        totalReports: reportFiles.length,
        totalBugs,
        openBugs,
        patchedBugs,
        severityCounts
      },
      recentReports: reports.reverse() // Most recent first
    });
  } catch (error) {
    console.error("Error fetching testing reports:", error);
    res.status(500).json({ error: "Failed to fetch testing reports" });
  }
});

// Get execution status
router.get("/execution-status", requireAdmin, async (req, res) => {
  try {
    // Check if there's a running test process (simplified check)
    const statusFile = path.join(process.cwd(), "testing-reports", "execution-status.json");
    
    try {
      const content = await fs.readFile(statusFile, 'utf-8');
      const status = JSON.parse(content);
      res.json(status);
    } catch {
      // Default status if file doesn't exist
      res.json({
        isRunning: false,
        lastRun: null,
        currentTest: null,
        progress: 0
      });
    }
  } catch (error) {
    console.error("Error fetching execution status:", error);
    res.status(500).json({ error: "Failed to fetch execution status" });
  }
});

// Get detailed report by ID
router.get("/reports/:reportId", requireAdmin, async (req, res) => {
  try {
    const { reportId } = req.params;
    const reportsDir = path.join(process.cwd(), "testing-reports");
    const filePath = path.join(reportsDir, `${reportId}.json`);
    
    const content = await fs.readFile(filePath, 'utf-8');
    const report = JSON.parse(content);
    
    res.json(report);
  } catch (error) {
    console.error(`Error fetching report ${req.params.reportId}:`, error);
    res.status(404).json({ error: "Report not found" });
  }
});

export { router as testingReportsRouter };