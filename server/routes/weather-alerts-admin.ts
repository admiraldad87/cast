import { Router } from 'express';
import { WeatherAlertMonitor } from '../services/weather-alert-monitor';
import { getWeatherAlertJobStatus } from '../cron/weather-alert-job';
import { requireAdmin } from '../middleware/session-auth';

const router = Router();

// Admin endpoint to manually trigger weather alert check
router.post('/check-now', requireAdmin, async (req, res) => {
  try {

    console.log('Manual weather alert check triggered by admin');
    await WeatherAlertMonitor.checkWeatherAlertsForAllUsers();
    
    res.json({ 
      success: true, 
      message: 'Weather alert check completed manually' 
    });
  } catch (error) {
    console.error('Error in manual weather alert check:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Admin endpoint to get weather alert job status
router.get('/status', requireAdmin, async (req, res) => {
  try {

    const status = getWeatherAlertJobStatus();
    
    res.json({
      success: true,
      data: {
        jobRunning: status.running,
        nextRun: status.nextRun,
        checkInterval: '15 minutes',
        description: 'Monitors creek favorites for new weather alerts and sends notifications'
      }
    });
  } catch (error) {
    console.error('Error getting weather alert job status:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;