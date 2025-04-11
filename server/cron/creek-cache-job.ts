import cron from 'cron';
import { refreshAllCreekCaches } from '../utils/creek-cache';

// Create a cron job that runs every hour to refresh the creek caches
// This ensures that even if no one is accessing the site, the data stays fresh
const creekCacheRefreshJob = new cron.CronJob(
  '0 * * * *', // Runs at minute 0 of every hour (hourly)
  async () => {
    console.log('Running scheduled creek cache refresh job');
    try {
      await refreshAllCreekCaches();
      console.log('Scheduled creek cache refresh completed successfully');
    } catch (error) {
      console.error('Error in scheduled creek cache refresh:', error);
    }
  },
  null, // onComplete
  false, // start automatically?
  'America/New_York' // timezone
);

export function startCreekCacheJob() {
  creekCacheRefreshJob.start();
  console.log('Creek cache refresh job scheduled to run hourly');
}

export function stopCreekCacheJob() {
  creekCacheRefreshJob.stop();
  console.log('Creek cache refresh job stopped');
}

export default creekCacheRefreshJob;