import { Router } from 'express';
import { z } from 'zod';
import { priceMonitoringScheduler } from '../cron/price-monitoring';
import { priceScraper } from '../services/price-scraper';
import { db } from '../db';
import { lurePriceAlerts, lurePriceHistory } from '../../shared/lure-schema';
import { eq, desc, and } from 'drizzle-orm';

const router = Router();

// Get price monitoring status
router.get('/status', async (req, res) => {
  try {
    const status = priceMonitoringScheduler.getStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Failed to get price monitoring status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get price monitoring status'
    });
  }
});

// Manual price update trigger (admin only)
router.post('/update', async (req, res) => {
  try {
    const { lureId } = req.body;
    
    console.log('🔧 Manual price update triggered', lureId ? `for lure ${lureId}` : 'for all lures');
    
    // Run the price update
    await priceMonitoringScheduler.runManualPriceUpdate(lureId ? parseInt(lureId) : undefined);
    
    res.json({
      success: true,
      message: lureId 
        ? `Price update completed for lure ${lureId}` 
        : 'Price update completed for all lures'
    });
  } catch (error) {
    console.error('Manual price update failed:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update prices'
    });
  }
});

// Get price history for a lure
router.get('/history/:lureId', async (req, res) => {
  try {
    const lureId = parseInt(req.params.lureId);
    
    const priceHistory = await db.select({
      id: lurePriceHistory.id,
      price: lurePriceHistory.price,
      currency: lurePriceHistory.currency,
      priceChange: lurePriceHistory.priceChange,
      percentageChange: lurePriceHistory.percentageChange,
      isInStock: lurePriceHistory.isInStock,
      recordedAt: lurePriceHistory.recordedAt,
      sourceId: lurePriceHistory.sourceId
    })
    .from(lurePriceHistory)
    .where(eq(lurePriceHistory.lureId, lureId))
    .orderBy(desc(lurePriceHistory.recordedAt))
    .limit(100); // Last 100 price changes
    
    res.json({
      success: true,
      data: priceHistory
    });
  } catch (error) {
    console.error('Failed to get price history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get price history'
    });
  }
});

// Create price alert
const createPriceAlertSchema = z.object({
  lureId: z.number(),
  targetPrice: z.string(),
  alertType: z.enum(['price_drop', 'back_in_stock', 'any_change']).default('price_drop')
});

router.post('/alerts', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    const validatedData = createPriceAlertSchema.parse(req.body);
    
    // Check if user already has an alert for this lure
    const existingAlert = await db.select()
      .from(lurePriceAlerts)
      .where(
        and(
          eq(lurePriceAlerts.userId, req.user.id),
          eq(lurePriceAlerts.lureId, validatedData.lureId),
          eq(lurePriceAlerts.isActive, true)
        )
      )
      .limit(1);

    if (existingAlert.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'You already have an active alert for this lure'
      });
    }

    // Create new alert
    const [newAlert] = await db.insert(lurePriceAlerts).values({
      userId: req.user.id,
      lureId: validatedData.lureId,
      targetPrice: validatedData.targetPrice,
      alertType: validatedData.alertType,
      isActive: true,
      notificationSent: false
    }).returning();

    res.json({
      success: true,
      data: newAlert,
      message: 'Price alert created successfully'
    });
  } catch (error) {
    console.error('Failed to create price alert:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create price alert'
    });
  }
});

// Get user's price alerts
router.get('/alerts', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    const alerts = await db.query.lurePriceAlerts.findMany({
      where: (alerts, { eq }) => eq(alerts.userId, req.user!.id),
      with: {
        lure: {
          columns: {
            id: true,
            name: true,
            brand: true
          }
        }
      },
      orderBy: (alerts, { desc }) => [desc(alerts.createdAt)]
    });

    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    console.error('Failed to get price alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get price alerts'
    });
  }
});

// Delete price alert
router.delete('/alerts/:alertId', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    const alertId = parseInt(req.params.alertId);
    
    // Delete the alert (only if it belongs to the user)
    const result = await db.delete(lurePriceAlerts)
      .where(
        and(
          eq(lurePriceAlerts.id, alertId),
          eq(lurePriceAlerts.userId, req.user.id)
        )
      )
      .returning();

    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Price alert not found'
      });
    }

    res.json({
      success: true,
      message: 'Price alert deleted successfully'
    });
  } catch (error) {
    console.error('Failed to delete price alert:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete price alert'
    });
  }
});

export default router;