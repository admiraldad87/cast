import cron from 'node-cron';
import { priceScraper } from '../services/price-scraper';
import { db } from '../db';
import { lurePriceAlerts, users } from '../../shared/lure-schema';
import { eq, and, lte } from 'drizzle-orm';

export class PriceMonitoringScheduler {
  private isRunning = false;

  constructor() {
    this.initializeScheduledJobs();
  }

  private initializeScheduledJobs(): void {
    // Run price updates every 6 hours (at 00:00, 06:00, 12:00, 18:00)
    cron.schedule('0 0,6,12,18 * * *', async () => {
      console.log('🎣 Starting scheduled price monitoring job...');
      await this.runPriceMonitoring();
    }, {
      timezone: 'America/New_York'
    });

    // Run price alert checks every hour
    cron.schedule('0 * * * *', async () => {
      console.log('🔔 Checking price alerts...');
      await this.checkPriceAlerts();
    });

    console.log('✅ Price monitoring scheduler initialized');
    console.log('📅 Price updates will run every 6 hours: 00:00, 06:00, 12:00, 18:00 EST');
    console.log('🔔 Price alerts will be checked every hour');
  }

  async runPriceMonitoring(): Promise<void> {
    if (this.isRunning) {
      console.log('⏳ Price monitoring already running, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      console.log('🚀 Starting comprehensive price monitoring...');
      
      // Update all lure prices
      await priceScraper.updateLurePrices();
      
      const duration = Date.now() - startTime;
      console.log(`✅ Price monitoring completed successfully in ${Math.round(duration / 1000)}s`);
      
    } catch (error) {
      console.error('❌ Price monitoring failed:', error);
    } finally {
      this.isRunning = false;
    }
  }

  async checkPriceAlerts(): Promise<void> {
    try {
      console.log('🔍 Checking active price alerts...');

      // Get all active price alerts with current prices
      const alerts = await db.select({
        alertId: lurePriceAlerts.id,
        userId: lurePriceAlerts.userId,
        lureId: lurePriceAlerts.lureId,
        targetPrice: lurePriceAlerts.targetPrice,
        notificationSent: lurePriceAlerts.notificationSent
      })
      .from(lurePriceAlerts)
      .where(
        and(
          eq(lurePriceAlerts.isActive, true),
          eq(lurePriceAlerts.notificationSent, false)
        )
      );

      console.log(`📊 Found ${alerts.length} active price alerts to check`);

      let alertsTriggered = 0;

      for (const alert of alerts) {
        try {
          // Get current best price for this lure
          const currentPrices = await db.query.lurePrices.findMany({
            where: (prices, { eq }) => eq(prices.lureId, alert.lureId),
            with: {
              source: true
            }
          });

          if (currentPrices.length === 0) continue;

          // Find the lowest current price
          const lowestPrice = Math.min(...currentPrices.map(p => parseFloat(p.price)));
          const targetPrice = parseFloat(alert.targetPrice);

          if (lowestPrice <= targetPrice) {
            // Price target met! Trigger alert
            await this.triggerPriceAlert(alert.alertId, alert.userId, alert.lureId, lowestPrice, targetPrice);
            alertsTriggered++;
          }
        } catch (error) {
          console.error(`Failed to check alert ${alert.alertId}:`, error);
        }
      }

      console.log(`🎯 Triggered ${alertsTriggered} price alerts`);

    } catch (error) {
      console.error('❌ Failed to check price alerts:', error);
    }
  }

  private async triggerPriceAlert(alertId: number, userId: number, lureId: number, currentPrice: number, targetPrice: number): Promise<void> {
    try {
      // Get lure details
      const lure = await db.query.lures.findFirst({
        where: (lures, { eq }) => eq(lures.id, lureId)
      });

      if (!lure) return;

      console.log(`🎯 Price alert triggered for user ${userId}: "${lure.name}" is now $${currentPrice} (target: $${targetPrice})`);

      // Mark alert as triggered
      await db.update(lurePriceAlerts)
        .set({
          notificationSent: true,
          triggeredAt: new Date()
        })
        .where(eq(lurePriceAlerts.id, alertId));

      // Here you would typically send a notification (email, push, etc.)
      // For now, we'll log it
      console.log(`📧 Would send price alert notification to user ${userId} for lure "${lure.name}"`);

    } catch (error) {
      console.error(`Failed to trigger price alert ${alertId}:`, error);
    }
  }

  // Manual trigger for testing
  async runManualPriceUpdate(lureId?: number): Promise<void> {
    try {
      console.log('🔧 Running manual price update...');
      await priceScraper.updateLurePrices(lureId);
      console.log('✅ Manual price update completed');
    } catch (error) {
      console.error('❌ Manual price update failed:', error);
      throw error;
    }
  }

  // Get monitoring status
  getStatus(): { isRunning: boolean; nextRun: string } {
    return {
      isRunning: this.isRunning,
      nextRun: 'Every 6 hours (00:00, 06:00, 12:00, 18:00 EST)'
    };
  }
}

// Export singleton instance
export const priceMonitoringScheduler = new PriceMonitoringScheduler();