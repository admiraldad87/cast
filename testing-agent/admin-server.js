/**
 * AI Testing Reports Admin Backend
 * 
 * Provides a web interface to view, filter, and manage testing reports
 */

import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// CORS for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

class TestingReportsManager {
  constructor() {
    this.reportsDir = path.join(__dirname, 'reports');
    this.screenshotsDir = path.join(__dirname, 'screenshots');
  }

  async getAllReports() {
    try {
      const files = await fs.readdir(this.reportsDir);
      const reportFiles = files.filter(file => file.endsWith('.json') && file.includes('test-report'));
      
      const reports = [];
      for (const file of reportFiles) {
        try {
          const content = await fs.readFile(path.join(this.reportsDir, file), 'utf8');
          const report = JSON.parse(content);
          report.filename = file;
          report.fileModified = (await fs.stat(path.join(this.reportsDir, file))).mtime;
          reports.push(report);
        } catch (err) {
          console.error(`Error reading report ${file}:`, err.message);
        }
      }
      
      // Sort by newest first
      return reports.sort((a, b) => new Date(b.sessionInfo.startTime) - new Date(a.sessionInfo.startTime));
    } catch (error) {
      console.error('Error getting reports:', error);
      return [];
    }
  }

  async getReportById(filename) {
    try {
      const content = await fs.readFile(path.join(this.reportsDir, filename), 'utf8');
      return JSON.parse(content);
    } catch (error) {
      throw new Error(`Report not found: ${filename}`);
    }
  }

  async getStatistics() {
    const reports = await this.getAllReports();
    
    let totalBugs = 0;
    let severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    let typeCounts = {};
    let recentTrends = [];

    reports.forEach(report => {
      totalBugs += report.sessionInfo.totalBugs;
      
      // Aggregate severity counts
      Object.keys(severityCounts).forEach(severity => {
        severityCounts[severity] += report.bugSummary[severity] || 0;
      });

      // Count bug types
      report.detailedBugs.forEach(bug => {
        typeCounts[bug.type] = (typeCounts[bug.type] || 0) + 1;
      });

      // Track trends over time
      recentTrends.push({
        date: report.sessionInfo.startTime,
        totalBugs: report.sessionInfo.totalBugs,
        critical: report.bugSummary.critical,
        high: report.bugSummary.high
      });
    });

    return {
      totalReports: reports.length,
      totalBugs,
      severityCounts,
      typeCounts,
      recentTrends: recentTrends.slice(0, 10), // Last 10 reports
      averageBugsPerReport: reports.length > 0 ? Math.round(totalBugs / reports.length) : 0
    };
  }

  async searchBugs(query, severity, type) {
    const reports = await this.getAllReports();
    const allBugs = [];

    reports.forEach(report => {
      report.detailedBugs.forEach(bug => {
        bug.reportId = report.filename;
        bug.reportDate = report.sessionInfo.startTime;
        allBugs.push(bug);
      });
    });

    let filteredBugs = allBugs;

    if (query) {
      const searchTerm = query.toLowerCase();
      filteredBugs = filteredBugs.filter(bug => 
        bug.description.toLowerCase().includes(searchTerm) ||
        bug.type.toLowerCase().includes(searchTerm) ||
        bug.location.toLowerCase().includes(searchTerm)
      );
    }

    if (severity) {
      filteredBugs = filteredBugs.filter(bug => bug.severity === severity);
    }

    if (type) {
      filteredBugs = filteredBugs.filter(bug => bug.type === type);
    }

    return filteredBugs.sort((a, b) => (b.priority || 50) - (a.priority || 50));
  }
}

const reportsManager = new TestingReportsManager();

// Admin Routes (prefixed with /admin)
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin/testing-reports', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Routes
app.get('/admin/api/reports', async (req, res) => {
  try {
    const reports = await reportsManager.getAllReports();
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/admin/api/reports/:filename', async (req, res) => {
  try {
    const report = await reportsManager.getReportById(req.params.filename);
    res.json(report);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

app.get('/admin/api/statistics', async (req, res) => {
  try {
    const stats = await reportsManager.getStatistics();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/admin/api/bugs/search', async (req, res) => {
  try {
    const { query, severity, type } = req.query;
    const bugs = await reportsManager.searchBugs(query, severity, type);
    res.json(bugs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve screenshots
app.get('/admin/screenshots/:filename', async (req, res) => {
  try {
    const screenshotPath = path.join(reportsManager.screenshotsDir, req.params.filename);
    res.sendFile(screenshotPath);
  } catch (error) {
    res.status(404).json({ error: 'Screenshot not found' });
  }
});

// Dashboard endpoint
app.get('/admin/api/dashboard', async (req, res) => {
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
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export report data
app.post('/admin/api/reports/export', async (req, res) => {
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

      const csv = convertToCSV(csvData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=testing-report.csv');
      res.send(csv);
    } else {
      res.json(bugs);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function convertToCSV(data) {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => 
        `"${String(row[header]).replace(/"/g, '""')}"`
      ).join(',')
    )
  ].join('\n');
  
  return csvContent;
}

// Start server
app.listen(PORT, () => {
  console.log(`🖥️  AI Testing Reports Admin Server running at http://localhost:${PORT}`);
  console.log('📊 Access the dashboard to view testing reports and bug analytics');
});

export default app;