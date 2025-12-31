import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

async function inspectBassProPage() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Cache-Control': 'max-age=0'
  };

  // Try different possible URLs
  const urls = [
    'https://www.basspro.com/',
    'https://www.basspro.com/shop/en',
    'https://www.basspro.com/shop/en/fishing',
    'https://www.basspro.com/shop/Fishing/c/10151',
    'https://www.basspro.com/shop/Hard-Baits/c/1015115'
  ];

  for (const url of urls) {
    try {
      console.log(`\nTrying ${url}...`);
      const response = await fetch(url, { headers });
      const html = await response.text();
      const $ = cheerio.load(html);

      console.log('Page title:', $('title').text());
      console.log('Status:', response.status);

      if (response.status === 200 && !$('title').text().toLowerCase().includes('access denied')) {
        console.log('SUCCESS! Found working URL');

        // Look for navigation links to categories
        console.log('Looking for fishing category links...');
        $('a[href*="fishing"], a[href*="Fishing"], a[href*="bait"], a[href*="lure"]').each((i, el) => {
          if (i < 10) {
            const href = $(el).attr('href');
            const text = $(el).text().trim();
            if (text && href && href.includes('basspro.com')) {
              console.log(`Category: ${text} -> ${href}`);
            }
          }
        });

        // Look for any product listings
        const productSelectors = [
          '.product-card',
          '.product-item',
          '.product-tile',
          '[data-product]',
          '.product-listing'
        ];

        for (const selector of productSelectors) {
          const count = $(selector).length;
          if (count > 0) {
            console.log(`Found ${count} products with selector: ${selector}`);
            break;
          }
        }

        break;
      }
    } catch (error) {
      console.error(`Error fetching ${url}:`, error.message);
    }
  }
}

inspectBassProPage().catch(console.error);