/**
 * Price Tracker API Routes
 * Endpoints for managing multi-retailer price tracking
 */

import { Router } from 'express';
import { db } from '../db';
import { lures, lureSources, lurePrices } from '../../shared/schema';
import { eq, desc, and } from 'drizzle-orm';
import { DicksScraper } from '../services/dicks-scraper';
import { WalmartScraper } from '../services/walmart-scraper';

const router = Router();

// Get cheapest price for a specific lure across all retailers
router.get('/lure/:lureId/best-price', async (req, res) => {
  try {
    const { lureId } = req.params;
    
    // Get all current prices for this lure
    const prices = await db.select({
      price: lurePrices.price,
      sourceName: lureSources.name,
      url: lurePrices.url,
      inStock: lurePrices.inStock,
      lastChecked: lurePrices.lastCheckedAt
    })
    .from(lurePrices)
    .innerJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
    .where(and(
      eq(lurePrices.lureId, parseInt(lureId)),
      eq(lurePrices.inStock, true)
    ))
    .orderBy(lurePrices.price);

    if (prices.length === 0) {
      return res.json({ message: 'No prices found for this lure' });
    }

    // Find the cheapest price
    const bestPrice = prices[0];
    
    res.json({
      bestPrice: {
        price: parseFloat(bestPrice.price),
        retailer: bestPrice.sourceName,
        url: bestPrice.url,
        lastChecked: bestPrice.lastChecked
      },
      allPrices: prices.map(p => ({
        price: parseFloat(p.price),
        retailer: p.sourceName,
        url: p.url,
        inStock: p.inStock,
        lastChecked: p.lastChecked
      }))
    });
    
  } catch (error) {
    console.error('Error fetching best price:', error);
    res.status(500).json({ error: 'Failed to fetch price data' });
  }
});

// Get price history for a lure
router.get('/lure/:lureId/price-history', async (req, res) => {
  try {
    const { lureId } = req.params;
    
    const priceHistory = await db.select({
      price: lurePrices.price,
      sourceName: lureSources.name,
      checkedAt: lurePrices.lastCheckedAt
    })
    .from(lurePrices)
    .innerJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
    .where(eq(lurePrices.lureId, parseInt(lureId)))
    .orderBy(desc(lurePrices.lastCheckedAt))
    .limit(50);

    res.json(priceHistory.map(h => ({
      price: parseFloat(h.price),
      retailer: h.sourceName,
      date: h.checkedAt
    })));
    
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ error: 'Failed to fetch price history' });
  }
});

// Manually trigger price update for specific lure
router.post('/lure/:lureId/update-prices', async (req, res) => {
  try {
    const { lureId } = req.params;
    
    // Get lure details
    const [lure] = await db.select()
      .from(lures)
      .where(eq(lures.id, parseInt(lureId)))
      .limit(1);

    if (!lure) {
      return res.status(404).json({ error: 'Lure not found' });
    }

    const updatedPrices = [];

    // Update from Dick's Sporting Goods
    try {
      const dicksScraper = new DicksScraper();
      const dicksProducts = await dicksScraper.searchLures(`${lure.brand} ${lure.name}`, 3);
      
      if (dicksProducts.length > 0) {
        const bestMatch = dicksProducts[0];
        updatedPrices.push({
          retailer: "Dick's Sporting Goods",
          price: bestMatch.price,
          url: bestMatch.url
        });
      }
    } catch (error) {
      console.log('Dick\'s price update failed:', error.message);
    }

    // Update from Walmart
    try {
      const walmartScraper = new WalmartScraper();
      const walmartProducts = await walmartScraper.searchLures(`${lure.brand} ${lure.name}`, 3);
      
      if (walmartProducts.length > 0) {
        const bestMatch = walmartProducts[0];
        updatedPrices.push({
          retailer: "Walmart",
          price: bestMatch.price,
          url: bestMatch.url
        });
      }
    } catch (error) {
      console.log('Walmart price update failed:', error.message);
    }

    res.json({
      message: `Updated prices for ${lure.name}`,
      updatedPrices,
      lure: {
        id: lure.id,
        name: lure.name,
        brand: lure.brand
      }
    });
    
  } catch (error) {
    console.error('Error updating lure prices:', error);
    res.status(500).json({ error: 'Failed to update prices' });
  }
});

// Get all tracked retailers and their status
router.get('/retailers', async (req, res) => {
  try {
    const retailers = await db.select({
      id: lureSources.id,
      name: lureSources.name,
      url: lureSources.url,
      isActive: lureSources.isActive,
      scrapingEnabled: lureSources.scrapingEnabled
    })
    .from(lureSources)
    .where(eq(lureSources.isActive, true));

    // Get price count for each retailer
    const retailersWithCounts = await Promise.all(
      retailers.map(async (retailer) => {
        const [count] = await db.select({
          count: lurePrices.id
        })
        .from(lurePrices)
        .where(eq(lurePrices.sourceId, retailer.id));

        return {
          ...retailer,
          priceCount: count?.count || 0
        };
      })
    );

    res.json(retailersWithCounts);
    
  } catch (error) {
    console.error('Error fetching retailers:', error);
    res.status(500).json({ error: 'Failed to fetch retailer data' });
  }
});

export default router;