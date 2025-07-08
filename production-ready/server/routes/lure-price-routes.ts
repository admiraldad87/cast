
import { Router } from 'express';
import { db } from '../db';
import { lures, lureSources, lurePrices } from '../../shared/schema';
import { lurePriceHistory } from '../../shared/lure-schema';
import { eq, desc, and } from 'drizzle-orm';

const router = Router();

// Get all prices for a specific lure
router.get('/lures/:id/prices', async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    
    // Get current prices
    const prices = await db
      .select({
        id: lurePrices.id,
        price: lurePrices.price,
        currency: lurePrices.currency,
        isInStock: lurePrices.isInStock,
        productUrl: lurePrices.productUrl,
        sourceName: lureSources.name,
        sourceLogo: lureSources.logo,
        lastChecked: lurePrices.lastChecked
      })
      .from(lurePrices)
      .leftJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
      .where(eq(lurePrices.lureId, lureId))
      .orderBy(lurePrices.price);
    
    // Get price history
    const priceHistory = await db
      .select({
        price: lurePriceHistory.price,
        sourceName: lureSources.name,
        recordedAt: lurePriceHistory.recordedAt
      })
      .from(lurePriceHistory)
      .leftJoin(lureSources, eq(lurePriceHistory.sourceId, lureSources.id))
      .where(eq(lurePriceHistory.lureId, lureId))
      .orderBy(desc(lurePriceHistory.recordedAt))
      .limit(100);
    
    // Group price history by source
    const historyBySource: Record<string, Array<{ date: string, price: number }>> = {};
    priceHistory.forEach(h => {
      if (!historyBySource[h.sourceName]) {
        historyBySource[h.sourceName] = [];
      }
      historyBySource[h.sourceName].push({
        date: h.recordedAt.toISOString(),
        price: parseFloat(h.price)
      });
    });
    
    // Find current lowest price
    const currentLowestPrice = prices.find(p => p.isInStock) || null;
    const lowestPriceEver = priceHistory.length > 0 
      ? Math.min(...priceHistory.map(h => parseFloat(h.price)))
      : null;
    const highestPriceEver = priceHistory.length > 0 
      ? Math.max(...priceHistory.map(h => parseFloat(h.price)))
      : null;
    
    res.json({
      prices,
      currentLowestPrice,
      lowestPriceEver,
      highestPriceEver,
      historyBySource
    });
    
  } catch (error) {
    console.error('Error fetching lure prices:', error);
    res.status(500).json({ error: 'Failed to fetch lure prices' });
  }
});

export default router;
