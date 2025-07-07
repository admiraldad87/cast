/**
 * Comprehensive Link Checker for OurCasts Platform
 * Tests all routes, navigation links, and internal references for 404s and broken links
 */

import fs from 'fs';
import path from 'path';

class LinkChecker {
  constructor() {
    this.baseUrl = 'http://localhost:5000';
    this.results = {
      working: [],
      broken: [],
      redirects: [],
      errors: []
    };
    this.tested = new Set();
  }

  async testUrl(url, description = '', expectedStatus = 200) {
    if (this.tested.has(url)) return;
    this.tested.add(url);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'OurCasts-LinkChecker/1.0'
        },
        redirect: 'manual'
      });

      const result = {
        url,
        description,
        status: response.status,
        statusText: response.statusText,
        timestamp: new Date().toISOString()
      };

      if (response.status === expectedStatus) {
        this.results.working.push(result);
        console.log(`✅ ${description || url} - ${response.status}`);
      } else if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        result.redirectTo = location;
        this.results.redirects.push(result);
        console.log(`🔄 ${description || url} - ${response.status} → ${location}`);
      } else if (response.status === 401 || response.status === 403) {
        // Authentication-protected endpoints (expected behavior)
        if (!this.results.protected) this.results.protected = [];
        result.note = 'Authentication required';
        this.results.protected.push(result);
        console.log(`🔒 ${description || url} - ${response.status} Protected (Auth Required)`);
      } else if (response.status === 404) {
        this.results.broken.push(result);
        console.log(`❌ ${description || url} - 404 NOT FOUND`);
      } else {
        this.results.errors.push(result);
        console.log(`⚠️ ${description || url} - ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      const result = {
        url,
        description,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      this.results.errors.push(result);
      console.log(`💥 ${description || url} - ERROR: ${error.message}`);
    }
  }

  async checkMainRoutes() {
    console.log('\n🏠 Testing Main Public Routes...');
    
    const publicRoutes = [
      { path: '/', desc: 'Homepage' },
      { path: '/login', desc: 'Login page' },
      { path: '/creators', desc: 'Creators listing' },
      { path: '/creeks', desc: 'Creeks listing' },
      { path: '/tournaments', desc: 'Tournaments listing' },
      { path: '/lures', desc: 'Lures encyclopedia' },
      { path: '/forum', desc: 'Forum page' },
      { path: '/add-cast', desc: 'Add cast page' },
      { path: '/collections', desc: 'Collections page' },
      { path: '/profile', desc: 'Profile page' },
      { path: '/notifications', desc: 'Notifications page' },
      { path: '/creator-dashboard', desc: 'Creator dashboard' },
      { path: '/my-tournaments', desc: 'My tournaments' },
      { path: '/create-tournament', desc: 'Create tournament' },
      { path: '/user-tutorials', desc: 'User tutorials' },
      { path: '/catches', desc: 'Catches page' }
    ];

    for (const route of publicRoutes) {
      await this.testUrl(`${this.baseUrl}${route.path}`, route.desc);
    }
  }

  async checkAdminRoutes() {
    console.log('\n👑 Testing Admin Routes...');
    
    const adminRoutes = [
      { path: '/admin', desc: 'Admin dashboard' },
      { path: '/admin/users', desc: 'Admin users' },
      { path: '/admin/creators', desc: 'Admin creators' },
      { path: '/admin/tournaments', desc: 'Admin tournaments' },
      { path: '/admin/lures', desc: 'Admin lures' },
      { path: '/admin/casts', desc: 'Admin casts' },
      { path: '/admin/categories', desc: 'Admin categories' },
      { path: '/admin/settings', desc: 'Admin settings' },
      { path: '/admin/site-settings', desc: 'Admin site settings' },
      { path: '/admin/permissions', desc: 'Admin permissions' },
      { path: '/admin/bass-coins', desc: 'Admin bass coins' },
      { path: '/admin/menu', desc: 'Admin menu' },
      { path: '/admin/pages', desc: 'Admin pages' },
      { path: '/admin/seo', desc: 'Admin SEO' },
      { path: '/admin/theme', desc: 'Admin theme' },
      { path: '/admin/notifications', desc: 'Admin notifications' },
      { path: '/admin/media', desc: 'Admin media' },
      { path: '/admin/email', desc: 'Admin email' },
      { path: '/admin/roadmap', desc: 'Admin roadmap' },
      { path: '/admin/achievements', desc: 'Admin achievements' },
      { path: '/admin/creeks', desc: 'Admin creeks' },
      { path: '/admin/testing-reports', desc: 'Admin testing reports' },
      { path: '/admin/verification-requests', desc: 'Admin verification requests' },
      { path: '/admin/blog-categories', desc: 'Admin blog categories' },
      { path: '/admin/tutorial-management', desc: 'Admin tutorial management' },
      { path: '/admin/faq-management', desc: 'Admin FAQ management' },
      { path: '/admin/cron-jobs', desc: 'Admin cron jobs' },
      { path: '/admin/documentation', desc: 'Admin documentation' },
      { path: '/admin/merchandise-sources', desc: 'Admin merchandise' },
      { path: '/admin/creator-types', desc: 'Admin creator types' },
      { path: '/admin/creator-levels', desc: 'Admin creator levels' },
      { path: '/admin/creator-import', desc: 'Admin creator import' }
    ];

    for (const route of adminRoutes) {
      await this.testUrl(`${this.baseUrl}${route.path}`, route.desc, 401); // Expect 401 without auth
    }
  }

  async checkAPIEndpoints() {
    console.log('\n🔌 Testing API Endpoints...');
    
    const apiEndpoints = [
      { path: '/api/users/me', desc: 'Get current user' },
      { path: '/api/creators', desc: 'Get creators list' },
      { path: '/api/casts', desc: 'Get casts list' },
      { path: '/api/creeks', desc: 'Get creeks list' },
      { path: '/api/tournaments', desc: 'Get tournaments list' },
      { path: '/api/tournaments/active', desc: 'Get active tournaments' },
      { path: '/api/tournaments/upcoming', desc: 'Get upcoming tournaments' },
      { path: '/api/lures', desc: 'Get lures list' },
      { path: '/api/collections', desc: 'Get collections' },
      { path: '/api/comments', desc: 'Get comments' },
      { path: '/api/notifications', desc: 'Get notifications' },
      { path: '/api/counties', desc: 'Get counties' },
      { path: '/api/categories', desc: 'Get categories' },
      { path: '/api/stats/overview', desc: 'Get stats overview' },
      { path: '/api/bass-coins/balance', desc: 'Get bass coins balance' },
      { path: '/api/tutorials', desc: 'Get tutorials' },
      { path: '/api/achievements', desc: 'Get achievements' }
    ];

    for (const endpoint of apiEndpoints) {
      await this.testUrl(`${this.baseUrl}${endpoint.path}`, endpoint.desc);
    }
  }

  async checkDynamicRoutes() {
    console.log('\n🎯 Testing Dynamic Routes with Sample IDs...');
    
    // Test with sample IDs that should exist or return proper 404s
    const dynamicRoutes = [
      { path: '/creator/1', desc: 'Creator detail page' },
      { path: '/creator/999999', desc: 'Non-existent creator (should 404)', expectedStatus: 404 },
      { path: '/creek/OH/Paint-Creek-at-Chillicothe', desc: 'Creek detail page' },
      { path: '/creek/XX/NonExistent-Creek', desc: 'Non-existent creek (should 404)', expectedStatus: 404 },
      { path: '/lures/1', desc: 'Lure detail page' },
      { path: '/lures/999999', desc: 'Non-existent lure (should 404)', expectedStatus: 404 },
      { path: '/tournament/1', desc: 'Tournament detail page' },
      { path: '/tournament/999999', desc: 'Non-existent tournament (should 404)', expectedStatus: 404 },
      { path: '/collection/1', desc: 'Collection detail page' },
      { path: '/collection/999999', desc: 'Non-existent collection (should 404)', expectedStatus: 404 }
    ];

    for (const route of dynamicRoutes) {
      await this.testUrl(`${this.baseUrl}${route.path}`, route.desc, route.expectedStatus || 200);
    }
  }

  async checkStaticAssets() {
    console.log('\n📁 Testing Static Assets...');
    
    const staticAssets = [
      { path: '/favicon.ico', desc: 'Favicon' },
      { path: '/robots.txt', desc: 'Robots.txt' },
      { path: '/sitemap.xml', desc: 'Sitemap' },
      { path: '/manifest.json', desc: 'Web manifest' }
    ];

    for (const asset of staticAssets) {
      await this.testUrl(`${this.baseUrl}${asset.path}`, asset.desc);
    }
  }

  async checkSpecialPages() {
    console.log('\n⚡ Testing Special Pages...');
    
    const specialPages = [
      { path: '/maintenance', desc: 'Maintenance page' },
      { path: '/auth-test', desc: 'Auth test page' },
      { path: '/notifications-test', desc: 'Notifications test page' },
      { path: '/some-nonexistent-page', desc: 'Random 404 page (should show 404)', expectedStatus: 404 }
    ];

    for (const page of specialPages) {
      await this.testUrl(`${this.baseUrl}${page.path}`, page.desc, page.expectedStatus || 200);
    }
  }

  generateReport() {
    const report = {
      summary: {
        total: this.tested.size,
        working: this.results.working.length,
        broken: this.results.broken.length,
        redirects: this.results.redirects.length,
        errors: this.results.errors.length,
        protected: this.results.protected ? this.results.protected.length : 0
      },
      details: this.results,
      timestamp: new Date().toISOString(),
      recommendations: []
    };

    // Generate recommendations
    if (report.summary.broken > 0) {
      report.recommendations.push({
        type: 'broken_links',
        priority: 'high',
        message: `Found ${report.summary.broken} broken links that return 404. These should be fixed or removed.`
      });
    }

    if (report.summary.errors > 0) {
      report.recommendations.push({
        type: 'server_errors',
        priority: 'medium',
        message: `Found ${report.summary.errors} server errors. These may indicate backend issues.`
      });
    }

    if (report.summary.redirects > 0) {
      report.recommendations.push({
        type: 'redirects',
        priority: 'low',
        message: `Found ${report.summary.redirects} redirects. Verify these are intentional.`
      });
    }

    return report;
  }

  async runFullCheck() {
    console.log('🔍 Starting Comprehensive Link Check for OurCasts Platform...\n');
    
    await this.checkMainRoutes();
    await this.checkAdminRoutes();
    await this.checkAPIEndpoints();
    await this.checkDynamicRoutes();
    await this.checkStaticAssets();
    await this.checkSpecialPages();

    const report = this.generateReport();
    
    console.log('\n📋 FINAL REPORT:');
    console.log(`✅ Working links: ${report.summary.working}`);
    console.log(`❌ Broken links: ${report.summary.broken}`);
    console.log(`🔒 Protected endpoints: ${report.summary.protected}`);
    console.log(`🔄 Redirects: ${report.summary.redirects}`);
    console.log(`💥 Errors: ${report.summary.errors}`);
    console.log(`📊 Total tested: ${report.summary.total}`);

    if (report.summary.broken > 0) {
      console.log('\n❌ BROKEN LINKS FOUND:');
      report.details.broken.forEach(item => {
        console.log(`  - ${item.description}: ${item.url}`);
      });
    }

    if (report.summary.protected > 0) {
      console.log('\n🔒 AUTHENTICATION-PROTECTED ENDPOINTS (Expected Behavior):');
      report.details.protected.forEach(item => {
        console.log(`  - ${item.description}: ${item.url} - ${item.status} (Auth Required)`);
      });
    }

    if (report.summary.errors > 0) {
      console.log('\n💥 ERRORS FOUND:');
      report.details.errors.forEach(item => {
        console.log(`  - ${item.description}: ${item.url} - ${item.error || 'Server error'}`);
      });
    }

    // Save detailed report
    fs.writeFileSync('link-check-report.json', JSON.stringify(report, null, 2));
    console.log('\n📄 Detailed report saved to: link-check-report.json');

    return report;
  }
}

// Run the link checker
const checker = new LinkChecker();
checker.runFullCheck().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('Link checker failed:', error);
  process.exit(1);
});