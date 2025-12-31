import 'dotenv/config';
import { WalmartScraper } from './server/services/walmart-scraper.js';

async function testWalmartScraper() {
  console.log('🧪 Testing Walmart Scraper...');

  const scraper = new WalmartScraper();

  try {
    const lures = await scraper.scrapeLures();
    console.log(`✅ Scraper completed! Found ${lures.length} lures`);

    if (lures.length > 0) {
      console.log('📊 Sample lures:');
      lures.slice(0, 3).forEach((lure, i) => {
        console.log(`${i + 1}. ${lure.name} - $${lure.price} (${lure.brand})`);
      });
    } else {
      console.log('❌ No lures found - scraper may need debugging');
    }
  } catch (error) {
    console.error('❌ Scraper failed:', error.message);
  }
}

testWalmartScraper();