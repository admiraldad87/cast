import { BerkleyScraper } from './server/services/lure-scrapers.js';

async function testBerkleyPlugin() {
  console.log('🧪 Testing Berkley Fishing Scraper Plugin...');
  
  const scraper = new BerkleyScraper();
  console.log(`📍 Source: ${scraper.name}`);
  console.log(`🌐 Base URL: ${scraper.baseUrl}`);
  
  try {
    const startTime = Date.now();
    const lures = await scraper.scrapeLures();
    const duration = Date.now() - startTime;
    
    console.log(`\n✅ Scrape completed in ${duration}ms`);
    console.log(`📊 Found ${lures.length} lures`);
    
    if (lures.length > 0) {
      console.log('\n🎣 Sample lures:');
      lures.slice(0, 3).forEach((lure, i) => {
        console.log(`${i + 1}. ${lure.name}`);
        console.log(`   Brand: ${lure.brand}`);
        console.log(`   Price: $${lure.price}`);
        console.log(`   Category: ${lure.category}`);
        console.log(`   In Stock: ${lure.inStock}`);
        console.log(`   URL: ${lure.productUrl}`);
        console.log('');
      });
    } else {
      console.log('❌ No lures found');
    }
    
  } catch (error) {
    console.error('❌ Scrape failed:', error.message);
    console.error(error.stack);
  }
}

testBerkleyPlugin().catch(console.error);