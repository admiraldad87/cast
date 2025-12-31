import 'dotenv/config';
import * as cheerio from 'cheerio';
import fetch from 'node-fetch';

async function inspectCabelasHTML() {
  console.log('🔍 Inspecting Cabela\'s HTML structure...');

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1'
  };

  try {
    const url = 'https://www.cabelas.com/fishing/hard-baits/crankbaits';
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
      '.product-container'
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

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

inspectCabelasHTML();