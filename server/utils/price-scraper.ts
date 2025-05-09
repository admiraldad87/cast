import axios from 'axios';
import cheerio from 'cheerio';
import { db } from '../db';
import { 
  lureSources, 
  lurePrices, 
  lurePriceHistory, 
  lureScrapingLogs, 
  lures,
  userPriceAlerts
} from '@shared/schema';
import { eq, and, lt } from 'drizzle-orm';
import { sendNotification } from './notification-service';
import type { LureSource, Lure, LurePrice } from '@shared/schema';

/**
 * Price scraper service for lures
 * - Scrapes prices from configured sources
 * - Updates current prices and price history
 * - Triggers price alerts when conditions are met
 */
export class PriceScraper {
  /**
   * Initialize a price scraping job for a specific source
   * @param sourceId - The source to scrape prices from
   */
  static async scrapeSource(sourceId: number): Promise<void> {
    // Create a log entry for this scraping job
    const [log] = await db.insert(lureScrapingLogs).values({
      sourceId,
      status: 'started',
      startTime: new Date(),
    }).returning();

    try {
      // Get the source details
      const [source] = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.id, sourceId));

      if (!source || !source.isActive) {
        throw new Error(`Source with ID ${sourceId} not found or inactive`);
      }

      // Get all active lures to check
      const activeLures = await db
        .select()
        .from(lures)
        .where(eq(lures.isActive, true));

      // Update the log with the count of lures to scrape
      await db
        .update(lureScrapingLogs)
        .set({ luresScraped: activeLures.length })
        .where(eq(lureScrapingLogs.id, log.id));

      // Track how many prices were updated
      let pricesUpdated = 0;
      const logDetails: any[] = [];

      // Process each lure
      for (const lure of activeLures) {
        try {
          const priceData = await this.fetchLurePrice(source, lure);
          
          if (priceData) {
            // Update existing price or create new price entry
            const updatedPrice = await this.updateLurePrice(lure.id, source.id, priceData);
            if (updatedPrice) {
              pricesUpdated++;
              
              // Record price history
              await this.recordPriceHistory(lure.id, source.id, priceData);
              
              // Check for price alerts
              await this.checkPriceAlerts(lure.id, updatedPrice);
              
              logDetails.push({
                lureId: lure.id,
                lureName: lure.name,
                oldPrice: updatedPrice.oldPrice,
                newPrice: updatedPrice.newPrice,
                priceChange: updatedPrice.priceChange,
                timestamp: new Date().toISOString()
              });
            }
          }
        } catch (error: any) {
          console.error(`Error scraping price for lure ${lure.id}:`, error.message);
          logDetails.push({
            lureId: lure.id,
            lureName: lure.name,
            error: error.message,
            timestamp: new Date().toISOString()
          });
        }
      }
      
      // Complete the log entry
      await db
        .update(lureScrapingLogs)
        .set({
          status: 'completed',
          endTime: new Date(),
          pricesUpdated,
          logDetails
        })
        .where(eq(lureScrapingLogs.id, log.id));
        
