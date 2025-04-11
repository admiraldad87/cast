import { CronJob } from 'cron';
import { logger } from './logger';
import { calculateBaselines } from './creek-baseline-calculator';

// Store all jobs to manage them easily
const scheduledJobs: { [key: string]: CronJob } = {};

/**
 * Initialize and start all scheduled jobs
 */
export function initScheduler() {
  try {
    // Schedule baseline calculations to run daily at 2:00 AM
    // This timing ensures minimal disruption to user experience
    const baselineJob = new CronJob(
      '0 2 * * *', // cron syntax: minute hour day-of-month month day-of-week
      async () => {
        logger.info('Running scheduled baseline calculation job');
        try {
          await calculateBaselines();
          logger.info('Scheduled baseline calculation completed successfully');
        } catch (error) {
          logger.error('Error in scheduled baseline calculation:', error);
        }
      },
      null, // onComplete function
      true, // start immediately
      'UTC' // timezone
    );
    
    // Store the job for management
    scheduledJobs['baselineCalculation'] = baselineJob;
    
    logger.info('Scheduler initialized successfully');
    logger.info('Scheduled jobs:', Object.keys(scheduledJobs).join(', '));
    
    // Log the next scheduled run times
    Object.entries(scheduledJobs).forEach(([name, job]) => {
      logger.info(`Next run for ${name}: ${job.nextDate().toLocaleString()}`);
    });
  } catch (error) {
    logger.error('Error initializing scheduler:', error);
    throw error;
  }
}

/**
 * Stop all scheduled jobs
 */
export function stopScheduler() {
  try {
    logger.info('Stopping all scheduled jobs');
    
    Object.entries(scheduledJobs).forEach(([name, job]) => {
      logger.info(`Stopping scheduled job: ${name}`);
      job.stop();
    });
    
    logger.info('All scheduled jobs stopped successfully');
  } catch (error) {
    logger.error('Error stopping scheduled jobs:', error);
  }
}