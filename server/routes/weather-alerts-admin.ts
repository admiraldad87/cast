import { Router } from 'express';
import { WeatherAlertMonitor } from '../services/weather-alert-monitor';
import { getWeatherAlertJobStatus } from '../cron/weather-alert-job';
import { verifyToken } from '../jwt-auth';

const router = Router();

// Admin endpoint to manually trigger weather alert check
router.post('/check-now', verifyToken, async (req, res) => {
  try {
    // Verify admin permissions
    if (!req.user || !(req.user as any).isAdmin) {
      return res.status(403).json({ 
        error: 'Forbidden', 
        message: 'Admin access required' 
      });
    }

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
router.get('/status', verifyToken, async (req, res) => {
  try {
    // Verify admin permissions
    if (!req.user || !(req.user as any).isAdmin) {
      return res.status(403).json({ 
        error: 'Forbidden', 
        message: 'Admin access required' 
      });
    }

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