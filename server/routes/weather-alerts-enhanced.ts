import { Router } from 'express';
import { weatherAlertMonitor } from '../services/weather-alert-enhanced';

const router = Router();

// Get all active alerts for weather page (all 5 states)
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await weatherAlertMonitor.getAllActiveAlerts();
    res.json({ alerts });
  } catch (error) {
    console.error('Error fetching weather alerts:', error);
    res.status(500).json({ error: 'Failed to fetch weather alerts' });
  }
});

// Get alerts for specific state
router.get('/alerts/state/:state', async (req, res) => {
  try {
    const { state } = req.params;
    const alerts = await weatherAlertMonitor.getAllActiveAlerts();
    
    // Filter by state code
    const stateAlerts = alerts.filter(alert => 
      alert.stateCode?.toUpperCase() === state.toUpperCase()
    );
    
    res.json({ alerts: stateAlerts });
  } catch (error) {
    console.error('Error fetching state alerts:', error);
    res.status(500).json({ error: 'Failed to fetch state alerts' });
  }
});

// Get alerts for specific creek location (with coordinates)
router.get('/alerts/creek', async (req, res) => {
  try {
    const { lat, lon, radius = 30 } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }
    
    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const radiusMiles = parseFloat(radius as string);
    
    if (isNaN(latitude) || isNaN(longitude) || isNaN(radiusMiles)) {
      return res.status(400).json({ error: 'Invalid coordinates or radius' });
    }
    
    const alerts = await weatherAlertMonitor.getAlertsForCreek(latitude, longitude, radiusMiles);
    res.json({ alerts });
  } catch (error) {
    console.error('Error fetching creek alerts:', error);
    res.status(500).json({ error: 'Failed to fetch creek alerts' });
  }
});

// Admin endpoint to get monitoring status
router.get('/admin/status', async (req, res) => {
  try {
    const status = weatherAlertMonitor.getMonitoringStatus();
    res.json(status);
  } catch (error) {
    console.error('Error fetching monitoring status:', error);
    res.status(500).json({ error: 'Failed to fetch monitoring status' });
  }
});

// Admin endpoint to manually trigger weather check
router.post('/admin/check', async (req, res) => {
  try {
    // Trigger a manual check
    weatherAlertMonitor.startMonitoring();
    res.json({ message: 'Weather alert check triggered' });
  } catch (error) {
    console.error('Error triggering weather check:', error);
    res.status(500).json({ error: 'Failed to trigger weather check' });
  }
});

// Admin endpoint to manually trigger alert cleanup
router.post('/admin/cleanup', async (req, res) => {
  try {
    await weatherAlertMonitor.manualCleanup();
    res.json({ message: 'Weather alert cleanup completed' });
  } catch (error) {
    console.error('Error triggering alert cleanup:', error);
    res.status(500).json({ error: 'Failed to trigger alert cleanup' });
  }
});

// Admin endpoint to get cleanup statistics
router.get('/admin/cleanup-stats', async (req, res) => {
  try {
    const stats = await weatherAlertMonitor.getCleanupStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching cleanup stats:', error);
    res.status(500).json({ error: 'Failed to fetch cleanup stats' });
  }
});

export default router;