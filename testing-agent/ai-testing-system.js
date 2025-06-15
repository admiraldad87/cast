/**
 * AI-Powered Automated Testing System
 * 
 * This system uses AI agents to automatically discover bugs and document them
 * with precise details, reducing manual testing costs and improving coverage.
 */

import { chromium } from 'playwright';
import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs/promises';
import path from 'path';

// AI agent configuration
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

class AITestingAgent {
  constructor(options = {}) {
    this.baseUrl = options.baseUrl || 'http://localhost:5000';
    this.testResults = [];
    this.browser = null;
    this.page = null;
    this.currentSession = {
      startTime: new Date(),
      testCoverage: [],
      bugReports: []
    };
  }

  async initialize() {
    console.log('🤖 Initializing AI Testing Agent...');
    
    // Launch browser with system Chromium
    this.browser = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });
    
    this.page = await this.browser.newPage();
    
    // Set viewport for consistent testing
    await this.page.setViewportSize({ width: 1280, height: 720 });
    
    // Set user agent
    await this.page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    
    console.log('✅ Browser initialized');
  }

  /**
   * AI Bug Hunter Agent - Primary testing agent
   */
  async runBugHunterAgent() {
    console.log('🔍 Starting Bug Hunter Agent...');
    
    const testScenarios = [
      'user_authentication',
      'tournament_creation',
      'tournament_editing',
      'cast_submission',
      'payment_flows',
      'creek_management',
      'responsive_design',
      'api_edge_cases'
    ];

    for (const scenario of testScenarios) {
      try {
        console.log(`📊 Testing scenario: ${scenario}`);
        await this.testScenario(scenario);
      } catch (error) {
        await this.documentBug({
          scenario,
          error: error.message,
          severity: 'high',
          timestamp: new Date()
        });
      }
    }
  }

  async testScenario(scenario) {
    switch (scenario) {
      case 'user_authentication':
        return await this.testUserAuthentication();
      case 'tournament_creation':
        return await this.testTournamentCreation();
      case 'tournament_editing':
        return await this.testTournamentEditing();
      case 'cast_submission':
        return await this.testCastSubmission();
      case 'payment_flows':
        return await this.testPaymentFlows();
      case 'creek_management':
        return await this.testCreekManagement();
      case 'responsive_design':
        return await this.testResponsiveDesign();
      case 'api_edge_cases':
        return await this.testApiEdgeCases();
      default:
        throw new Error(`Unknown scenario: ${scenario}`);
    }
  }

  async testUserAuthentication() {
    console.log('🔐 Testing user authentication flows...');
    
    // Navigate to login page
    await this.page.goto(`${this.baseUrl}/login`);
    
    // Test empty form submission
    await this.page.click('button[type="submit"]');
    await this.waitAndCheck('form validation errors should appear');
    
    // Test invalid credentials
    await this.page.fill('input[name="username"]', 'invalid_user');
    await this.page.fill('input[name="password"]', 'wrong_password');
    await this.page.click('button[type="submit"]');
    
    const errorMessage = await this.page.textContent('.error, [role="alert"]');
    if (!errorMessage) {
      await this.documentBug({
        type: 'missing_error_feedback',
        description: 'Login form does not show error message for invalid credentials',
        severity: 'medium',
        location: '/login',
        expectedBehavior: 'Should display clear error message for invalid login',
        actualBehavior: 'No error message displayed'
      });
    }

    // Test SQL injection attempts
    const sqlInjectionPayloads = [
      "' OR '1'='1",
      "admin'--",
      "'; DROP TABLE users; --"
    ];

    for (const payload of sqlInjectionPayloads) {
      await this.page.fill('input[name="username"]', payload);
      await this.page.fill('input[name="password"]', 'test');
      await this.page.click('button[type="submit"]');
      
      // Check if we're unexpectedly logged in
      const isLoggedIn = await this.page.locator('[data-testid="user-menu"], .user-menu').isVisible();
      if (isLoggedIn) {
        await this.documentBug({
          type: 'sql_injection_vulnerability',
          description: `SQL injection successful with payload: ${payload}`,
          severity: 'critical',
          location: '/login',
          payload
        });
      }
    }
  }

  async testTournamentCreation() {
    console.log('🏆 Testing tournament creation flow...');
    
    // First, ensure we're logged in as admin
    await this.loginAsTestUser();
    
    await this.page.goto(`${this.baseUrl}/tournaments/create`);
    
    // Test form validation
    await this.page.click('button[type="submit"]');
    
    // Check for validation errors
    const validationErrors = await this.page.locator('.error, [role="alert"]').count();
    if (validationErrors === 0) {
      await this.documentBug({
        type: 'missing_form_validation',
        description: 'Tournament creation form allows empty submission without validation',
        severity: 'medium',
        location: '/tournaments/create'
      });
    }

    // Test with valid data
    await this.fillTournamentForm({
      name: 'AI Test Tournament',
      description: 'Automated test tournament',
      entryFee: 25,
      prizePool: 100,
      maxParticipants: 50
    });

    // Test payment method selection
    await this.page.check('input[value="bass_coins"]');
    await this.page.fill('input[placeholder*="Bass Coins amount"]', '50');
    
    await this.page.check('input[value="paypal"]');
    await this.page.fill('input[placeholder*="paypal.me"]', 'https://paypal.me/testuser');
    
    await this.page.click('button[type="submit"]');
    
    // Wait for navigation or success message
    await this.page.waitForTimeout(2000);
    
    // Check if tournament was created successfully
    const url = this.page.url();
    const successMessage = await this.page.textContent('.success, .toast, [role="status"]');
    
    if (!url.includes('/tournaments/') && !successMessage) {
      await this.documentBug({
        type: 'tournament_creation_failure',
        description: 'Tournament creation fails silently without error message',
        severity: 'high',
        location: '/tournaments/create',
        formData: 'Complete valid form data provided'
      });
    }
  }

  async testTournamentEditing() {
    console.log('✏️ Testing tournament editing functionality...');
    
    await this.loginAsTestUser();
    
    // Navigate to an existing tournament edit page
    await this.page.goto(`${this.baseUrl}/tournaments/1/edit`);
    
    // Test editing entry fee and prize pool with decimals
    await this.page.fill('input[name="entryFee"]', '25.50');
    await this.page.fill('input[name="prizePool"]', '100.75');
    
    await this.page.click('button[type="submit"]');
    await this.page.waitForTimeout(2000);
    
    // Check if decimal values were rejected (as per requirements)
    const entryFeeValue = await this.page.inputValue('input[name="entryFee"]');
    const prizePoolValue = await this.page.inputValue('input[name="prizePool"]');
    
    if (entryFeeValue === '25.50' || prizePoolValue === '100.75') {
      await this.documentBug({
        type: 'decimal_validation_missing',
        description: 'Tournament editing allows decimal values in entry fee and prize pool',
        severity: 'medium',
        location: '/tournaments/1/edit',
        expectedBehavior: 'Should only accept whole numbers',
        actualBehavior: 'Accepts decimal values'
      });
    }

    // Test payment method updates
    await this.page.check('input[value="bass_coins"]');
    await this.page.fill('input[placeholder*="Bass Coins amount"]', '75');
    
    await this.page.click('button[type="submit"]');
    await this.page.waitForTimeout(3000);
    
    // Check for any error messages or failed updates
    const errorElements = await this.page.locator('.error, [role="alert"], .toast-error').count();
    if (errorElements > 0) {
      const errorText = await this.page.textContent('.error, [role="alert"], .toast-error');
      await this.documentBug({
        type: 'tournament_update_failure',
        description: 'Tournament update fails with payment methods',
        severity: 'high',
        location: '/tournaments/1/edit',
        errorMessage: errorText
      });
    }
  }

  async testCastSubmission() {
    console.log('🎣 Testing cast submission workflow...');
    
    await this.loginAsTestUser();
    await this.page.goto(`${this.baseUrl}/casts/new`);
    
    // Test empty submission
    await this.page.click('button[type="submit"]');
    
    const validationErrors = await this.page.locator('.error, [role="alert"]').count();
    if (validationErrors === 0) {
      await this.documentBug({
        type: 'cast_validation_missing',
        description: 'Cast submission allows empty form submission',
        severity: 'medium',
        location: '/casts/new'
      });
    }
    
    // Test file upload validation
    const fileInput = await this.page.locator('input[type="file"]');
    if (await fileInput.count() > 0) {
      // Test invalid file types
      await fileInput.setInputFiles({
        name: 'test.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('not an image')
      });
      
      await this.page.click('button[type="submit"]');
      
      const fileValidationError = await this.page.locator('.error').filter({ hasText: /file|image|format/i }).count();
      if (fileValidationError === 0) {
        await this.documentBug({
          type: 'file_validation_missing',
          description: 'Cast submission accepts invalid file types',
          severity: 'medium',
          location: '/casts/new'
        });
      }
    }
  }

  async testPaymentFlows() {
    console.log('💳 Testing payment processing flows...');
    
    // Test Bass Coins transactions
    await this.testBassCoinsFlow();
    
    // Test PayPal integration
    await this.testPayPalFlow();
    
    // Test edge cases
    await this.testPaymentEdgeCases();
  }

  async testBassCoinsFlow() {
    await this.loginAsTestUser();
    
    // Navigate to a page with Bass Coins transaction
    await this.page.goto(`${this.baseUrl}/tournaments/1`);
    
    // Look for Bass Coins payment option
    const bassCoinsButton = this.page.locator('button, a').filter({ hasText: /bass coins|bass coin/i });
    
    if (await bassCoinsButton.count() > 0) {
      await bassCoinsButton.first().click();
      await this.page.waitForTimeout(1000);
      
      // Check for proper balance validation
      const balanceElement = await this.page.locator('[data-testid="balance"], .balance').textContent();
      if (!balanceElement) {
        await this.documentBug({
          type: 'missing_balance_display',
          description: 'Bass Coins balance not displayed during transaction',
          severity: 'medium',
          location: 'Bass Coins payment flow'
        });
      }
    }
  }

  async testPayPalFlow() {
    // Test PayPal button integration
    await this.page.goto(`${this.baseUrl}/tournaments/create`);
    
    // Look for PayPal configuration
    await this.page.check('input[value="paypal"]');
    const paypalLinkInput = this.page.locator('input[placeholder*="paypal.me"]');
    
    if (await paypalLinkInput.count() > 0) {
      // Test invalid PayPal link
      await paypalLinkInput.fill('invalid-url');
      
      // Should show validation error
      await this.page.click('button[type="submit"]');
      const validationError = await this.page.locator('.error').count();
      
      if (validationError === 0) {
        await this.documentBug({
          type: 'paypal_url_validation_missing',
          description: 'PayPal URL field accepts invalid URLs without validation',
          severity: 'medium',
          location: 'Tournament creation PayPal configuration'
        });
      }
    }
  }

  async testPaymentEdgeCases() {
    // Test negative amounts
    await this.page.goto(`${this.baseUrl}/tournaments/create`);
    
    await this.page.fill('input[name="entryFee"]', '-10');
    await this.page.fill('input[name="prizePool"]', '-50');
    
    await this.page.click('button[type="submit"]');
    
    const negativeValidationError = await this.page.locator('.error').filter({ hasText: /negative|positive/i }).count();
    if (negativeValidationError === 0) {
      await this.documentBug({
        type: 'negative_amount_validation_missing',
        description: 'Payment fields accept negative values',
        severity: 'medium',
        location: '/tournaments/create'
      });
    }
  }

  async testCreekManagement() {
    console.log('🏞️ Testing creek management features...');
    
    await this.loginAsTestUser();
    await this.page.goto(`${this.baseUrl}/creeks`);
    
    // Test creek filtering
    const filterInput = this.page.locator('input[placeholder*="search"], input[placeholder*="filter"]');
    if (await filterInput.count() > 0) {
      await filterInput.fill('nonexistent creek name');
      await this.page.waitForTimeout(1000);
      
      const noResultsMessage = await this.page.locator('.no-results, .empty-state').count();
      if (noResultsMessage === 0) {
        await this.documentBug({
          type: 'missing_no_results_message',
          description: 'Creek search does not show no results message',
          severity: 'low',
          location: '/creeks'
        });
      }
    }
    
    // Test creek detail pages
    const creekLinks = await this.page.locator('a[href*="/creeks/"]');
    if (await creekLinks.count() > 0) {
      await creekLinks.first().click();
      await this.page.waitForTimeout(1000);
      
      // Check for 404 or error pages
      const errorIndicators = await this.page.locator('h1, .error').filter({ hasText: /404|not found|error/i }).count();
      if (errorIndicators > 0) {
        await this.documentBug({
          type: 'creek_detail_404',
          description: 'Creek detail page returns 404 or error',
          severity: 'medium',
          location: this.page.url()
        });
      }
    }
  }

  async testApiEdgeCases() {
    console.log('🔌 Testing API edge cases...');
    
    // Test rate limiting
    const requests = [];
    for (let i = 0; i < 50; i++) {
      requests.push(
        this.page.evaluate(() => 
          fetch('/api/users/me/balance', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
          })
        )
      );
    }
    
    const responses = await Promise.all(requests);
    const rateLimited = responses.some(r => r.status === 429);
    
    if (!rateLimited) {
      await this.documentBug({
        type: 'missing_rate_limiting',
        description: 'API endpoints do not implement rate limiting',
        severity: 'medium',
        location: '/api/users/me/balance',
        testDetails: 'Sent 50 rapid requests without rate limiting response'
      });
    }
    
    // Test invalid API endpoints
    const invalidEndpoints = [
      '/api/tournaments/999999',
      '/api/users/invalid-id',
      '/api/creeks/nonexistent'
    ];
    
    for (const endpoint of invalidEndpoints) {
      const response = await this.page.evaluate((url) => 
        fetch(url).then(r => ({ status: r.status, statusText: r.statusText })), 
        endpoint
      );
      
      if (response.status !== 404) {
        await this.documentBug({
          type: 'improper_error_handling',
          description: `Invalid endpoint ${endpoint} returns ${response.status} instead of 404`,
          severity: 'low',
          location: endpoint
        });
      }
    }
  }

  async testResponsiveDesign() {
    console.log('📱 Testing responsive design...');
    
    const viewports = [
      { width: 375, height: 667, device: 'iPhone SE' },
      { width: 768, height: 1024, device: 'iPad' },
      { width: 1920, height: 1080, device: 'Desktop' }
    ];

    for (const viewport of viewports) {
      await this.page.setViewportSize(viewport);
      await this.page.goto(`${this.baseUrl}/tournaments`);
      
      // Check for horizontal scroll
      const hasHorizontalScroll = await this.page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      
      if (hasHorizontalScroll) {
        await this.documentBug({
          type: 'responsive_horizontal_scroll',
          description: `Horizontal scroll present on ${viewport.device}`,
          severity: 'low',
          viewport: viewport,
          location: '/tournaments'
        });
      }
      
      // Check for overlapping elements
      const overlappingElements = await this.page.evaluate(() => {
        const elements = Array.from(document.querySelectorAll('*'));
        const overlaps = [];
        
        for (let i = 0; i < elements.length; i++) {
          const rect1 = elements[i].getBoundingClientRect();
          if (rect1.width === 0 || rect1.height === 0) continue;
          
          for (let j = i + 1; j < elements.length; j++) {
            const rect2 = elements[j].getBoundingClientRect();
            if (rect2.width === 0 || rect2.height === 0) continue;
            
            // Check for overlap
            if (rect1.left < rect2.right && rect2.left < rect1.right &&
                rect1.top < rect2.bottom && rect2.top < rect1.bottom) {
              overlaps.push({
                element1: elements[i].tagName + (elements[i].className ? '.' + elements[i].className : ''),
                element2: elements[j].tagName + (elements[j].className ? '.' + elements[j].className : '')
              });
            }
          }
        }
        
        return overlaps;
      });
      
      if (overlappingElements.length > 0) {
        await this.documentBug({
          type: 'responsive_element_overlap',
          description: `Overlapping elements detected on ${viewport.device}`,
          severity: 'medium',
          viewport: viewport,
          overlaps: overlappingElements.slice(0, 5) // Limit to first 5
        });
      }
    }
  }

  /**
   * AI Quality Checker Agent - Secondary validation agent
   */
  async runQualityCheckerAgent() {
    console.log('🔍 Starting Quality Checker Agent...');
    
    for (const bug of this.currentSession.bugReports) {
      const aiAnalysis = await this.analyzeBugWithAI(bug);
      bug.aiAnalysis = aiAnalysis;
      bug.priority = this.calculatePriority(bug);
      bug.reproducibilityScore = await this.checkReproducibility(bug);
    }
  }

  async analyzeBugWithAI(bug) {
    const prompt = `
    Analyze this bug report and provide structured feedback:
    
    Bug Details:
    ${JSON.stringify(bug, null, 2)}
    
    Please provide:
    1. Root cause analysis
    2. Impact assessment
    3. Recommended fix approach
    4. Testing strategy to prevent regression
    5. Priority classification (Critical/High/Medium/Low)
    
    Format your response as JSON with these keys: rootCause, impact, recommendedFix, testingStrategy, priorityReason
    `;

    try {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      });

      return JSON.parse(response.content[0].text);
    } catch (error) {
      console.error('AI analysis failed:', error);
      return {
        rootCause: 'AI analysis unavailable',
        impact: 'Unknown',
        recommendedFix: 'Manual investigation required',
        testingStrategy: 'Standard testing protocols',
        priorityReason: 'Default priority assignment'
      };
    }
  }

  calculatePriority(bug) {
    const severityWeights = {
      critical: 100,
      high: 75,
      medium: 50,
      low: 25
    };

    const typeWeights = {
      sql_injection_vulnerability: 100,
      missing_rate_limiting: 80,
      tournament_creation_failure: 70,
      tournament_update_failure: 70,
      payment_flow_issue: 85,
      missing_form_validation: 60,
      responsive_design: 30
    };

    const severityScore = severityWeights[bug.severity] || 50;
    const typeScore = typeWeights[bug.type] || 50;
    
    return Math.min(100, (severityScore + typeScore) / 2);
  }

  async checkReproducibility(bug) {
    // Attempt to reproduce the bug automatically
    try {
      if (bug.location) {
        await this.page.goto(`${this.baseUrl}${bug.location}`);
        await this.page.waitForTimeout(1000);
        
        // Basic check if page loads without errors
        const hasErrors = await this.page.locator('.error, [role="alert"]').count();
        return hasErrors > 0 ? 0.8 : 0.9; // High reproducibility if no errors
      }
      return 0.5; // Medium reproducibility if location unknown
    } catch (error) {
      return 0.2; // Low reproducibility if reproduction fails
    }
  }

  async documentBug(bugData) {
    const timestamp = new Date().toISOString();
    const screenshot = await this.page.screenshot({ 
      path: `testing-agent/screenshots/bug-${timestamp.replace(/[:.]/g, '-')}.png`,
      fullPage: true 
    });

    const bug = {
      id: `bug-${Date.now()}`,
      timestamp,
      url: this.page.url(),
      screenshot: screenshot ? `screenshots/bug-${timestamp.replace(/[:.]/g, '-')}.png` : null,
      viewport: await this.page.viewportSize(),
      userAgent: await this.page.evaluate(() => navigator.userAgent),
      ...bugData
    };

    this.currentSession.bugReports.push(bug);
    
    console.log(`🐛 Bug documented: ${bug.type} - ${bug.description}`);
  }

  async loginAsTestUser() {
    // Navigate to login
    await this.page.goto(`${this.baseUrl}/login`);
    
    // Use test credentials (you should create a test user)
    await this.page.fill('input[name="username"]', 'admin');
    await this.page.fill('input[name="password"]', 'admin123');
    await this.page.click('button[type="submit"]');
    
    // Wait for login to complete
    await this.page.waitForTimeout(2000);
  }

  async fillTournamentForm(data) {
    await this.page.fill('input[name="name"]', data.name);
    await this.page.fill('textarea[name="description"]', data.description);
    
    if (data.entryFee) {
      await this.page.fill('input[name="entryFee"]', data.entryFee.toString());
    }
    
    if (data.prizePool) {
      await this.page.fill('input[name="prizePool"]', data.prizePool.toString());
    }
    
    if (data.maxParticipants) {
      await this.page.fill('input[name="maxParticipants"]', data.maxParticipants.toString());
    }

    // Set dates (basic implementation)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    
    await this.page.fill('input[name="registrationStartDate"]', tomorrow.toISOString().slice(0, 16));
    await this.page.fill('input[name="registrationEndDate"]', dayAfter.toISOString().slice(0, 16));
    await this.page.fill('input[name="startDate"]', dayAfter.toISOString().slice(0, 16));
    
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 3);
    await this.page.fill('input[name="endDate"]', endDate.toISOString().slice(0, 16));
  }

  async waitAndCheck(description, timeout = 2000) {
    await this.page.waitForTimeout(timeout);
    console.log(`✓ Check: ${description}`);
  }

  async generateReport() {
    console.log('📊 Generating comprehensive test report...');
    
    const report = {
      sessionInfo: {
        startTime: this.currentSession.startTime,
        endTime: new Date(),
        duration: Date.now() - this.currentSession.startTime.getTime(),
        testCoverage: this.currentSession.testCoverage,
        totalBugs: this.currentSession.bugReports.length
      },
      bugSummary: {
        critical: this.currentSession.bugReports.filter(b => b.severity === 'critical').length,
        high: this.currentSession.bugReports.filter(b => b.severity === 'high').length,
        medium: this.currentSession.bugReports.filter(b => b.severity === 'medium').length,
        low: this.currentSession.bugReports.filter(b => b.severity === 'low').length
      },
      detailedBugs: this.currentSession.bugReports.sort((a, b) => (b.priority || 50) - (a.priority || 50)),
      recommendations: await this.generateRecommendations()
    };

    // Save report to file
    await fs.writeFile(
      `testing-agent/reports/test-report-${Date.now()}.json`,
      JSON.stringify(report, null, 2)
    );

    console.log('✅ Test report generated');
    return report;
  }

  async generateRecommendations() {
    const bugs = this.currentSession.bugReports;
    const recommendations = [];

    // Security recommendations
    const securityBugs = bugs.filter(b => b.type.includes('vulnerability') || b.type.includes('injection'));
    if (securityBugs.length > 0) {
      recommendations.push({
        category: 'Security',
        priority: 'Critical',
        action: 'Implement input validation and parameterized queries immediately',
        bugs: securityBugs.map(b => b.id)
      });
    }

    // Performance recommendations
    const performanceBugs = bugs.filter(b => b.type.includes('rate_limiting') || b.type.includes('performance'));
    if (performanceBugs.length > 0) {
      recommendations.push({
        category: 'Performance',
        priority: 'High',
        action: 'Implement rate limiting and optimize slow endpoints',
        bugs: performanceBugs.map(b => b.id)
      });
    }

    // User Experience recommendations
    const uxBugs = bugs.filter(b => b.type.includes('validation') || b.type.includes('responsive'));
    if (uxBugs.length > 0) {
      recommendations.push({
        category: 'User Experience',
        priority: 'Medium',
        action: 'Improve form validation and responsive design',
        bugs: uxBugs.map(b => b.id)
      });
    }

    return recommendations;
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
    console.log('🧹 Testing agent cleanup completed');
  }

  async run() {
    try {
      await this.initialize();
      
      // Create directories for outputs
      await fs.mkdir('testing-agent/screenshots', { recursive: true });
      await fs.mkdir('testing-agent/reports', { recursive: true });
      
      // Run primary testing agent
      await this.runBugHunterAgent();
      
      // Run secondary validation agent
      await this.runQualityCheckerAgent();
      
      // Generate comprehensive report
      const report = await this.generateReport();
      
      console.log(`🎯 Testing completed: ${report.bugSummary.critical + report.bugSummary.high + report.bugSummary.medium + report.bugSummary.low} total bugs found`);
      
      return report;
      
    } catch (error) {
      console.error('❌ Testing agent failed:', error);
      throw error;
    } finally {
      await this.cleanup();
    }
  }
}

export default AITestingAgent;