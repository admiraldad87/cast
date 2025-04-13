import { CronJob } from 'cron';
import { refreshAllCreekCaches } from '../utils/creek-cache';
import { clearMetadataCache } from '../utils/creek-metadata-processor';

// Cron job instance
let creekCacheJob: CronJob | null = null;

/**
 * Start the creek cache refresh cron job
 * Refreshes the creek cache every hour to ensure data is up-to-date
 */
export function startCreekCacheJob() {
  if (creekCacheJob) {
    console.log('Creek cache job is already running');
    return;
  }

  console.log('Starting creek cache refresh job (every hour)');
  
  // Run the job every hour - execute at the top of every hour
  // Cron format: seconds minutes hours dayOfMonth month dayOfWeek
  creekCacheJob = new CronJob('0 0 * * * *', async () => {
    console.log(`Running scheduled creek cache refresh: ${new Date().toISOString()}`);
    try {
      // Clear metadata cache to force fresh data from USGS API
      clearMetadataCache();
      console.log('Creek metadata cache cleared - will fetch fresh USGS data');
      
      // Use minimal refresh to avoid heavy processing
      // This only refreshes essential caches like county list
      // Individual creek data will be fetched on-demand when needed
      await refreshAllCreekCaches({ minimal: true });
      console.log('Scheduled minimal creek cache refresh completed successfully');
    } catch (error) {
      console.error('Error in scheduled creek cache refresh:', error);
    }
  }, null, true);
  
  console.log('Creek cache job started successfully');
}

/**
 * Stop the creek cache refresh cron job
 */
export function stopCreekCacheJob() {
  if (creekCacheJob) {
    creekCacheJob.stop();
    creekCacheJob = null;
    console.log('Creek cache job stopped');
  } else {
    console.log('No creek cache job running to stop');
  }
}