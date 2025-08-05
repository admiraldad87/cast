import { chromium } from 'playwright';

async function testLureDetailPage() {
  const browser = await chromium.launch({
    headless: false,
    devtools: true
  });
  
  const page = await browser.newPage();
  
  // Enable verbose logging
  page.on('console', msg => {
    console.log(`🖥️ Browser: ${msg.type()}: ${msg.text()}`);
  });
  
  page.on('pageerror', error => {
    console.error(`❌ Page Error: ${error.message}`);
  });
  
  page.on('response', response => {
    if (response.url().includes('/api/lures/')) {
      console.log(`📡 API Response: ${response.status()} ${response.url()}`);
    }
  });

  try {
    console.log('🚀 Starting lure detail page test...');
    
    // First, go to the lures page
    console.log('📄 Navigating to lures page...');
    await page.goto('http://localhost:3000/lures', { waitUntil: 'networkidle' });
    
    // Wait for lures to load
    console.log('⏳ Waiting for lures to load...');
    await page.waitForSelector('[data-testid="lure-card"], .grid .cursor-pointer', { timeout: 10000 });
    
    // Get all lure links
    const lureLinks = await page.$$eval('a[href*="/lures/"]', links => 
      links.map(link => ({
        href: link.href,
        text: link.textContent?.trim() || 'No text'
      }))
    );
    
    console.log(`🔗 Found ${lureLinks.length} lure links:`);
    lureLinks.forEach((link, i) => {
      console.log(`  ${i + 1}. ${link.href} - "${link.text}"`);
    });
    
    if (lureLinks.length === 0) {
      console.log('❌ No lure links found on the page');
      await page.screenshot({ path: 'lures-page-no-links.png' });
      return;
    }
    
    // Test the first lure link
    const firstLureLink = lureLinks[0];
    console.log(`🔍 Testing first lure link: ${firstLureLink.href}`);
    
    // Click on the first lure
    await page.click(`a[href="${firstLureLink.href.replace('http://localhost:3000', '')}"]`);
    
    // Wait for navigation
    await page.waitForLoadState('networkidle');
    
    console.log(`📍 Current URL: ${page.url()}`);
    
    // Check if we're on a lure detail page
    const currentUrl = page.url();
    if (currentUrl.includes('/lures/') && currentUrl !== 'http://localhost:3000/lures') {
      console.log('✅ Successfully navigated to lure detail page');
      
      // Wait for content to load and check for error states
      await page.waitForTimeout(2000);
      
      // Check for "Lure Not Found" error
      const notFoundError = await page.$('text="Lure Not Found"');
      if (notFoundError) {
        console.log('❌ "Lure Not Found" error displayed');
        await page.screenshot({ path: 'lure-not-found-error.png' });
        
        // Check the API call that failed
        const lureId = currentUrl.split('/lures/')[1];
        console.log(`🔍 Testing API endpoint directly: /api/lures/${lureId}`);
        
        const response = await page.goto(`http://localhost:3000/api/lures/${lureId}`);
        const apiResult = await response.text();
        console.log(`📡 API Response: ${response.status()}`);
        console.log(`📄 API Body: ${apiResult}`);
        
      } else {
        console.log('✅ Lure detail page loaded successfully');
        
        // Check for key elements
        const hasTitle = await page.$('h1') !== null;
        const hasImage = await page.$('img') !== null;
        const hasSpecs = await page.$('text="Specifications"') !== null;
        
        console.log(`📊 Page elements found:`);
        console.log(`  - Title: ${hasTitle}`);
        console.log(`  - Image: ${hasImage}`);
        console.log(`  - Specifications: ${hasSpecs}`);
        
        await page.screenshot({ path: 'lure-detail-success.png' });
      }
      
    } else {
      console.log('❌ Failed to navigate to lure detail page');
      await page.screenshot({ path: 'navigation-failed.png' });
    }
    
  } catch (error) {
    console.error(`❌ Test failed: ${error.message}`);
    await page.screenshot({ path: 'test-error.png' });
  } finally {
    await browser.close();
  }
}

// Run the test
testLureDetailPage().catch(console.error);