      // Update the source's last scraped time
      await db
        .update(lureSources)
        .set({ lastScrapedAt: new Date() })
        .where(eq(lureSources.id, sourceId));

    } catch (error: any) {
      // Log the error and update the scraping log
      console.error(`Error scraping source ${sourceId}:`, error.message);
      await db
        .update(lureScrapingLogs)
        .set({
          status: 'failed',
          endTime: new Date(),
          errorMessage: error.message,
        })
        .where(eq(lureScrapingLogs.id, log.id));
    }
  }

  /**
   * Check which sources need to be scraped based on their schedule
   * and initiate scraping for them
   */
  static async scheduleScraping(): Promise<void> {
    try {
      // Get sources that are due for scraping
      // (last scrape was more than scrapingFrequencyHours ago or never scraped)
      const now = new Date();
      const sources = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.isActive, true));

      for (const source of sources) {
        // Check if we need to scrape this source
        const lastScrapedAt = source.lastScrapedAt;
        const frequencyHours = source.scrapingFrequencyHours || 12;
        
        if (!lastScrapedAt || 
            (now.getTime() - lastScrapedAt.getTime() > frequencyHours * 60 * 60 * 1000)) {
          console.log(`Scheduling scraping for source ${source.id} (${source.name})`);
          // Initiate scraping for this source
          this.scrapeSource(source.id).catch(err => {
            console.error(`Failed to initiate scraping for source ${source.id}:`, err);
          });
        }
      }
    } catch (error) {
      console.error('Error scheduling scraping:', error);
    }
  }

  /**
   * Fetch the current price of a lure from a specific source
   * @param source - The source to fetch from
   * @param lure - The lure to check price for
   * @returns Price data object
   */
  private static async fetchLurePrice(
    source: LureSource, 
    lure: Lure
  ): Promise<{ price: number; url: string; inStock: boolean } | null> {
    // Check if we have an API-based source
    if (source.apiEndpoint && source.apiKey) {
      return this.fetchFromApi(source, lure);
    }
    
    // Default to web scraping
    return this.scrapeFromWeb(source, lure);
  }

  /**
   * Fetch price data from a source API
   */
  private static async fetchFromApi(
    source: LureSource, 
    lure: Lure
  ): Promise<{ price: number; url: string; inStock: boolean } | null> {
    try {
      if (!source.apiEndpoint) return null;

      const headers: any = {};
      if (source.apiKey) {
        headers['Authorization'] = `Bearer ${source.apiKey}`;
      }

      // Prepare the API URL - replace placeholders with actual values
      let apiUrl = source.apiEndpoint
        .replace('{name}', encodeURIComponent(lure.name))
        .replace('{brand}', encodeURIComponent(lure.manufacturer || ''))
        .replace('{category}', encodeURIComponent(lure.categoryId?.toString() || ''));

      const response = await axios.get(apiUrl, { headers });
      
      // Use the parse instructions if available, otherwise try to use a default format
      const parseInstructions = source.parseInstructions as any;
      
      if (parseInstructions) {
        // Extract data according to the parse instructions
        const price = this.extractValueWithPath(response.data, parseInstructions.pricePath);
        const url = this.extractValueWithPath(response.data, parseInstructions.urlPath);
        const inStock = parseInstructions.inStockPath ? 
          this.extractValueWithPath(response.data, parseInstructions.inStockPath) : true;
        
        if (price && url) {
          return {
            price: Number(price),
            url: url.toString(),
            inStock: Boolean(inStock)
          };
        }
      } else if (response.data && typeof response.data === 'object') {
        // Try to extract data using common property names
        const price = response.data.price || response.data.currentPrice;
        const url = response.data.url || response.data.productUrl;
        const inStock = response.data.inStock !== undefined ? response.data.inStock : true;
        
        if (price && url) {
          return {
            price: Number(price),
            url: url.toString(),
            inStock: Boolean(inStock)
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error(`Error fetching from API for ${lure.name} from ${source.name}:`, error);
      return null;
    }
  }

  /**
   * Extract a value from an object using a path notation (e.g., "data.products[0].price")
   */
  private static extractValueWithPath(obj: any, path: string): any {
    const parts = path.split('.');
    let current = obj;

    for (const part of parts) {
      // Handle array access (e.g., "products[0]")
      const arrayMatch = part.match(/^([^\[]+)\[(\d+)\]$/);
      
      if (arrayMatch) {
        const [_, property, index] = arrayMatch;
        if (!current[property] || !current[property][parseInt(index)]) {
          return undefined;
        }
        current = current[property][parseInt(index)];
      } else if (current[part] !== undefined) {
        current = current[part];
      } else {
        return undefined;
      }
    }

    return current;
  }

  /**
   * Scrape price data from a website
   */
  private static async scrapeFromWeb(
    source: LureSource, 
    lure: Lure
  ): Promise<{ price: number; url: string; inStock: boolean } | null> {
    try {
      // Prepare search URL
      let searchUrl = `${source.url}/search?q=${encodeURIComponent(lure.name)}`;
      if (source.affiliateCode) {
        searchUrl += `&${source.affiliateCode}`;
      }

      // Fetch the search results page
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml',
          'Accept-Language': 'en-US,en;q=0.9',
        }
      });

      const $ = cheerio.load(response.data);
      
      // Use custom parse instructions if available
      const parseInstructions = source.parseInstructions as any;
      
      if (parseInstructions) {
        // Extract data according to the selectors in parse instructions
        const priceElement = $(parseInstructions.priceSelector).first();
        const urlElement = $(parseInstructions.urlSelector).first();
        const inStockElement = parseInstructions.inStockSelector ? 
          $(parseInstructions.inStockSelector).first() : null;
        
        if (priceElement.length && urlElement.length) {
          // Extract price (remove currency symbols and commas)
          const priceText = priceElement.text().trim();
          const price = this.extractPriceFromText(priceText);
          
          // Extract URL (may be relative or absolute)
          let url = urlElement.attr('href') || '';
          if (url.startsWith('/')) {
            // Convert relative URL to absolute
            url = new URL(url, source.url).href;
          }
          
          // Check if in stock
          let inStock = true;
          if (inStockElement && inStockElement.length) {
            const stockText = inStockElement.text().trim().toLowerCase();
            inStock = !stockText.includes('out of stock') && 
                     !stockText.includes('unavailable') && 
                     !stockText.includes('sold out');
          }
          
          return { price, url, inStock };
        }
      } else {
        // Use common patterns to find product info
        // Find the first result that seems to match our lure
        const productElements = $('div.product, div.item, div.product-item, div.search-result');
        
        for (let i = 0; i < productElements.length; i++) {
          const element = productElements.eq(i);
          const titleElement = element.find('h2, h3, .title, .product-title').first();
          const title = titleElement.text().trim();
          
          // Check if this product title matches our lure name
          if (title.toLowerCase().includes(lure.name.toLowerCase())) {
            // Find price
            const priceElement = element.find('.price, .product-price, .amount').first();
            if (priceElement.length) {
              const priceText = priceElement.text().trim();
              const price = this.extractPriceFromText(priceText);
              
              // Find URL
              const linkElement = element.find('a').first();
              let url = linkElement.attr('href') || '';
              if (url.startsWith('/')) {
                url = new URL(url, source.url).href;
              }
              
              // Check if in stock
              const stockElement = element.find('.stock, .availability, .inventory').first();
              let inStock = true;
              if (stockElement.length) {
                const stockText = stockElement.text().trim().toLowerCase();
                inStock = !stockText.includes('out of stock') && 
                         !stockText.includes('unavailable') && 
                         !stockText.includes('sold out');
              }
              
              return { price, url, inStock };
            }
          }
        }
      }
      
      return null;
    } catch (error) {
      console.error(`Error scraping web for ${lure.name} from ${source.name}:`, error);
      return null;
    }
  }

  /**
   * Extract a numerical price from a text string
   * (removes currency symbols, commas, etc.)
   */
  private static extractPriceFromText(priceText: string): number {
    // Remove currency symbols, commas, and other non-numeric characters
    // Keep decimal point
    const numericString = priceText.replace(/[^0-9.]/g, '');
    return parseFloat(numericString);
  }

  /**
   * Update the current price for a lure from a specific source
   * @returns Object with old and new price if updated, or null if no update needed
   */
  private static async updateLurePrice(
    lureId: number, 
    sourceId: number, 
    priceData: { price: number; url: string; inStock: boolean }
  ): Promise<{ oldPrice: number | null; newPrice: number; priceChange: number } | null> {
    try {
      // Check if we already have a price for this lure/source combination
      const existingPrices = await db
        .select()
        .from(lurePrices)
        .where(and(
          eq(lurePrices.lureId, lureId),
          eq(lurePrices.sourceId, sourceId)
        ));
      
      const now = new Date();
      
      if (existingPrices.length > 0) {
        const existingPrice = existingPrices[0];
        const oldPrice = Number(existingPrice.price);
        const newPrice = priceData.price;
        
        // Only update if price has changed
        if (oldPrice !== newPrice || existingPrice.inStock !== priceData.inStock || existingPrice.url !== priceData.url) {
          // Calculate if this is the lowest price ever
          const lowestPriceEver = newPrice < oldPrice && (!existingPrice.lowestPriceEver || existingPrice.lowestPriceEver === false);
          
          // Update existing price
          await db
            .update(lurePrices)
            .set({
              price: newPrice,
              inStock: priceData.inStock,
              url: priceData.url,
              lastCheckedAt: now,
              lowestPriceEver,
              updatedAt: now
            })
            .where(eq(lurePrices.id, existingPrice.id));
          
          return {
            oldPrice,
            newPrice,
            priceChange: newPrice - oldPrice
          };
        }
        
        // Just update the lastCheckedAt timestamp
        await db
          .update(lurePrices)
          .set({ lastCheckedAt: now })
          .where(eq(lurePrices.id, existingPrice.id));
        
        return null; // No price change
      } else {
        // Create new price entry
        await db
          .insert(lurePrices)
          .values({
            lureId,
            sourceId,
            price: priceData.price,
            url: priceData.url,
            inStock: priceData.inStock,
            lastCheckedAt: now,
            lowestPriceEver: true, // First price is always the lowest
            createdAt: now,
            updatedAt: now
          });
        
        return {
          oldPrice: null,
          newPrice: priceData.price,
          priceChange: 0
        };
      }
    } catch (error) {
      console.error(`Error updating price for lure ${lureId} from source ${sourceId}:`, error);
      throw error;
    }
  }

  /**
   * Record price history entry
   */
  private static async recordPriceHistory(
    lureId: number, 
    sourceId: number, 
    priceData: { price: number; inStock: boolean }
  ): Promise<void> {
    try {
      await db
        .insert(lurePriceHistory)
        .values({
          lureId,
          sourceId,
          price: priceData.price,
          inStock: priceData.inStock,
          recordedAt: new Date()
        });
    } catch (error) {
      console.error(`Error recording price history for lure ${lureId} from source ${sourceId}:`, error);
    }
  }

  /**
   * Check for price alerts that should be triggered
   */
  private static async checkPriceAlerts(lureId: number, priceUpdate: { newPrice: number }): Promise<void> {
    try {
      // Get alerts for this lure where target price is now met
      const alerts = await db
        .select()
        .from(userPriceAlerts)
        .where(
          and(
            eq(userPriceAlerts.lureId, lureId),
            eq(userPriceAlerts.isActive, true),
            lt(userPriceAlerts.targetPrice, priceUpdate.newPrice)
          )
        );
      
      // Get lure details for notification message
      const [lureDetails] = await db
        .select()
        .from(lures)
        .where(eq(lures.id, lureId));
      
      if (!lureDetails) return;
      
      // Process each alert
      for (const alert of alerts) {
        try {
          // Get best price across all sources
          const bestPrices = await db
            .select()
            .from(lurePrices)
            .where(
              and(
                eq(lurePrices.lureId, lureId),
                eq(lurePrices.inStock, true)
              )
            )
            .orderBy(lurePrices.price);
          
          // If no in-stock prices, skip
          if (bestPrices.length === 0) continue;
          
          const bestPrice = bestPrices[0];
          
          // Check if this alert should be triggered for this specific source
          if (!alert.anySource && alert.specificSourceId !== bestPrice.sourceId) {
            continue;
          }
          
          // Prepare notification message
          const message = `Price Alert: ${lureDetails.name} is now available for $${bestPrice.price} (below your target of $${alert.targetPrice})`;
          
          // Send notification through selected channels
          if (alert.emailAlert) {
            await sendNotification({
              userId: alert.userId,
              type: 'price_alert',
              message,
              subject: 'Price Alert: Target Price Reached',
              channel: 'email',
              data: {
                lureId: lureId,
                lureName: lureDetails.name,
                price: bestPrice.price,
                targetPrice: alert.targetPrice,
                url: bestPrice.url
              }
            });
          }
          
          if (alert.smsAlert) {
            await sendNotification({
              userId: alert.userId,
              type: 'price_alert',
              message: `${message}. Check it out at ${bestPrice.url}`,
              channel: 'sms',
              data: {
                lureId: lureId,
                lureName: lureDetails.name,
                price: bestPrice.price,
                targetPrice: alert.targetPrice,
                url: bestPrice.url
              }
            });
          }
          
          if (alert.pushAlert) {
            await sendNotification({
              userId: alert.userId,
              type: 'price_alert',
              message,
              channel: 'push',
              data: {
                lureId: lureId,
                lureName: lureDetails.name,
                price: bestPrice.price,
                targetPrice: alert.targetPrice,
                url: bestPrice.url
              }
            });
          }
          
          // Update the alert's lastTriggeredAt timestamp
          await db
            .update(userPriceAlerts)
            .set({ lastTriggeredAt: new Date() })
            .where(eq(userPriceAlerts.id, alert.id));
        } catch (alertError) {
          console.error(`Error processing alert ${alert.id}:`, alertError);
        }
      }
    } catch (error) {
      console.error(`Error checking price alerts for lure ${lureId}:`, error);
    }
  }
}