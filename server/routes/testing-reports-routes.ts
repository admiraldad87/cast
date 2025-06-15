import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { spawn } from 'child_process';

const router = Router();

// Status tracking
let executionStatus = {
  isRunning: false,
  lastExecution: null as Date | null,
  lastResult: null as any,
  currentJobId: null as string | null
};

// Manual test results storage
let manualTestResults: any[] = [];

// Manual test execution function
async function executeManualTest(testConfig: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const testId = testConfig.testId;
    
    // Create temporary config file
    const configPath = path.join(process.cwd(), 'manual-test-config.json');
    fs.writeFile(configPath, JSON.stringify(testConfig))
      .then(() => {
        // Execute the testing system with manual mode
        const testProcess = spawn('node', [
          'testing-agent/http-testing-system.js',
          '--manual',
          testId
        ], {
          cwd: process.cwd(),
          stdio: ['pipe', 'pipe', 'pipe']
        });

        let output = '';
        let errorOutput = '';
        let jsonReportStarted = false;
        let jsonReport = '';

        testProcess.stdout.on('data', (data) => {
          const chunk = data.toString();
          output += chunk;
          
          if (chunk.includes('=== JSON_REPORT_START ===')) {
            jsonReportStarted = true;
            jsonReport = '';
          } else if (chunk.includes('=== JSON_REPORT_END ===')) {
            jsonReportStarted = false;
            try {
              const reportData = JSON.parse(jsonReport.trim());
              resolve(reportData);
            } catch (e) {
              reject(new Error('Failed to parse JSON report'));
            }
          } else if (jsonReportStarted) {
            jsonReport += chunk;
          }
        });

        testProcess.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        testProcess.on('close', (code) => {
          // Clean up config file
          fs.unlink(configPath).catch(() => {});
          
          if (code !== 0 && !jsonReport) {
            reject(new Error(`Test process failed with code ${code}: ${errorOutput}`));
          }
        });

        // Set timeout for manual tests
        setTimeout(() => {
          testProcess.kill();
          fs.unlink(configPath).catch(() => {});
          reject(new Error('Manual test timed out after 5 minutes'));
        }, 300000); // 5 minutes
      })
      .catch(reject);
  });
}

class TestingReportsManager {
  private reportsDir: string;
  private screenshotsDir: string;

  constructor() {
    this.reportsDir = path.join(process.cwd(), 'testing-agent', 'reports');
    this.screenshotsDir = path.join(process.cwd(), 'testing-agent', 'screenshots');
  }

  async ensureDirectoriesExist() {
    try {
      await fs.access(this.reportsDir);
    } catch {
      await fs.mkdir(this.reportsDir, { recursive: true });
    }
    
    try {
      await fs.access(this.screenshotsDir);
    } catch {
      await fs.mkdir(this.screenshotsDir, { recursive: true });
    }
  }

  async getAllReports() {
    await this.ensureDirectoriesExist();
    try {
      const files = await fs.readdir(this.reportsDir);
      const jsonFiles = files.filter(f => f.endsWith('.json'));
      
      const reports = await Promise.all(
        jsonFiles.map(async file => {
          try {
            const content = await fs.readFile(path.join(this.reportsDir, file), 'utf-8');
            return JSON.parse(content);
          } catch (error) {
            console.error(`Error reading report ${file}:`, error);
            return null;
          }
        })
      );
      
      return reports.filter(Boolean).sort((a, b) => 
        new Date(b.sessionInfo.startTime).getTime() - new Date(a.sessionInfo.startTime).getTime()
      );
    } catch (error) {
      console.error('Error reading reports directory:', error);
      return [];
    }
  }

