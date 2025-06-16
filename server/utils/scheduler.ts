/**
 * Background Job Scheduler
 * 
 * This module manages scheduled background jobs for various system tasks
 * such as calculating creek baselines.
 */

import { CronJob } from 'cron';
import { calculateBaselines } from './creek-baseline-calculator';
import { logger } from './logger';
import fetch from 'node-fetch';

// Store of active cron jobs
const scheduledJobs: Record<string, CronJob> = {};

// Test rotation state
let currentTestIndex = 0;
const testTypes = [
  'cast_creation',
  'user_authentication', 
  'tournament_management',
  'lure_tracking',
  'creek_reports',
  'payment_processing',
  'admin_dashboard',
  'mobile_responsiveness'
];

// Function to execute automatic testing
export async function executeAutomaticTest() {
  try {
    const testType = testTypes[currentTestIndex];
    currentTestIndex = (currentTestIndex + 1) % testTypes.length;
    
    logger.info(`Running automatic test: ${testType} (${currentTestIndex}/${testTypes.length})`);
    
    // Make request to testing system
    const response = await fetch('http://localhost:5000/admin/api/test/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        testType,
        instructions: `Automated ${testType.replace('_', ' ')} test - rotating every 30 minutes`,
        automated: true
      })
    });
    
    if (response.ok) {
      const result = await response.json();
      logger.info(`Automatic test ${testType} completed successfully`, { 
        testId: result.testId,
        bugsFound: result.result?.bugs?.length || 0
      });
    } else {
      logger.error(`Automatic test ${testType} failed with status: ${response.status}`);
    }
    
  } catch (error) {
    logger.error('Error executing automatic test:', error);
  }
}

/**
 * Initialize scheduler with all background jobs
 * This should be called during application startup
 */
export function initScheduler() {
  try {
    // Calculate creek baselines every 60 days at 2:00 AM UTC
    // Cron format: seconds minutes hours dayOfMonth month dayOfWeek
    // To schedule every 60 days, we use the day-of-month field with a step value of 60
    // starting from day 1 of each month
    const baselineJob = new CronJob('0 0 2 1/60 * *', async () => {
      logger.info('Running scheduled creek baseline calculations (60-day interval)');
      try {
        await calculateBaselines();
        logger.info('Scheduled long-term baseline calculations completed successfully');
      } catch (error) {
        logger.error('Error in scheduled long-term baseline calculations:', error);
      }
    }, null, true);
    
    // Store the job for later reference
    scheduledJobs.baselineCalculation = baselineJob;
    
    // Automatic testing every 30 minutes
    const testingJob = new CronJob('0 */30 * * * *', async () => {
      logger.info('Running scheduled automatic testing');
      try {
        await executeAutomaticTest();
      } catch (error) {
        logger.error('Error in scheduled automatic testing:', error);
      }
    }, null, true);
    
    // Store the testing job
    scheduledJobs.automaticTesting = testingJob;
    
    logger.info('Scheduler initialized successfully');
    logger.info(`Scheduled jobs: ${Object.keys(scheduledJobs).join(', ')}`);
    
    // Log the next run times
    Object.entries(scheduledJobs).forEach(([name, job]) => {
      const nextRun = job.nextDate();
      // Convert cron's DateTime object to standard Date
      const nextRunMs = nextRun.valueOf(); // get milliseconds timestamp
      const nextRunDate = new Date(nextRunMs);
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
    const nextRun = job.nextDate();
    const nextRunMs = nextRun.valueOf(); // get milliseconds timestamp
    const nextRunDate = new Date(nextRunMs);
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