import { CronJob } from 'cron';
import { logger } from './logger';
import { calculateBaselines } from './creek-baseline-calculator';

const jobs: CronJob[] = [];

/**
 * Initialize and start all scheduled jobs
 */
export function initScheduler() {
  // Schedule daily baseline calculations at 3:00 AM
  const baselineJob = new CronJob(
    '0 3 * * *',  // Run at 3:00 AM every day
    async () => {
      logger.info('Running scheduled baseline calculation job');
      try {
        await calculateBaselines();
        logger.info('Scheduled baseline calculation job completed successfully');
      } catch (error) {
        logger.error('Error in scheduled baseline calculation job:', error);
      }
    },
    null,  // onComplete
    false, // start
    'America/New_York' // timezone
  );
  
  // Add job to the list and start it
  jobs.push(baselineJob);
  baselineJob.start();
  
  logger.info('Scheduler initialized with baseline calculation job');
}

/**
 * Stop all scheduled jobs
 */
export function stopScheduler() {
  jobs.forEach(job => {
    if (job.running) {
      job.stop();
    }
  });
  logger.info('All scheduled jobs stopped');
}