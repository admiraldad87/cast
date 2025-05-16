/**
 * Price Scraper Cron Job
 * 
 * This module manages the scheduled job for scraping lure prices
 * and checking price alerts. It runs twice daily at:
 * - Midnight EST (5:00 AM UTC)
 * - 2:00 PM EST (7:00 PM UTC)
 */

import { CronJob } from 'cron';
import { PriceScraper } from '../utils/price-scraper';
import { logger } from '../utils/logger';

// Cron job instance
let priceScraperJob: CronJob | null = null;

/**
 * Start the price scraper cron job
 * Scrapes prices twice daily at midnight and 2:00 PM EST
 */
export function startPriceScraperJob() {
  if (priceScraperJob) {
    logger.info('Price scraper job is already running');
    return;
  }

  logger.info('Starting price scraper job (twice daily at midnight and 2:00 PM EST)');
  
  // Run the job twice daily
  // At midnight EST (5:00 AM UTC) and 2:00 PM EST (7:00 PM UTC)
  // Cron format: seconds minutes hours dayOfMonth month dayOfWeek
  priceScraperJob = new CronJob('0 0 5,19 * * *', async () => {
    const now = new Date();
    logger.info(`Running scheduled price scraping: ${now.toISOString()}`);
    
    try {
      // Scrape all active sources
      await PriceScraper.scrapeAllActiveSources();
      logger.info('Scheduled price scraping completed successfully');
    } catch (error) {
      logger.error('Error in scheduled price scraping:', error);
    }
  }, null, true);
  
  logger.info('Price scraper job started successfully');
  
  // Log the next run time
  const nextRun = priceScraperJob.nextDate();
  const nextRunMs = nextRun.valueOf();
  const nextRunDate = new Date(nextRunMs);
  logger.info(`Next price scraping run: ${nextRunDate.toISOString()}`);
}

/**
 * Stop the price scraper job
 */
export function stopPriceScraperJob() {
  if (priceScraperJob) {
    priceScraperJob.stop();
    priceScraperJob = null;
    logger.info('Price scraper job stopped');
  } else {
    logger.info('No price scraper job running to stop');
  }
}

/**
 * Trigger an immediate price scraping run
 */
export async function triggerPriceScraperJob() {
  logger.info('Manually triggering price scraping');
  try {
    await PriceScraper.scrapeAllActiveSources();
    logger.info('Manual price scraping completed successfully');
    return true;
  } catch (error) {
    logger.error('Error in manual price scraping:', error);
    throw error;
  }
}