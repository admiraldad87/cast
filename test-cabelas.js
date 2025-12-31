import 'dotenv/config';
import { CabelasScraper } from './server/services/lure-scrapers.js';

async function testCabelasScraper() {
  console.log('🧪 Testing Cabela\'s Scraper...');

  const scraper = new CabelasScraper();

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

testCabelasScraper();