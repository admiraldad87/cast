import { BerkleyScraper } from './server/services/lure-scrapers.js';

async function testBerkleyScraper() {
  console.log('🧪 Testing Berkley Scraper...');
  const scraper = new BerkleyScraper();
  try {
    const lures = await scraper.scrapeLures();
    console.log(`✅ Scraped ${lures.length} lures from Berkley`);
    lures.slice(0, 5).forEach((lure, i) => {
      console.log(`${i + 1}. ${lure.name} - $${lure.price} (${lure.productUrl})`);
    });
  } catch (error) {
    console.error('❌ Error testing Berkley scraper:', error);
  }
}

testBerkleyScraper();