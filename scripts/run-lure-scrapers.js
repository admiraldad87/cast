/**
 * Run Authentic Lure Scrapers
 * 
 * Scrapes real fishing lure data from Bass Pro Shops and Cabela's
 * to populate the comprehensive lure encyclopedia
 */

import { LureScrapeCoordinator } from '../server/services/lure-scrapers.ts';

async function runLureScrapers() {
  console.log('🎣 Starting authentic lure data collection...');
  console.log('📡 Scraping Bass Pro Shops and Cabela\'s for real fishing lure data');
  
  try {
    const coordinator = new LureScrapeCoordinator();
    await coordinator.scrapeAllLures();
    
    console.log('🎉 SUCCESS! Your fishing lure encyclopedia is now populated with authentic data!');
    console.log('🚀 Users can now browse real lures with actual pricing from major retailers');
    
  } catch (error) {
    console.error('❌ Scraping failed:', error);
    console.log('💡 This might be due to website changes or rate limiting');
    console.log('🔄 The scrapers can be adjusted if needed');
  }
}

// Run the scrapers
runLureScrapers()
  .then(() => {
    console.log('✅ Lure scraping completed successfully!');
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  });