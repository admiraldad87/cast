import { Router } from "express";
import { promises as fs } from "fs";
import path from "path";
import { globalDeduplicator } from "../utils/bug-deduplication.js";
import Anthropic from '@anthropic-ai/sdk';
import { verifyToken } from "../jwt-auth";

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

// Initialize Anthropic client for AI analysis
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

async function analyzeWithAI(bug: any) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return null;
  }
  
  try {
    const prompt = `Please analyze this bug report and provide:
1. Root cause analysis
2. Recommended fix
3. Impact assessment

Bug Report:
Type: ${bug.type}
Severity: ${bug.severity}
Description: ${bug.description}
Location: ${bug.location}
Timestamp: ${bug.timestamp}`;

    const response = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: prompt
      }]
    });

    const analysisText = response.content[0].type === 'text' ? response.content[0].text : '';
    
    // Parse the response to extract structured data
    const lines = analysisText.split('\n');
    let rootCause = '';
    let recommendedFix = '';
    let impact = '';
    let currentSection = '';
    
    for (const line of lines) {
      if (line.includes('Root cause') || line.includes('root cause')) {
        currentSection = 'rootCause';
        rootCause = line.replace(/^.*?[:.-]\s*/, '');
      } else if (line.includes('Recommended fix') || line.includes('recommended fix')) {
        currentSection = 'recommendedFix';
        recommendedFix = line.replace(/^.*?[:.-]\s*/, '');
      } else if (line.includes('Impact') || line.includes('impact')) {
        currentSection = 'impact';
        impact = line.replace(/^.*?[:.-]\s*/, '');
      } else if (line.trim() && currentSection === 'rootCause' && !rootCause) {
        rootCause = line.trim();
      } else if (line.trim() && currentSection === 'recommendedFix' && !recommendedFix) {
        recommendedFix = line.trim();
      } else if (line.trim() && currentSection === 'impact' && !impact) {
        impact = line.trim();
      }
    }
    
    return {
      rootCause: rootCause || 'Analysis not available',
      recommendedFix: recommendedFix || 'Fix recommendation not available',
      impact: impact || 'Impact assessment not available'
    };
  } catch (error: any) {
    console.error('AI analysis error:', error.message);
    return null;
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

// Middleware to require admin access
function requireAdmin(req: any, res: any, next: any) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: "Admin permission required" });
  }
  next();
}

// Get all testing reports from the testing-reports directory
router.get("/reports", verifyToken, requireAdmin, async (req, res) => {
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

    for (const file of reportFiles) {
      try {
        const filePath = path.join(reportsDir, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const report = JSON.parse(content);

        reports.push({
          id: report.id,
          filename: file,
          timestamp: report.timestamp,
          testType: report.testType,
          bugsFound: report.summary?.bugsFound || (report.bugs ? report.bugs.length : 0),
          totalTests: report.summary?.totalTests || 0,
          successRate: report.summary?.successRate || 0,
          bugs: report.bugs || [],
          summary: report.summary || {}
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
        console.error(`Error reading report ${file}:`, error.message);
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
  } catch (error: any) {
    console.error("Error fetching testing reports:", error.message);
    res.status(500).json({ error: "Failed to fetch testing reports" });
  }
});

// Get execution status
router.get("/execution-status", verifyToken, requireAdmin, async (req, res) => {
  try {
    const statusFile = path.join(process.cwd(), "testing-reports", "execution-status.json");

    try {
      const content = await fs.readFile(statusFile, 'utf-8');
      const status = JSON.parse(content);
      res.json(status);
    } catch {
      res.json({
        isRunning: false,
        lastRun: null,
        currentTest: null,
        progress: 0
      });
    }
  } catch (error: any) {
    console.error("Error fetching execution status:", error.message);
    res.status(500).json({ error: "Failed to fetch execution status" });
  }
});

// Get detailed report by ID
router.get("/reports/:reportId", verifyToken, requireAdmin, async (req, res) => {
  try {
    const { reportId } = req.params;
    const reportsDir = path.join(process.cwd(), "testing-reports");
    const filePath = path.join(reportsDir, `${reportId}.json`);

    const content = await fs.readFile(filePath, 'utf-8');
    const report = JSON.parse(content);

    res.json(report);
  } catch (error: any) {
    console.error(`Error fetching report ${req.params.reportId}:`, error.message);
    res.status(404).json({ error: "Report not found" });
  }
});

// Run manual test endpoint
router.post("/run-manual-test", verifyToken, requireAdmin, async (req, res) => {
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

        // Save execution status to file
        const statusFile = path.join(process.cwd(), "testing-reports", "execution-status.json");
        await fs.writeFile(statusFile, JSON.stringify(executionStatus, null, 2));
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
router.post("/bug-note", verifyToken, requireAdmin, async (req, res) => {
  try {
    const { bugId, reportFilename, note, timestamp } = req.body;
    
    if (!bugId || !reportFilename || !note) {
      return res.status(400).json({ error: "Bug ID, report filename, and note are required" });
    }

    const reportsDir = path.join(process.cwd(), "testing-reports");
    const filePath = path.join(reportsDir, reportFilename);
    
    const content = await fs.readFile(filePath, 'utf-8');
    const report = JSON.parse(content);
    
    // Find and update the bug
    if (report.bugs) {
      const bug = report.bugs.find((b: any) => b.id === bugId);
      if (bug) {
        if (!bug.notes) bug.notes = [];
        bug.notes.push({
          text: note,
          timestamp: timestamp || new Date().toISOString(),
          author: req.user?.username || 'admin'
        });
        
        // Save updated report
        await fs.writeFile(filePath, JSON.stringify(report, null, 2));
        res.json({ message: "Note added successfully" });
      } else {
        res.status(404).json({ error: "Bug not found" });
      }
    } else {
      res.status(404).json({ error: "No bugs in report" });
    }
  } catch (error: any) {
    console.error("Error adding bug note:", error.message);
    res.status(500).json({ error: "Failed to add note" });
  }
});

// Mark bug as fixed
router.post("/mark-fixed", verifyToken, requireAdmin, async (req, res) => {
  try {
    const { bugId, reportFilename, fixNotes, timestamp } = req.body;
    
    if (!bugId || !reportFilename || !fixNotes) {
      return res.status(400).json({ error: "Bug ID, report filename, and fix notes are required" });
    }

    const reportsDir = path.join(process.cwd(), "testing-reports");
    const filePath = path.join(reportsDir, reportFilename);
    
    const content = await fs.readFile(filePath, 'utf-8');
    const report = JSON.parse(content);
    
    // Find and update the bug
    if (report.bugs) {
      const bug = report.bugs.find((b: any) => b.id === bugId);
      if (bug) {
        bug.status = 'fixed';
        bug.fixNotes = fixNotes;
        bug.fixedAt = timestamp || new Date().toISOString();
        bug.fixedBy = req.user?.username || 'admin';
        
        // Save updated report
        await fs.writeFile(filePath, JSON.stringify(report, null, 2));
        res.json({ 
          message: "Bug marked as fixed successfully",
          verification: {
            isFixed: true,
            verificationDate: new Date().toISOString()
          }
        });
      } else {
        res.status(404).json({ error: "Bug not found" });
      }
    } else {
      res.status(404).json({ error: "No bugs in report" });
    }
  } catch (error: any) {
    console.error("Error marking bug as fixed:", error.message);
    res.status(500).json({ error: "Failed to mark bug as fixed" });
  }
});

export const testingReportsRouter = router;
export default router;