  async getReportById(filename: string) {
    await this.ensureDirectoriesExist();
    try {
      const content = await fs.readFile(path.join(this.reportsDir, filename), 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      throw new Error(`Report not found: ${filename}`);
    }
  }

  async getStatistics() {
    const reports = await this.getAllReports();
    
    if (reports.length === 0) {
      return {
        totalReports: 0,
        totalBugs: 0,
        severityCounts: { critical: 0, high: 0, medium: 0, low: 0 },
        averageBugsPerReport: 0
      };
    }

    const totalBugs = reports.reduce((sum, report) => sum + (report.sessionInfo?.totalBugs || 0), 0);
    const severityCounts = reports.reduce((counts, report) => {
      if (report.bugSummary) {
        counts.critical += report.bugSummary.critical || 0;
        counts.high += report.bugSummary.high || 0;
        counts.medium += report.bugSummary.medium || 0;
        counts.low += report.bugSummary.low || 0;
      }
      return counts;
    }, { critical: 0, high: 0, medium: 0, low: 0 });

    return {
      totalReports: reports.length,
      totalBugs,
      severityCounts,
      averageBugsPerReport: Math.round((totalBugs / reports.length) * 10) / 10
    };
  }

  async searchBugs(query = '', severity = '', type = '') {
    const reports = await this.getAllReports();
    let allBugs: any[] = [];

    reports.forEach(report => {
      if (report.bugs && Array.isArray(report.bugs)) {
        const reportBugs = report.bugs.map((bug: any) => ({
          ...bug,
          reportDate: report.sessionInfo?.startTime || new Date().toISOString()
        }));
        allBugs.push(...reportBugs);
      }
    });

    // Apply filters
    if (query) {
      const queryLower = query.toLowerCase();
      allBugs = allBugs.filter(bug => 
        bug.description?.toLowerCase().includes(queryLower) ||
        bug.location?.toLowerCase().includes(queryLower) ||
        bug.type?.toLowerCase().includes(queryLower)
      );
    }

    if (severity) {
      allBugs = allBugs.filter(bug => bug.severity === severity);
    }

    if (type) {
      allBugs = allBugs.filter(bug => bug.type === type);
    }

    // Sort by priority and timestamp
    return allBugs.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const aSeverity = severityOrder[a.severity as keyof typeof severityOrder] || 0;
      const bSeverity = severityOrder[b.severity as keyof typeof severityOrder] || 0;
      
      if (aSeverity !== bSeverity) {
        return bSeverity - aSeverity;
      }
      
      return new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime();
    });
  }
}

const reportsManager = new TestingReportsManager();

