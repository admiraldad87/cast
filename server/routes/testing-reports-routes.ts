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
            const reportData = JSON.parse(content);
            return {
              filename: file,
              timestamp: reportData.sessionInfo?.startTime || new Date().toISOString(),
              ...reportData
            };
          } catch (error) {
            console.error(`Error reading report ${file}:`, error);
            return null;
          }
        })
      );
      
      return reports.filter(Boolean).sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    } catch (error) {
      console.error('Error getting reports:', error);
      return [];
    }
  }

  async getReportById(filename: string) {
    await this.ensureDirectoriesExist();
    try {
      const content = await fs.readFile(path.join(this.reportsDir, filename), 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      console.error(`Error reading report ${filename}:`, error);
      return null;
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

    let totalBugs = 0;
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };

    reports.forEach(report => {
      if (report.bugs && Array.isArray(report.bugs)) {
        totalBugs += report.bugs.length;
        report.bugs.forEach((bug: any) => {
          if (bug.severity && severityCounts.hasOwnProperty(bug.severity)) {
            severityCounts[bug.severity as keyof typeof severityCounts]++;
          }
        });
      }
    });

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
        report.bugs.forEach((bug: any) => {
          allBugs.push({
            ...bug,
            reportFile: report.filename,
            reportTimestamp: report.timestamp
          });
        });
      }
    });

    // Apply filters
    if (query) {
      const queryLower = query.toLowerCase();
      allBugs = allBugs.filter(bug => 
        bug.description?.toLowerCase().includes(queryLower) ||
        bug.type?.toLowerCase().includes(queryLower) ||
        bug.location?.toLowerCase().includes(queryLower)
      );
    }

    if (severity) {
      allBugs = allBugs.filter(bug => bug.severity === severity);
    }

    if (type) {
      allBugs = allBugs.filter(bug => bug.type === type);
    }

    return allBugs.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return (severityOrder[b.severity as keyof typeof severityOrder] || 0) - 
             (severityOrder[a.severity as keyof typeof severityOrder] || 0);
    });
  }
}

const manager = new TestingReportsManager();

// Get all reports
router.get('/admin/api/reports', async (req, res) => {
  try {
    const reports = await manager.getAllReports();
    res.json(reports);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get specific report
router.get('/admin/api/reports/:filename', async (req, res) => {
  try {
    const report = await manager.getReportById(req.params.filename);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    res.json(report);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Search bugs
router.get('/admin/api/bugs/search', async (req, res) => {
  try {
    const { query, severity, type } = req.query;
    const bugs = await manager.searchBugs(
      query as string, 
      severity as string, 
      type as string
    );
    res.json(bugs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get dashboard data
router.get('/admin/api/dashboard', async (req, res) => {
  try {
    const stats = await manager.getStatistics();
    const recentReports = (await manager.getAllReports()).slice(0, 5);
    const allBugs = await manager.searchBugs();
    const criticalBugs = allBugs.filter(bug => bug.severity === 'critical');
    const highPriorityBugs = allBugs.filter(bug => bug.severity === 'high');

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

    executionStatus.isRunning = true;
    executionStatus.currentJobId = `execution-${Date.now()}`;

    const testingProcess = spawn('node', ['http-testing-system.js'], {
      cwd: path.join(process.cwd(), 'testing-agent'),
      stdio: 'pipe'
    });

    let output = '';
    let errorOutput = '';

    testingProcess.stdout?.on('data', (data) => {
      output += data.toString();
    });

    testingProcess.stderr?.on('data', (data) => {
      errorOutput += data.toString();
    });

    testingProcess.on('close', (code) => {
      executionStatus.isRunning = false;
      executionStatus.lastExecution = new Date();
      executionStatus.lastResult = {
        success: code === 0,
        exitCode: code,
        output: output.substring(0, 1000),
        timestamp: new Date().toISOString()
      };
      executionStatus.currentJobId = null;
    });

    res.json({
      success: true,
      message: 'Testing execution started',
      jobId: executionStatus.currentJobId
    });

  } catch (error: any) {
    executionStatus.isRunning = false;
    executionStatus.currentJobId = null;
    res.status(500).json({ error: error.message });
  }
});

export default router;