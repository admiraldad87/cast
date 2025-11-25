const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  try {
    console.log('🚀 Testing lures page...');
    
    // Navigate to lures page
    await page.goto('http://localhost:5000/lures');
    await page.waitForLoadState('networkidle');
    
    // Take a screenshot
    await page.screenshot({ path: 'lures-page-test.png', fullPage: true });
    console.log('📸 Screenshot saved as lures-page-test.png');
    
    // Check if lures are loaded
    const lureCards = await page.locator('[data-testid="lure-card"], .lure-card, .grid > div').count();
    console.log(`🎣 Found ${lureCards} lure cards`);
    
    // Check if images are loading
    const images = await page.locator('img').all();
    console.log(`🖼️ Found ${images.length} images on page`);
    
    for (let i = 0; i < Math.min(5, images.length); i++) {
      const img = images[i];
      const src = await img.getAttribute('src');
      const alt = await img.getAttribute('alt');
      console.log(`Image ${i + 1}: src="${src}", alt="${alt}"`);
    }
    
    // Check for hero section
    const heroSection = await page.locator('.hero, [class*="hero"], h1').first();
    if (await heroSection.isVisible()) {
      const heroText = await heroSection.textContent();
      console.log(`🦸 Hero section found: "${heroText}"`);
    } else {
      console.log('❌ No hero section found');
    }
    
    // Check for filters
    const filters = await page.locator('select, .filter, [class*="filter"]').count();
    console.log(`🔍 Found ${filters} filter elements`);
    
    // Check page structure
    const pageStructure = await page.evaluate(() => {
      const main = document.querySelector('main, .main, [role="main"]');
      if (!main) return 'No main content area found';
      
      const children = Array.from(main.children).map(child => ({
        tag: child.tagName,
        class: child.className,
        text: child.textContent?.substring(0, 50) + '...'
      }));
      
      return children;
    });
    
    console.log('📋 Page structure:', JSON.stringify(pageStructure, null, 2));
    
    await page.waitForTimeout(3000); // Keep browser open for manual inspection
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await browser.close();
  }
})();