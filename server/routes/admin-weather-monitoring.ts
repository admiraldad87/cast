import { Router } from 'express';
import { getWeatherAlertJobStatus } from '../cron/weather-alert-job';
import { WeatherAlertMonitor } from '../services/weather-alert-monitor';
import { isAuthenticated, isAdmin } from '../middleware/auth';

const router = Router();

// Admin endpoint to check weather alert monitoring status
router.get('/weather-alerts/status', isAuthenticated, isAdmin, (req, res) => {
  try {
    const jobStatus = getWeatherAlertJobStatus();
    const cacheStats = WeatherAlertMonitor.getCacheStats();
    
    res.json({
      monitoring: {
        active: jobStatus.running || jobStatus.fastPolling,
        fastPolling: jobStatus.fastPolling,
        pollingInterval: jobStatus.pollingInterval,
        nextScheduledRun: jobStatus.nextRun,
        lastStatusCheck: jobStatus.lastCheck
      },
      performance: {
        cacheSize: cacheStats.cacheSize,
        totalApiCalls: cacheStats.totalApiCalls,
        rateLimitStatus: cacheStats.rateLimitStatus,
        efficiency: cacheStats.cacheSize > 0 ? 
          Math.round((cacheStats.totalApiCalls / cacheStats.cacheSize) * 100) / 100 : 0
      },
      locations: cacheStats.entries,
      summary: {
        alertsFound: cacheStats.entries.reduce((sum, entry) => sum + entry.alertCount, 0),
        urgentAlerts: cacheStats.entries.filter(entry => entry.isUrgent).length,
        recentUpdates: cacheStats.entries.filter(entry => 
          Date.now() - new Date(entry.lastUpdated).getTime() < 60000
        ).length
      }
    });
  } catch (error) {
    console.error('Error getting weather alert status:', error);
    res.status(500).json({ error: 'Failed to get weather alert status' });
  }
});

// Manual trigger for weather alert check (admin testing)
router.post('/weather-alerts/check', isAuthenticated, isAdmin, async (req, res) => {
  try {
    console.log('Manual weather alert check triggered by admin');
    await WeatherAlertMonitor.checkWeatherAlertsForAllUsers();
    
    const cacheStats = WeatherAlertMonitor.getCacheStats();
    res.json({
      success: true,
      message: 'Weather alert check completed',
      results: {
        locationsChecked: cacheStats.cacheSize,
        alertsFound: cacheStats.entries.reduce((sum, entry) => sum + entry.alertCount, 0),
        apiCallsThisMinute: cacheStats.rateLimitStatus.callsThisMinute
      }
    });
  } catch (error) {
    console.error('Error in manual weather alert check:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to perform weather alert check' 
    });
  }
});

// Clear cache endpoint (admin maintenance)
router.delete('/weather-alerts/cache', isAuthenticated, isAdmin, (req, res) => {
  try {
    WeatherAlertMonitor.clearCache();
    res.json({
      success: true,
      message: 'Weather alert cache cleared'
    });
  } catch (error) {
    console.error('Error clearing weather alert cache:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to clear cache' 
    });
  }
});

export default router;