// API Routes
router.get('/admin/api/reports', async (req, res) => {
  try {
    const reports = await reportsManager.getAllReports();
    res.json(reports);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/api/reports/:filename', async (req, res) => {
  try {
    const report = await reportsManager.getReportById(req.params.filename);
    res.json(report);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

router.get('/admin/api/statistics', async (req, res) => {
  try {
    const stats = await reportsManager.getStatistics();
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/api/bugs/search', async (req, res) => {
  try {
    const { query, severity, type } = req.query;
    const bugs = await reportsManager.searchBugs(
      query as string, 
      severity as string, 
      type as string
    );
    res.json(bugs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard endpoint
router.get('/admin/api/dashboard', async (req, res) => {
  try {
    const [reports, stats] = await Promise.all([
      reportsManager.getAllReports(),
      reportsManager.getStatistics()
    ]);

    const recentReports = reports.slice(0, 5);
    const criticalBugs = await reportsManager.searchBugs('', 'critical', '');
    const highPriorityBugs = await reportsManager.searchBugs('', 'high', '');

    res.json({
      overview: stats,
      recentReports,
      criticalIssues: criticalBugs.slice(0, 10),
      highPriorityIssues: highPriorityBugs.slice(0, 10)
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get execution status
router.get('/admin/api/status', async (req, res) => {
  try {
    res.json(executionStatus);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Manual AI testing endpoint
router.post('/admin/api/manual-test', async (req, res) => {
  try {
    const { testType, instructions } = req.body;
    
    if (!testType || !instructions) {
      return res.status(400).json({ error: 'Test type and instructions are required' });
    }

    if (executionStatus.isRunning) {
      return res.status(429).json({ error: 'A test is already running. Please wait for it to complete.' });
    }

    const testId = `manual-test-${Date.now()}`;
    executionStatus.isRunning = true;
    executionStatus.currentJobId = testId;
    
    // Create test configuration
    const testConfig = {
      testId,
      testType,
      instructions,
      timestamp: new Date().toISOString(),
      focusArea: testType,
      customInstructions: instructions
    };

    try {
      const result = await executeManualTest(testConfig);
      
      // Store result
      manualTestResults.push({
        ...result,
        testId,
        testType,
        instructions,
        timestamp: new Date().toISOString()
      });

      executionStatus.isRunning = false;
      executionStatus.lastExecution = new Date();
      executionStatus.lastResult = {
        success: true,
        exitCode: 0,
        output: 'Manual test completed successfully',
        timestamp: new Date().toISOString()
      };
      executionStatus.currentJobId = null;

      res.json({
        success: true,
        testId,
        result,
        message: 'Manual test completed successfully'
      });

    } catch (error: any) {
      executionStatus.isRunning = false;
      executionStatus.lastResult = {
        success: false,
        exitCode: 1,
        output: error.message,
        timestamp: new Date().toISOString()
      };
      executionStatus.currentJobId = null;

      res.status(500).json({
        success: false,
        error: error.message,
        testId
      });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Manual execution trigger
router.post('/admin/api/execute', async (req, res) => {
  try {
    if (executionStatus.isRunning) {
      return res.status(409).json({ error: 'Testing execution already in progress' });
    }

    const jobId = `job-${Date.now()}`;
    executionStatus.isRunning = true;
    executionStatus.currentJobId = jobId;
    executionStatus.lastExecution = new Date();

    // Start the HTTP testing process
    const testingProcess = spawn('node', ['http-testing-system.js'], {
      cwd: path.join(process.cwd(), 'testing-agent'),
      stdio: 'pipe'
    });

    let output = '';
    testingProcess.stdout?.on('data', (data) => {
      output += data.toString();
    });

    testingProcess.stderr?.on('data', (data) => {
      output += data.toString();
    });

    testingProcess.on('close', async (code) => {
      executionStatus.isRunning = false;
      executionStatus.currentJobId = null;
      executionStatus.lastResult = {
        success: code === 0,
        exitCode: code,
        output: output,
        timestamp: new Date()
      };
    });

    res.json({ 
      message: 'Testing execution started',
      jobId,
      status: 'running'
    });
  } catch (error: any) {
    executionStatus.isRunning = false;
    executionStatus.currentJobId = null;
    res.status(500).json({ error: error.message });
  }
});

// Export report data
router.post('/admin/api/reports/export', async (req, res) => {
  try {
    const { format, filters } = req.body;
    const bugs = await reportsManager.searchBugs(
      filters?.query, 
      filters?.severity, 
      filters?.type
    );

    if (format === 'csv') {
      const csvData = bugs.map(bug => ({
        ID: bug.id,
        Type: bug.type,
        Severity: bug.severity,
        Description: bug.description,
        Location: bug.location,
        'AI Fix': bug.aiAnalysis?.recommendedFix || 'N/A',
        Priority: bug.priority || 'N/A',
        'Report Date': bug.reportDate
      }));

      const csvHeaders = Object.keys(csvData[0] || {}).join(',');
      const csvRows = csvData.map(row => 
        Object.values(row).map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')
      );
      const csv = [csvHeaders, ...csvRows].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=testing-reports.csv');
      res.send(csv);
    } else {
      res.json(bugs);
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Serve screenshots
router.get('/admin/screenshots/:filename', async (req, res) => {
  try {
    const screenshotPath = path.join(reportsManager['screenshotsDir'], req.params.filename);
    res.sendFile(screenshotPath);
  } catch (error) {
    res.status(404).json({ error: 'Screenshot not found' });
  }
});

export default router;