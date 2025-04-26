import express from 'express';
import { db } from '@db';
import { counties } from '@db/schema';
import { eq, desc, asc } from 'drizzle-orm';
import { logger } from '../utils/logger';

const router = express.Router();

// Get all counties 
router.get('/api/counties-all', async (req, res) => {
  try {
    // Get all counties from the database
    const allCounties = await db
      .select({
        id: counties.id,
        stateCode: counties.stateCode,
        stateName: counties.stateName,
        countyCode: counties.countyCode,
        countyName: counties.countyName
      })
      .from(counties)
      .orderBy(counties.stateName, counties.countyName);
    
    res.json(allCounties);
  } catch (error) {
    console.error('Error fetching all counties:', error);
    res.status(500).json({ error: 'Failed to fetch counties' });
  }
});

// Direct route to get counties by state - for dropdown filtering
router.get('/api/counties-by-state/:stateCode', async (req, res) => {
  try {
    const stateCode = req.params.stateCode.toUpperCase();
    logger.info(`Counties by state requested for: ${stateCode}`);
    
    // Direct database query without using cache layer
    const filteredCounties = await db
      .select({
        id: counties.id,
        stateCode: counties.stateCode,
        stateName: counties.stateName,
        countyCode: counties.countyCode,
        countyName: counties.countyName
      })
      .from(counties)
      .where(eq(counties.stateCode, stateCode))
      .orderBy(counties.countyName);
    
    logger.info(`Found ${filteredCounties.length} counties for state ${stateCode}`);
    res.json(filteredCounties);
  } catch (error) {
    console.error('Error fetching counties by state:', error);
    res.status(500).json({ error: 'Failed to fetch counties by state' });
  }
});

export default router;