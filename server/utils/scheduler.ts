/**
 * Background Job Scheduler
 * 
 * This module manages scheduled background jobs for various system tasks
 * such as calculating creek baselines.
 */

import { CronJob } from 'cron';
import { calculateBaselines } from './creek-baseline-calculator';
import { logger } from './logger';

// Store of active cron jobs
const scheduledJobs: Record<string, CronJob> = {};

/**
 * Initialize scheduler with all background jobs
 * This should be called during application startup
 */
export function initScheduler() {
  try {
    // Calculate creek baselines daily at 2:00 AM UTC
    // Cron format: seconds minutes hours dayOfMonth month dayOfWeek
    const baselineJob = new CronJob('0 0 2 * * *', async () => {
      logger.info('Running scheduled creek baseline calculations');
      try {
        await calculateBaselines();
        logger.info('Scheduled baseline calculations completed successfully');
      } catch (error) {
        logger.error('Error in scheduled baseline calculations:', error);
      }
    }, null, true);
    
    // Store the job for later reference
    scheduledJobs.baselineCalculation = baselineJob;
    
    logger.info('Scheduler initialized successfully');
    logger.info(`Scheduled jobs: ${Object.keys(scheduledJobs).join(', ')}`);
    
    // Log the next run times
    Object.entries(scheduledJobs).forEach(([name, job]) => {
      const nextRun = job.nextDate();
      // Format the date manually instead of using format() which isn't available
      const nextRunDate = new Date(nextRun);
      const formattedDate = `${nextRunDate.getMonth() + 1}/${nextRunDate.getDate()}/${nextRunDate.getFullYear()}`;
      logger.info(`Next run for ${name}: ${formattedDate}`);
    });
    
    return scheduledJobs;
  } catch (error) {
    logger.error('Error initializing scheduler:', error);
    throw error;
  }
}

/**
 * Stop all scheduled jobs
 * This should be called during application shutdown
 */
export function stopScheduler() {
  try {
    Object.entries(scheduledJobs).forEach(([name, job]) => {
      logger.info(`Stopping scheduled job: ${name}`);
      job.stop();
    });
    
    // Clear the jobs object
    Object.keys(scheduledJobs).forEach(key => {
      delete scheduledJobs[key];
    });
    
    logger.info('All scheduled jobs stopped successfully');
  } catch (error) {
    logger.error('Error stopping scheduler:', error);
    throw error;
  }
}

/**
 * Get all active jobs
 * @returns Object containing all active jobs
 */
export function getScheduledJobs() {
  return { ...scheduledJobs };
}

/**
 * Get information about the next scheduled run for each job
 * @returns Object containing next run times for each job
 */
export function getNextRunTimes() {
  const nextRuns: Record<string, string> = {};
  
  Object.entries(scheduledJobs).forEach(([name, job]) => {
    const nextRunDate = new Date(job.nextDate());
    nextRuns[name] = nextRunDate.toISOString();
  });
  
  return nextRuns;
}

/**
 * Manually trigger a specific job
 * @param jobName Name of the job to trigger
 * @returns Promise that resolves when the job completes
 */
export async function triggerJob(jobName: string) {
  const job = scheduledJobs[jobName];
  
  if (!job) {
    throw new Error(`No scheduled job found with name: ${jobName}`);
  }
  
  logger.info(`Manually triggering scheduled job: ${jobName}`);
  
  // Execute the job function
  if (jobName === 'baselineCalculation') {
    return await calculateBaselines();
  }
  
  throw new Error(`Job ${jobName} exists but has no trigger handler`);
}