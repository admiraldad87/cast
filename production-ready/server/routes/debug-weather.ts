import { Router } from 'express';

const router = Router();

// Debug endpoint to test weather alerts directly
router.get('/test-pa-alerts', async (req, res) => {
  try {
    console.log('🧪 Testing PA weather alerts directly...');
    
    const response = await fetch(
      'https://api.weather.gov/alerts/active?area=PA',
      {
        headers: {
          'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
          'Accept': 'application/json'
        }
      }
    );
    
    const debugInfo = {
      timestamp: new Date().toISOString(),
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      ok: response.ok
    };
    
    if (response.ok) {
      const data = await response.json();
      const alerts = data.features || [];
      
      res.json({
        success: true,
        debug: debugInfo,
        alertCount: alerts.length,
        alerts: alerts.map((alert: any) => ({
          id: alert.properties?.id,
          event: alert.properties?.event,
          severity: alert.properties?.severity,
          headline: alert.properties?.headline,
          areaDesc: alert.properties?.areaDesc
        })),
        environment: process.env.NODE_ENV || 'development',
        userAgent: req.headers['user-agent']
      });
    } else {
      const errorText = await response.text();
      res.json({
        success: false,
        debug: debugInfo,
        error: errorText,
        environment: process.env.NODE_ENV || 'development'
      });
    }
  } catch (error) {
    console.error('❌ PA weather test failed:', error);
    res.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    });
  }
});

export default router;