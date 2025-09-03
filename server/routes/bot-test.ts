import { Router } from 'express';

const router = Router();

/**
 * Test endpoint for bot detection and ChatGPT integration
 * Returns information about the request and bot detection results
 */
router.get('/api/bot-test', (req, res) => {
  const userAgent = req.get('User-Agent') || '';
  const botInfo = (req as any).botInfo || {};
  
  res.json({
    message: 'Bot detection test endpoint',
    userAgent: userAgent.substring(0, 200), // Truncate for safety
    botInfo,
    timestamp: new Date().toISOString(),
    ip: req.ip,
    rateLimitHeaders: {
      'X-RateLimit-Limit': res.get('X-RateLimit-Limit'),
      'X-RateLimit-Remaining': res.get('X-RateLimit-Remaining'),
      'X-RateLimit-Reset': res.get('X-RateLimit-Reset')
    }
  });
});

/**
 * Public content endpoint that ChatGPT can access
 * Returns basic site information and recent casts
 */
router.get('/api/public-info', async (req, res) => {
  try {
    res.json({
      siteName: 'OurCasts',
      description: 'The premier fishing platform connecting anglers worldwide',
      features: [
        'Trip tracking and documentation',
        'Real-time creek monitoring', 
        'Fishing community and social features',
        'Lure price tracking and alerts',
        'Weather alerts and conditions'
      ],
      publicEndpoints: [
        '/api/casts - View fishing casts and experiences',
        '/api/creeks/popular - Popular fishing locations',
        '/api/stats/overview - Platform statistics',
        '/api/bot-test - Bot detection test'
      ],
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch public information' });
  }
});

export default router;