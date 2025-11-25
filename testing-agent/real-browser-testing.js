#!/usr/bin/env node

/**
 * Real Browser Testing System for Fishing Platform
 * Tests all features as an authenticated user using actual browser automation
 */

import { chromium } from 'playwright';
import fs from 'fs/promises';

class RealBrowserTester {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.bugs = [];
    this.testStats = { passed: 0, failed: 0, warnings: 0 };
    this.browser = null;
    this.page = null;
  }

  async initialize() {
    console.log('🚀 Initializing Real Browser Testing...');
    
    try {
      // Try with basic configuration first
      this.browser = await chromium.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu'
        ]
      });
      
      this.page = await this.browser.newPage();
      await this.page.setViewportSize({ width: 1280, height: 720 });
      
      // Set up error monitoring
      this.page.on('console', (msg) => {
        if (msg.type() === 'error') {
          this.reportBug('console_error', 'medium', `Console Error: ${msg.text()}`);
        }
      });
      
      this.page.on('pageerror', (error) => {
        this.reportBug('javascript_error', 'high', `JavaScript Error: ${error.message}`);
      });
      
      console.log('✅ Browser initialized successfully');
      return true;
      
    } catch (error) {
      console.log('❌ Browser initialization failed:', error.message);
      return false;
    }
  }

  async testHomePage() {
    console.log('🏠 Testing Home Page...');
    
    try {
      await this.page.goto(this.baseUrl, { waitUntil: 'networkidle' });
      
      // Check if page loaded
      const title = await this.page.title();
      if (!title || title.includes('Error')) {
        this.reportBug('page_load_error', 'critical', `Home page failed to load properly: ${title}`);
      }
      
      // Check for main navigation
      const navItems = ['Home', 'Tournaments', 'Creeks', 'Casts'];
      for (const item of navItems) {
        const exists = await this.page.locator(`text=${item}`).first().isVisible({ timeout: 2000 }).catch(() => false);
        if (!exists) {
          this.reportBug('missing_navigation', 'medium', `Navigation missing: ${item}`);
        }
      }
      
      // Check for content loading
      await this.page.waitForTimeout(3000);
      const hasContent = await this.page.locator('.cast-card, .tournament-card, article, .content').first().isVisible().catch(() => false);
      if (!hasContent) {
        this.reportBug('no_content', 'high', 'No main content visible on home page');
      }
      
      this.testStats.passed++;
      console.log('✅ Home page tests completed');
      
    } catch (error) {
      this.reportBug('home_page_failure', 'critical', `Home page test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testAuthentication() {
    console.log('🔐 Testing Authentication...');
    
    try {
      // Look for login elements
      const loginLink = await this.page.locator('a:has-text("Login"), a:has-text("Sign In")').first().isVisible().catch(() => false);
      
      if (loginLink) {
        await this.page.click('a:has-text("Login"), a:has-text("Sign In")');
        await this.page.waitForTimeout(2000);
        
        // Check if login form exists
        const usernameField = await this.page.locator('input[type="text"], input[name="username"]').first().isVisible().catch(() => false);
        const passwordField = await this.page.locator('input[type="password"], input[name="password"]').first().isVisible().catch(() => false);
        
        if (!usernameField || !passwordField) {
          this.reportBug('login_form_missing', 'high', 'Login form fields not found');
          return;
        }
        
        // Attempt login with admin credentials
        await this.page.fill('input[type="text"], input[name="username"]', 'admin');
        await this.page.fill('input[type="password"], input[name="password"]', 'admin123');
        await this.page.click('button[type="submit"], button:has-text("Login")');
        await this.page.waitForTimeout(3000);
        
        // Check if login was successful
        const isLoggedIn = await this.checkAuthStatus();
        if (isLoggedIn) {
          console.log('✅ Authentication successful');
        } else {
          this.reportBug('login_failure', 'high', 'Login attempt did not succeed');
        }
      }
      
      this.testStats.passed++;
      
    } catch (error) {
      this.reportBug('auth_test_failure', 'high', `Authentication test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async checkAuthStatus() {
    const authIndicators = [
      'text=Logout',
      'text=Admin',
      'text=Dashboard',
      '.user-menu',
      '.logout-button'
    ];
    
    for (const indicator of authIndicators) {
      try {
        if (await this.page.locator(indicator).first().isVisible({ timeout: 1000 })) {
          return true;
        }
      } catch (e) {}
    }
    return false;
  }

  async testTournamentSystem() {
    console.log('🏆 Testing Tournament System...');
    
    try {
      await this.page.goto(`${this.baseUrl}/tournaments`);
      await this.page.waitForTimeout(3000);
      
      // Check for tournament content
      const tournaments = await this.page.locator('.tournament-card, .tournament-item').count();
      if (tournaments === 0) {
        this.reportBug('no_tournaments', 'medium', 'No tournaments displayed');
      }
      
      // Test tournament creation if available
      const createButton = await this.page.locator('button:has-text("Create"), a:has-text("Create Tournament")').first().isVisible().catch(() => false);
      if (createButton) {
        await this.page.click('button:has-text("Create"), a:has-text("Create Tournament")');
        await this.page.waitForTimeout(2000);
        
        // Check form validation
        const submitButton = await this.page.locator('button[type="submit"]').first();
        if (await submitButton.isVisible()) {
          await submitButton.click();
          await this.page.waitForTimeout(1000);
          
          const hasValidation = await this.page.locator('.error, .text-red-500, [class*="error"]').first().isVisible().catch(() => false);
          if (!hasValidation) {
            this.reportBug('missing_validation', 'medium', 'Tournament form lacks validation');
          }
        }
      }
      
      this.testStats.passed++;
      console.log('✅ Tournament system tested');
      
    } catch (error) {
      this.reportBug('tournament_test_failure', 'high', `Tournament test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testCreekExplorer() {
    console.log('🌊 Testing Creek Explorer...');
    
    try {
      await this.page.goto(`${this.baseUrl}/creeks`);
      await this.page.waitForTimeout(3000);
      
      // Check for creek listings
      const creeks = await this.page.locator('.creek-card, .creek-item').count();
      if (creeks === 0) {
        this.reportBug('no_creeks', 'medium', 'No creeks displayed');
      }
      
      // Test search if available
      const searchInput = await this.page.locator('input[type="search"], input[placeholder*="search"]').first();
      if (await searchInput.isVisible().catch(() => false)) {
        await searchInput.fill('river');
        await this.page.waitForTimeout(2000);
        console.log('Search functionality tested');
      }
      
      // Test creek details
      const firstCreek = await this.page.locator('.creek-card, .creek-item').first();
      if (await firstCreek.isVisible().catch(() => false)) {
        await firstCreek.click();
        await this.page.waitForTimeout(2000);
        
        const hasDetails = await this.page.locator('h1, .creek-name').first().isVisible().catch(() => false);
        if (!hasDetails) {
          this.reportBug('creek_details_missing', 'medium', 'Creek details page lacks content');
        }
      }
      
      this.testStats.passed++;
      console.log('✅ Creek explorer tested');
      
    } catch (error) {
      this.reportBug('creek_test_failure', 'high', `Creek explorer test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testCastSubmission() {
    console.log('🎣 Testing Cast Submission...');
    
    try {
      await this.page.goto(`${this.baseUrl}/submit-cast`);
      await this.page.waitForTimeout(2000);
      
      // Check for form elements
      const fileInput = await this.page.locator('input[type="file"]').first().isVisible().catch(() => false);
      const textArea = await this.page.locator('textarea').first().isVisible().catch(() => false);
      
      if (!fileInput) {
        this.reportBug('missing_file_upload', 'high', 'Cast submission missing file upload');
      }
      
      if (!textArea) {
        this.reportBug('missing_description', 'medium', 'Cast submission missing description field');
      }
      
      // Test form validation
      const submitButton = await this.page.locator('button[type="submit"]').first();
      if (await submitButton.isVisible()) {
        await submitButton.click();
        await this.page.waitForTimeout(1000);
        
        const hasValidation = await this.page.locator('.error, .text-red-500').first().isVisible().catch(() => false);
        if (!hasValidation) {
          this.reportBug('cast_form_validation', 'medium', 'Cast form lacks proper validation');
        }
      }
      
      this.testStats.passed++;
      console.log('✅ Cast submission tested');
      
    } catch (error) {
      this.reportBug('cast_test_failure', 'high', `Cast submission test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testAdminPanel() {
    console.log('⚙️ Testing Admin Panel...');
    
    try {
      await this.page.goto(`${this.baseUrl}/admin`);
      await this.page.waitForTimeout(3000);
      
      // Check if admin panel loads
      const isAdminPage = await this.page.locator('text=Admin, text=Dashboard').first().isVisible().catch(() => false);
      if (!isAdminPage) {
        this.reportBug('admin_access_denied', 'high', 'Cannot access admin panel');
        return;
      }
      
      // Test admin menu items
      const adminSections = ['Users', 'Tournaments', 'Testing'];
      for (const section of adminSections) {
        const exists = await this.page.locator(`text=${section}`).first().isVisible().catch(() => false);
        if (!exists) {
          this.reportBug('admin_menu_incomplete', 'medium', `Admin section missing: ${section}`);
        }
      }
      
      // Test testing reports specifically
      const testingLink = await this.page.locator('a:has-text("Testing")').first();
      if (await testingLink.isVisible().catch(() => false)) {
        await testingLink.click();
        await this.page.waitForTimeout(2000);
        
        const runButton = await this.page.locator('button:has-text("Run Tests")').first().isVisible().catch(() => false);
        if (!runButton) {
          this.reportBug('testing_interface_broken', 'medium', 'Testing interface missing run button');
        }
      }
      
      this.testStats.passed++;
      console.log('✅ Admin panel tested');
      
    } catch (error) {
      this.reportBug('admin_test_failure', 'high', `Admin panel test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testResponsiveDesign() {
    console.log('📱 Testing Responsive Design...');
    
    try {
      const viewports = [
        { width: 375, height: 667, name: 'Mobile' },
        { width: 768, height: 1024, name: 'Tablet' }
      ];
      
      for (const viewport of viewports) {
        await this.page.setViewportSize(viewport);
        await this.page.goto(this.baseUrl);
        await this.page.waitForTimeout(1500);
        
        // Check for overflow
        const bodyWidth = await this.page.evaluate(() => document.body.scrollWidth);
        if (bodyWidth > viewport.width + 20) {
          this.reportBug('responsive_overflow', 'medium', `Horizontal overflow on ${viewport.name}`);
        }
        
        // Check navigation visibility
        const navVisible = await this.page.locator('nav, .navigation').first().isVisible().catch(() => false);
        if (!navVisible) {
          this.reportBug('nav_hidden_mobile', 'medium', `Navigation not visible on ${viewport.name}`);
        }
      }
      
      // Reset viewport
      await this.page.setViewportSize({ width: 1280, height: 720 });
      
      this.testStats.passed++;
      console.log('✅ Responsive design tested');
      
    } catch (error) {
      this.reportBug('responsive_test_failure', 'medium', `Responsive test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  reportBug(type, severity, description) {
    const bug = {
      id: `BUG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      severity,
      description,
      timestamp: new Date().toISOString(),
      url: this.page ? this.page.url() : 'unknown'
    };
    
    this.bugs.push(bug);
    console.log(`🐛 ${severity.toUpperCase()}: ${description}`);
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      testResults: {
        ...this.testStats,
        total: this.testStats.passed + this.testStats.failed + this.testStats.warnings
      },
      bugSummary: {
        total: this.bugs.length,
        critical: this.bugs.filter(b => b.severity === 'critical').length,
        high: this.bugs.filter(b => b.severity === 'high').length,
        medium: this.bugs.filter(b => b.severity === 'medium').length,
        low: this.bugs.filter(b => b.severity === 'low').length
      },
      bugs: this.bugs,
      recommendations: this.generateRecommendations()
    };
    
    // Save report
    const filename = `real-browser-test-${Date.now()}.json`;
    await fs.mkdir('testing-agent/reports', { recursive: true });
    await fs.writeFile(`testing-agent/reports/${filename}`, JSON.stringify(report, null, 2));
    
    return report;
  }

  generateRecommendations() {
    const recommendations = [];
    
    const criticalBugs = this.bugs.filter(b => b.severity === 'critical');
    if (criticalBugs.length > 0) {
      recommendations.push({
        priority: 'Critical',
        action: 'Fix critical bugs immediately - these prevent core functionality',
        count: criticalBugs.length
      });
    }
    
    const authBugs = this.bugs.filter(b => b.type.includes('auth') || b.type.includes('login'));
    if (authBugs.length > 0) {
      recommendations.push({
        priority: 'High',
        action: 'Fix authentication and user access issues',
        count: authBugs.length
      });
    }
    
    const validationBugs = this.bugs.filter(b => b.type.includes('validation') || b.type.includes('form'));
    if (validationBugs.length > 0) {
      recommendations.push({
        priority: 'Medium',
        action: 'Improve form validation and user feedback',
        count: validationBugs.length
      });
    }
    
    return recommendations;
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
    console.log('🧹 Testing cleanup completed');
  }

  async run() {
    try {
      console.log('🎯 Starting Real Browser Testing Suite...');
      
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize browser');
      }
      
      // Run all test suites
      await this.testHomePage();
      await this.testAuthentication();
      await this.testTournamentSystem();
      await this.testCreekExplorer();
      await this.testCastSubmission();
      await this.testAdminPanel();
      await this.testResponsiveDesign();
      
      // Generate final report
      const report = await this.generateReport();
      
      console.log('\n🎯 Testing Complete!');
      console.log(`📊 Results: ${this.testStats.passed} passed, ${this.testStats.failed} failed`);
      console.log(`🐛 Bugs Found: ${this.bugs.length} total`);
      console.log(`   Critical: ${report.bugSummary.critical}, High: ${report.bugSummary.high}`);
      console.log(`   Medium: ${report.bugSummary.medium}, Low: ${report.bugSummary.low}`);
      
      return report;
      
    } catch (error) {
      console.error('❌ Testing failed:', error.message);
      throw error;
    } finally {
      await this.cleanup();
    }
  }
}

// Run tests if called directly
if (process.argv[1].includes('real-browser-testing.js')) {
  const tester = new RealBrowserTester();
  tester.run()
    .then(report => {
      console.log('\n=== JSON_REPORT_START ===');
      console.log(JSON.stringify(report, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(0);
    })
    .catch(error => {
      console.log('\n=== JSON_REPORT_START ===');
      console.log(JSON.stringify({
        error: true,
        message: error.message,
        timestamp: new Date().toISOString(),
        testResults: { passed: 0, failed: 1, total: 1 },
        bugSummary: { total: 1, critical: 1, high: 0, medium: 0, low: 0 },
        bugs: [{
          id: 'SYSTEM-ERROR-' + Date.now(),
          type: 'system_failure',
          severity: 'critical',
          description: `Testing system failure: ${error.message}`,
          timestamp: new Date().toISOString()
        }]
      }, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(1);
    });
}

export default RealBrowserTester;