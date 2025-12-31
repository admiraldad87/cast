import 'dotenv/config';
import * as cheerio from 'cheerio';
import fetch from 'node-fetch';

async function inspectBassProHTML() {
  console.log('🔍 Inspecting Bass Pro Shops HTML structure...');

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
    'Cache-Control': 'max-age=0',
    'sec-ch-ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"macOS"'
  };

  try {
    const url = 'https://www.basspro.com/shop/en/search?query=crankbait&limit=24';
    console.log(`Fetching ${url}...`);

    const response = await fetch(url, { headers, timeout: 15000 });

    if (!response.ok) {
      console.log(`❌ HTTP ${response.status}`);
      return;
    }

    const html = await response.text();
    console.log(`📄 Got ${html.length} characters of HTML`);

    const $ = cheerio.load(html);

    // Look for common product container patterns
    const potentialSelectors = [
      '.product-tile',
      '.product-item',
      '.plp-product-tile',
      '[data-product]',
      '.product-card',
      '.product-listing-item',
      '.product',
      '.item',
      '.product-grid-item',
      '.search-result-item',
      '.product-container',
      '.product_listing_container',
      '.grid_mode',
      '.product-list',
      '.products-grid',
      '.search-results'
    ];

    console.log('\n🔍 Testing selectors:');
    for (const selector of potentialSelectors) {
      const count = $(selector).length;
      if (count > 0) {
        console.log(`✅ ${selector}: ${count} elements`);

        // Show sample of first element
        const first = $(selector).first();
        const text = first.text().trim().substring(0, 100);
        console.log(`   Sample text: "${text}..."`);

        // Check for common data attributes
        const dataAttrs = Object.keys(first.attr() || {}).filter(attr => attr.startsWith('data-'));
        if (dataAttrs.length > 0) {
          console.log(`   Data attributes: ${dataAttrs.join(', ')}`);
        }
      }
    }

    // Look for JSON data in script tags
    console.log('\n🔍 Looking for JSON data in scripts:');
    $('script').each((i, elem) => {
      const scriptContent = $(elem).html();
      if (scriptContent && scriptContent.includes('product') && scriptContent.length < 5000) {
        console.log(`📋 Script ${i} contains product data (${scriptContent.length} chars)`);
        console.log(scriptContent.substring(0, 200) + '...');
      }
    });

    // Look for any elements containing "crankbait" or price patterns
    console.log('\n🔍 Looking for product-like content:');
    const productPatterns = $('*').filter((i, elem) => {
      const text = $(elem).text().toLowerCase();
      return text.includes('crankbait') || /\$\d+\.?\d*/.test(text);
    });

    console.log(`Found ${productPatterns.length} elements with product-like content`);

    if (productPatterns.length > 0) {
      productPatterns.slice(0, 5).each((i, elem) => {
        const el = $(elem);
        console.log(`Product ${i + 1}: ${el.prop('tagName')}.${el.attr('class') || 'no-class'} - "${el.text().trim().substring(0, 150)}..."`);
      });
    }

    // Look for product listing containers specifically
    console.log('\n🔍 Looking for product listing containers:');
    const containers = [
      '.product_listing_container',
      '.search-results',
      '.product-grid',
      '#product-listing',
      '.products'
    ];

    for (const container of containers) {
      const $container = $(container);
      if ($container.length > 0) {
        console.log(`✅ Found container: ${container} (${$container.length} elements)`);
        const children = $container.children();
        console.log(`   Container has ${children.length} children`);

        if (children.length > 0) {
          const firstChild = children.first();
          console.log(`   First child: ${firstChild.prop('tagName')}.${firstChild.attr('class') || 'no-class'}`);
          console.log(`   First child text: "${firstChild.text().trim().substring(0, 100)}..."`);
        }
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

inspectBassProHTML();