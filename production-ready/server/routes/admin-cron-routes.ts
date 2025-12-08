/**
 * Admin Cron Job Management Routes
 * 
 * Provides endpoints for viewing and managing background cron jobs
 */

import { Router } from 'express';
import { requireAdmin } from '../middleware/session-auth';
import { getScheduledJobs, getNextRunTimes, triggerJob } from '../utils/scheduler.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * GET /api/admin/cron/jobs
 * Get all active cron jobs with their details
 */
router.get('/jobs', requireAdmin, async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const scheduledJobs = getScheduledJobs();
    const nextRunTimes = getNextRunTimes();
    
    const jobDetails = Object.keys(scheduledJobs).map(jobName => {
      const job = scheduledJobs[jobName];
      const nextRun = nextRunTimes[jobName];
      
      return {
        name: jobName,
        isRunning: job.running,
        cronTime: job.cronTime.source,
        nextRun: nextRun,
        lastRun: job.lastDate() ? job.lastDate().toISOString() : null,
        timezone: 'UTC'
      };
    });

    res.json({
      jobs: jobDetails,
      totalJobs: jobDetails.length,
      activeJobs: jobDetails.filter(job => job.isRunning).length
    });

  } catch (error) {
    logger.error('Error fetching cron job details:', error);
    res.status(500).json({ 
      message: 'Failed to fetch cron job details',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/admin/cron/trigger/:jobName
 * Manually trigger a specific cron job
 */
router.post('/trigger/:jobName', requireAdmin, async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { jobName } = req.params;
    
    logger.info(`Admin ${req.user.username} manually triggering job: ${jobName}`);
    
    await triggerJob(jobName);
    
    res.json({
      message: `Job "${jobName}" triggered successfully`,
      triggeredBy: req.user.username,
      triggeredAt: new Date().toISOString()
    });

  } catch (error) {
    logger.error(`Error triggering job ${req.params.jobName}:`, error);
    res.status(500).json({ 
      message: `Failed to trigger job "${req.params.jobName}"`,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/admin/cron/status
 * Get overall scheduler status
 */
router.get('/status', requireAdmin, async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const scheduledJobs = getScheduledJobs();
    const nextRunTimes = getNextRunTimes();
    
    const totalJobs = Object.keys(scheduledJobs).length;
    const activeJobs = Object.values(scheduledJobs).filter(job => job.running).length;
    
    // Get the next upcoming job
    let nextJob: string | null = null;
    let nextJobTime: Date | null = null;
    
    Object.entries(nextRunTimes).forEach(([jobName, runTime]) => {
      const runDate = new Date(runTime);
      if (!nextJobTime || runDate < nextJobTime) {
        nextJob = jobName;
        nextJobTime = runDate;
      }
    });

    res.json({
      schedulerActive: totalJobs > 0,
      totalJobs,
      activeJobs,
      inactiveJobs: totalJobs - activeJobs,
      nextJob,
      nextJobTime: nextJobTime?.toISOString(),
      systemTime: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Error fetching scheduler status:', error);
    res.status(500).json({ 
      message: 'Failed to fetch scheduler status',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;