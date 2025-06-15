#!/usr/bin/env node

/**
 * Playwright Real Browser Testing System
 * Uses actual browser automation to test the fishing platform UI
 */

import { chromium } from 'playwright';
import fs from 'fs/promises';

class PlaywrightTestingSystem {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.bugs = [];
    this.testStats = { passed: 0, failed: 0, warnings: 0 };
    this.browser = null;
    this.page = null;
    this.isAuthenticated = false;
  }

  async initialize() {
    console.log('🚀 Initializing Playwright Browser Testing...');
    
    try {
      // Try to launch browser with fallback options
      this.browser = await chromium.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--single-process',
          '--no-zygote'
        ],
        timeout: 30000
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
      
      // Set up request monitoring
      this.page.on('response', (response) => {
        if (response.status() >= 400) {
          this.reportBug('http_error', 'medium', `HTTP ${response.status()} on ${response.url()}`);
        }
      });
      
      console.log('✅ Playwright browser initialized successfully');
      return true;
      
    } catch (error) {
      console.log('❌ Browser initialization failed:', error.message);
      return false;
    }
  }

  async testHomePage() {
    console.log('🏠 Testing Home Page with Real Browser...');
    
    try {
      await this.page.goto(this.baseUrl, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });
      
      // Check page title
      const title = await this.page.title();
      if (!title || title.includes('Error')) {
        this.reportBug('page_load_error', 'critical', `Home page failed to load: ${title}`);
      } else {
        console.log(`✅ Page loaded: ${title}`);
      }
      
      // Take screenshot for debugging
      await this.page.screenshot({ path: 'testing-agent/reports/homepage.png' });
      
      // Check for main navigation elements
      const navElements = await this.page.locator('nav, .navigation, [class*="nav"]').count();
      if (navElements === 0) {
        this.reportBug('missing_navigation', 'high', 'No navigation elements found');
      }
      
      // Check for content
      const contentElements = await this.page.locator('main, .content, article, .cast-card').count();
      if (contentElements === 0) {
        this.reportBug('no_content', 'high', 'No main content found on homepage');
      } else {
        console.log(`✅ Found ${contentElements} content elements`);
      }
      
      // Test responsiveness
      await this.testResponsiveness();
      
      this.testStats.passed++;
      
    } catch (error) {
      this.reportBug('homepage_test_failed', 'critical', `Homepage test failed: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testAuthentication() {
    console.log('🔐 Testing Authentication Flow...');
    
    try {
      // Look for login elements
      const loginButton = this.page.locator('button:has-text("Login"), a:has-text("Login"), button:has-text("Sign In")');
      
      if (await loginButton.count() > 0) {
        await loginButton.first().click();
        await this.page.waitForTimeout(2000);
        
        // Fill login form
        const usernameField = this.page.locator('input[type="text"], input[name="username"], input[placeholder*="username"]').first();
        const passwordField = this.page.locator('input[type="password"], input[name="password"]').first();
        
        if (await usernameField.isVisible() && await passwordField.isVisible()) {
          await usernameField.fill('admin');
          await passwordField.fill('admin123');
          
          // Submit form
          const submitButton = this.page.locator('button[type="submit"], button:has-text("Login"), button:has-text("Sign In")');
          await submitButton.first().click();
          await this.page.waitForTimeout(3000);
          
          // Check if login was successful
          const logoutButton = this.page.locator('button:has-text("Logout"), a:has-text("Logout")');
          const userMenu = this.page.locator('.user-menu, [class*="user"], text=admin');
          
          if (await logoutButton.count() > 0 || await userMenu.count() > 0) {
            this.isAuthenticated = true;
            console.log('✅ Authentication successful');
            this.testStats.passed++;
          } else {
            this.reportBug('login_failed', 'high', 'Login form submitted but user not authenticated');
            this.testStats.failed++;
          }
        } else {
          this.reportBug('login_form_missing', 'high', 'Login form fields not found or not visible');
          this.testStats.failed++;
        }
      } else {
        this.reportBug('no_login_button', 'medium', 'No login button found on page');
        this.testStats.failed++;
      }
      
    } catch (error) {
      this.reportBug('auth_test_error', 'high', `Authentication test error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testTournamentFeatures() {
    console.log('🏆 Testing Tournament Features...');
    
    try {
      await this.page.goto(`${this.baseUrl}/tournaments`);
      await this.page.waitForTimeout(3000);
      
      // Check for tournament listings
      const tournaments = await this.page.locator('.tournament-card, .tournament-item, [class*="tournament"]').count();
      console.log(`Found ${tournaments} tournament elements`);
      
      // Test tournament creation if authenticated
      if (this.isAuthenticated) {
        const createButton = this.page.locator('button:has-text("Create"), a:has-text("Create Tournament"), button:has-text("New Tournament")');
        
        if (await createButton.count() > 0) {
          await createButton.first().click();
          await this.page.waitForTimeout(2000);
          
          // Test form validation
          const submitButton = this.page.locator('button[type="submit"], button:has-text("Create"), button:has-text("Save")');
          if (await submitButton.count() > 0) {
            await submitButton.first().click();
            await this.page.waitForTimeout(1000);
            
            // Check for validation errors
            const errors = await this.page.locator('.error, .text-red-500, [class*="error"]').count();
            if (errors === 0) {
              this.reportBug('missing_form_validation', 'medium', 'Tournament form lacks validation');
            } else {
              console.log('✅ Form validation working');
            }
          }
        }
      }
      
      this.testStats.passed++;
      
    } catch (error) {
      this.reportBug('tournament_test_error', 'medium', `Tournament test error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testCreekExplorer() {
    console.log('🌊 Testing Creek Explorer...');
    
    try {
      await this.page.goto(`${this.baseUrl}/creeks`);
      await this.page.waitForTimeout(3000);
      
      // Check for creek listings
      const creeks = await this.page.locator('.creek-card, .creek-item, [class*="creek"]').count();
      console.log(`Found ${creeks} creek elements`);
      
      if (creeks === 0) {
        this.reportBug('no_creeks_displayed', 'medium', 'No creek elements found on creeks page');
      }
      
      // Test search functionality
      const searchInput = this.page.locator('input[type="search"], input[placeholder*="search"], input[name*="search"]');
      if (await searchInput.count() > 0) {
        await searchInput.first().fill('river');
        await this.page.waitForTimeout(2000);
        console.log('✅ Search functionality tested');
      }
      
      // Test creek details
      const firstCreek = this.page.locator('.creek-card, .creek-item').first();
      if (await firstCreek.count() > 0) {
        await firstCreek.click();
        await this.page.waitForTimeout(2000);
        
        const detailsLoaded = await this.page.locator('h1, .creek-name, [class*="detail"]').count() > 0;
        if (!detailsLoaded) {
          this.reportBug('creek_details_not_loading', 'medium', 'Creek details page not loading properly');
        } else {
          console.log('✅ Creek details loading');
        }
      }
      
      this.testStats.passed++;
      
    } catch (error) {
      this.reportBug('creek_test_error', 'medium', `Creek explorer test error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  async testResponsiveness() {
    console.log('📱 Testing Responsive Design...');
    
    const viewports = [
      { width: 375, height: 667, name: 'Mobile' },
      { width: 768, height: 1024, name: 'Tablet' }
    ];
    
    for (const viewport of viewports) {
      try {
        await this.page.setViewportSize(viewport);
        await this.page.waitForTimeout(1000);
        
        // Check for horizontal overflow
        const bodyWidth = await this.page.evaluate(() => document.body.scrollWidth);
        if (bodyWidth > viewport.width + 20) {
          this.reportBug('responsive_overflow', 'medium', `Horizontal overflow on ${viewport.name}: ${bodyWidth}px > ${viewport.width}px`);
        }
        
        // Check navigation visibility
        const navVisible = await this.page.locator('nav, .navigation').first().isVisible();
        if (!navVisible) {
          this.reportBug('nav_hidden_mobile', 'low', `Navigation not visible on ${viewport.name}`);
        }
        
        console.log(`✅ ${viewport.name} responsive test completed`);
        
      } catch (error) {
        this.reportBug('responsive_test_error', 'low', `Responsive test error on ${viewport.name}: ${error.message}`);
      }
    }
    
    // Reset to desktop
    await this.page.setViewportSize({ width: 1280, height: 720 });
  }

  async testPerformance() {
    console.log('⚡ Testing Performance...');
    
    try {
      const performanceEntries = await this.page.evaluate(() => {
        return JSON.stringify({
          navigation: performance.getEntriesByType('navigation')[0],
          resources: performance.getEntriesByType('resource').length,
          memory: performance.memory ? {
            usedJSHeapSize: performance.memory.usedJSHeapSize,
            totalJSHeapSize: performance.memory.totalJSHeapSize
          } : null
        });
      });
      
      const perf = JSON.parse(performanceEntries);
      
      if (perf.navigation && perf.navigation.loadEventEnd > 5000) {
        this.reportBug('slow_page_load', 'medium', `Page load time: ${perf.navigation.loadEventEnd}ms`);
      } else {
        console.log(`✅ Page load time: ${Math.round(perf.navigation?.loadEventEnd || 0)}ms`);
      }
      
      console.log(`✅ Resources loaded: ${perf.resources}`);
      
      this.testStats.passed++;
      
    } catch (error) {
      this.reportBug('performance_test_error', 'low', `Performance test error: ${error.message}`);
      this.testStats.failed++;
    }
  }

  reportBug(type, severity, description) {
    const bug = {
      id: `UI-BUG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      severity,
      description,
      timestamp: new Date().toISOString(),
      url: this.page ? this.page.url() : 'unknown',
      testType: 'browser_ui'
    };
    
    this.bugs.push(bug);
    console.log(`🐛 ${severity.toUpperCase()}: ${description}`);
  }

  async generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      testType: 'playwright_browser_testing',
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
      recommendations: this.generateRecommendations(),
      authenticationStatus: this.isAuthenticated
    };
    
    // Save report
    const filename = `playwright-test-${Date.now()}.json`;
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
        action: 'Fix critical UI issues immediately - users cannot access core features',
        count: criticalBugs.length
      });
    }
    
    const authBugs = this.bugs.filter(b => b.type.includes('auth') || b.type.includes('login'));
    if (authBugs.length > 0) {
      recommendations.push({
        priority: 'High',
        action: 'Fix authentication UI flow and user experience',
        count: authBugs.length
      });
    }
    
    const responsiveBugs = this.bugs.filter(b => b.type.includes('responsive') || b.type.includes('mobile'));
    if (responsiveBugs.length > 0) {
      recommendations.push({
        priority: 'Medium',
        action: 'Improve responsive design for mobile and tablet users',
        count: responsiveBugs.length
      });
    }
    
    return recommendations;
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
    console.log('🧹 Browser testing cleanup completed');
  }

  async run() {
    try {
      console.log('🎯 Starting Playwright Browser Testing Suite...');
      
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize browser');
      }
      
      // Run all test suites
      await this.testHomePage();
      await this.testAuthentication();
      await this.testTournamentFeatures();
      await this.testCreekExplorer();
      await this.testPerformance();
      
      // Generate final report
      const report = await this.generateReport();
      
      console.log('\n🎯 Browser Testing Complete!');
      console.log(`📊 Results: ${this.testStats.passed} passed, ${this.testStats.failed} failed`);
      console.log(`🐛 UI Bugs Found: ${this.bugs.length} total`);
      console.log(`   Critical: ${report.bugSummary.critical}, High: ${report.bugSummary.high}`);
      console.log(`   Medium: ${report.bugSummary.medium}, Low: ${report.bugSummary.low}`);
      console.log(`🔐 Authentication: ${this.isAuthenticated ? 'Working' : 'Failed'}`);
      
      return report;
      
    } catch (error) {
      console.error('❌ Browser testing failed:', error.message);
      throw error;
    } finally {
      await this.cleanup();
    }
  }
}

// Run tests if called directly
if (process.argv[1].includes('playwright-testing-system.js')) {
  const tester = new PlaywrightTestingSystem();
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
          id: 'BROWSER-ERROR-' + Date.now(),
          type: 'system_failure',
          severity: 'critical',
          description: `Browser testing system failure: ${error.message}`,
          timestamp: new Date().toISOString()
        }]
      }, null, 2));
      console.log('=== JSON_REPORT_END ===');
      process.exit(1);
    });
}

export default PlaywrightTestingSystem;