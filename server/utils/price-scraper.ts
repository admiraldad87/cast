import { db } from "../db";
import * as cheerio from "cheerio";
import axios from "axios";
import { 
  users,
  lures, 
  lureSources, 
  lurePrices, 
  lurePriceHistory, 
  userPriceAlerts
} from "@shared/schema";
import { eq, and, lt, gte, or } from "drizzle-orm";
import { NotificationService } from "./notification-service";
import { format } from "date-fns";

/**
 * PriceScraper class handles scraping price data from various sources
 * and updating the database with the latest price information.
 */
export class PriceScraper {
  private static notificationService = new NotificationService();
  
  /**
   * Test scraping from a specific source with a search term
   * This method is used by the admin interface to test source configurations
   * @param source Source object with scraping configuration
   * @param searchTerm Term to search for on the source site
   * @returns Test results with price, URL, and stock status
   */
  public static async testScrape(
    source: typeof lureSources.$inferSelect,
    searchTerm: string
  ): Promise<{
    success: boolean;
    price: number | null;
    url: string | null;
    inStock: boolean;
    message: string;
  }> {
    try {
      console.log(`Testing scraping from ${source.name} with search term: ${searchTerm}`);
      
      // Mock lure object for testing
      const mockLure = {
        id: 0,
        name: searchTerm,
        brand: ""
      };
      
      let price: number | null = null;
      let url: string | null = null;
      let inStock: boolean = true;
      
      // Check if source uses API or web scraping
      if (source.apiEndpoint && source.apiKey) {
        // Use API to get price data
        const result = await this.scrapeViaApi(mockLure, source);
        price = result.price;
        url = result.url;
        inStock = result.inStock;
      } else {
        // Use web scraping to get price data
        const result = await this.scrapeViaWeb(mockLure, source);
        price = result.price;
        url = result.url;
        inStock = result.inStock;
      }
      
      if (!price || !url) {
        return {
          success: false,
          price: null,
          url: null,
          inStock: false,
          message: "No price or URL found for the search term"
        };
      }
      
      return {
        success: true,
        price,
        url,
        inStock,
        message: `Successfully found price information: $${price}`
      };
    } catch (error) {
      console.error(`Error testing scraping from ${source.name}:`, error);
      return {
        success: false,
        price: null,
        url: null,
        inStock: false,
        message: `Error: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Scrape all active lure sources for price data
   * This is called by the scheduled cron job
   */
  public static async scrapeAllActiveSources(): Promise<void> {
    try {
      console.log(`Starting scheduled price scraping for all active sources: ${new Date().toISOString()}`);
      
      // Get all active sources
      const activeSources = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.isActive, true));
      
      console.log(`Found ${activeSources.length} active sources to scrape`);
      
      // Scrape each source sequentially to avoid overloading
      for (const source of activeSources) {
        try {
          await PriceScraper.scrapeSource(source.id);
          // Add a small delay between sources to prevent rate limiting
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`Error scraping source ${source.id} (${source.name}):`, error);
          // Continue with next source even if one fails
        }
      }
      
      // After all sources are scraped, check for price alerts
      await PriceScraper.checkPriceAlerts();
      
      console.log(`Completed scheduled price scraping for all sources: ${new Date().toISOString()}`);
    } catch (error) {
      console.error('Error in scheduled price scraping:', error);
    }
  }

  /**
   * Scrape a specific lure source for price data
   * @param sourceId The ID of the source to scrape
   */
  public static async scrapeSource(sourceId: number): Promise<void> {
    try {
      // Get source details
      const [source] = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.id, sourceId));

      if (!source) {
        throw new Error(`Source ${sourceId} not found`);
      }

      if (!source.isActive) {
        console.log(`Source ${source.name} (ID: ${sourceId}) is inactive, skipping`);
        return;
      }

      console.log(`Starting price scraping for ${source.name} (ID: ${sourceId})`);

      // Create a scraping log entry
      const [scrapingLog] = await db.insert(lureScrapingLogs)
        .values({
          sourceId,
          startTime: new Date(),
          status: 'started',
          luresScraped: 0,
          pricesUpdated: 0
        })
        .returning();

      // Get all lures
      const luresToScrape = await db
        .select({
          id: lures.id,
          name: lures.name,
          brand: lures.brand?.name,
          manufacturer: lures.manufacturer
        })
        .from(lures)
        .limit(1000); // Limit to prevent overloading

      console.log(`Found ${luresToScrape.length} lures to scrape from ${source.name}`);

      let luresScraped = 0;
      let pricesUpdated = 0;
      let errors = [];

      // Process lures in batches to prevent overwhelming the source
      const batchSize = 10;
      for (let i = 0; i < luresToScrape.length; i += batchSize) {
        const batch = luresToScrape.slice(i, i + batchSize);
        
        // Process each lure in the batch concurrently
        const batchPromises = batch.map(lure => this.scrapeLure(lure, source));
        const batchResults = await Promise.allSettled(batchPromises);
        
        // Process results
        batchResults.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            luresScraped++;
            if (result.value) pricesUpdated++;
          } else {
            errors.push({
              lureId: batch[index].id,
              lureName: batch[index].name,
              error: result.reason?.message || 'Unknown error'
            });
          }
        });
        
        // Update scraping log periodically
        if (i % 50 === 0 && i > 0) {
          await db.update(lureScrapingLogs)
            .set({
              luresScraped,
              pricesUpdated,
              status: 'started'
            })
            .where(eq(lureScrapingLogs.id, scrapingLog.id));
        }
        
        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      // Update source last scraped time
      await db.update(lureSources)
        .set({
          lastScrapedAt: new Date(),
          updatedAt: new Date()
        })
        .where(eq(lureSources.id, sourceId));

      // Update scraping log
      await db.update(lureScrapingLogs)
        .set({
          endTime: new Date(),
          status: 'completed',
          luresScraped,
          pricesUpdated,
          errorMessage: errors.length > 0 ? JSON.stringify(errors.slice(0, 10)) : null,
          logDetails: errors.length > 0 ? errors : null
        })
        .where(eq(lureScrapingLogs.id, scrapingLog.id));

      console.log(`Completed scraping for ${source.name}: ${luresScraped} lures scraped, ${pricesUpdated} prices updated`);

      // Check for price alerts
      await this.checkPriceAlerts(sourceId);

    } catch (error) {
      console.error(`Error scraping source ${sourceId}:`, error);

      // Update scraping log with error
      await db.update(lureScrapingLogs)
        .set({
          endTime: new Date(),
          status: 'failed',
          errorMessage: error.message || 'Unknown error'
        })
        .where(eq(lureScrapingLogs.id, scrapingLog?.id));
    }
  }

  /**
   * Scrape a specific lure from a source
   * @param lure Lure object containing id, name, and brand
   * @param source Source object with scraping configuration
   * @returns true if price was updated, false otherwise
   */
  private static async scrapeLure(
    lure: { id: number; name: string; brand?: string; manufacturer?: string },
    source: typeof lureSources.$inferSelect
  ): Promise<boolean> {
    try {
      let price: number | null = null;
      let url: string | null = null;
      let inStock: boolean = true;

      // Check if source uses API or web scraping
      if (source.apiEndpoint && source.apiKey) {
        // Use API to get price data
        const result = await this.scrapeViaApi(lure, source);
        price = result.price;
        url = result.url;
        inStock = result.inStock;
      } else {
        // Use web scraping to get price data
        const result = await this.scrapeViaWeb(lure, source);
        price = result.price;
        url = result.url;
        inStock = result.inStock;
      }

      // If no price or URL found, skip
      if (!price || !url) {
        return false;
      }

      // Check if price already exists
      const [existingPrice] = await db
        .select()
        .from(lurePrices)
        .where(
          and(
            eq(lurePrices.lureId, lure.id),
            eq(lurePrices.sourceId, source.id)
          )
        );

      if (existingPrice) {
        // Check if price has changed
        const oldPrice = parseFloat(existingPrice.price.toString());
        const priceChanged = oldPrice !== price;
        const inStockChanged = existingPrice.inStock !== inStock;

        if (priceChanged || inStockChanged) {
          // Record price history
          await db.insert(lurePriceHistory)
            .values({
              lureId: lure.id,
              sourceId: source.id,
              price: price.toString(),
              recordedAt: new Date(),
              inStock
            });

          // Update existing price
          const lowestPriceEver = priceChanged && price < oldPrice ? 
            true : existingPrice.lowestPriceEver;

          await db.update(lurePrices)
            .set({
              price: price.toString(),
              url,
              inStock,
              lastCheckedAt: new Date(),
              lowestPriceEver
            })
            .where(eq(lurePrices.id, existingPrice.id));

          return true;
        }

        // Just update the lastCheckedAt time
        await db.update(lurePrices)
          .set({
            lastCheckedAt: new Date()
          })
          .where(eq(lurePrices.id, existingPrice.id));

        return false;
      } else {
        // Create new price record
        await db.insert(lurePrices)
          .values({
            lureId: lure.id,
            sourceId: source.id,
            price: price.toString(),
            url,
            inStock,
            lastCheckedAt: new Date(),
            lowestPriceEver: true // First price is always the lowest so far
          });

        // Record price history
        await db.insert(lurePriceHistory)
          .values({
            lureId: lure.id,
            sourceId: source.id,
            price: price.toString(),
            recordedAt: new Date(),
            inStock
          });

        return true;
      }
    } catch (error) {
      console.error(`Error scraping lure ${lure.id} (${lure.name}) from ${source.name}:`, error);
      throw error;
    }
  }

  /**
   * Scrape lure price data via API
   */
  private static async scrapeViaApi(
    lure: { id: number; name: string; brand?: string; manufacturer?: string },
    source: typeof lureSources.$inferSelect
  ): Promise<{ price: number | null; url: string | null; inStock: boolean }> {
    try {
      if (!source.apiEndpoint || !source.apiKey) {
        throw new Error('API endpoint or key missing');
      }

      // Replace placeholders in API endpoint
      let endpoint = source.apiEndpoint
        .replace('{name}', encodeURIComponent(lure.name))
        .replace('{brand}', encodeURIComponent(lure.brand || ''))
        .replace('{manufacturer}', encodeURIComponent(lure.manufacturer || ''));

      // Make API request
      const response = await axios.get(endpoint, {
        headers: {
          'Authorization': `Bearer ${source.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.data) {
        return { price: null, url: null, inStock: false };
      }

      // Parse response based on parseInstructions
      let price: number | null = null;
      let url: string | null = null;
      let inStock: boolean = true;

      if (source.parseInstructions) {
        // Extract data using provided paths
        const pricePath = source.parseInstructions.pricePath;
        const urlPath = source.parseInstructions.urlPath;
        const inStockPath = source.parseInstructions.inStockPath;

        if (pricePath) {
          const priceStr = this.getNestedProperty(response.data, pricePath);
          if (priceStr) {
            price = this.extractPrice(priceStr.toString());
          }
        }

        if (urlPath) {
          url = this.getNestedProperty(response.data, urlPath);
          
          // Add affiliate code if available
          if (url && source.affiliation && source.affiliateCode) {
            url = this.addAffiliateCode(url, source.affiliateCode);
          }
        }

        if (inStockPath) {
          const inStockValue = this.getNestedProperty(response.data, inStockPath);
          inStock = inStockValue === true || inStockValue === 'true' || inStockValue === 'in_stock';
        }
      } else {
        // Default: assume response has price and url properties
        if (response.data.price) {
          price = this.extractPrice(response.data.price.toString());
        }
        
        if (response.data.url) {
          url = response.data.url;
          
          // Add affiliate code if available
          if (source.affiliation && source.affiliateCode) {
            url = this.addAffiliateCode(url, source.affiliateCode);
          }
        }
        
        if (response.data.inStock !== undefined) {
          inStock = !!response.data.inStock;
        }
      }

      return { price, url, inStock };
    } catch (error) {
      console.error(`API scraping error for ${lure.name} from ${source.name}:`, error);
      return { price: null, url: null, inStock: false };
    }
  }

  /**
   * Scrape lure price data via web scraping
   */
  private static async scrapeViaWeb(
    lure: { id: number; name: string; brand?: string; manufacturer?: string },
    source: typeof lureSources.$inferSelect
  ): Promise<{ price: number | null; url: string | null; inStock: boolean }> {
    try {
      // Build search URL
      const searchTerms = encodeURIComponent(
        `${lure.brand ? lure.brand + ' ' : ''}${lure.name}`
      );
      
      const searchUrl = `${source.url}/search?q=${searchTerms}`;
      
      // Make request
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml',
          'Accept-Language': 'en-US,en;q=0.9'
        }
      });
      
      if (!response.data) {
        return { price: null, url: null, inStock: false };
      }
      
      // Parse HTML
      const $ = cheerio.load(response.data);
      
      // Try to find price using provided selectors or default ones
      const selectors = source.parseInstructions || {};
      
      // Default selectors if none provided
      const priceSelector = selectors.priceSelector || '.price, .product-price, span[itemprop="price"]';
      const urlSelector = selectors.urlSelector || '.product a, .product-title a, .product-name a';
      const inStockSelector = selectors.inStockSelector || '.in-stock, .availability';
      
      // Find price
      let price: number | null = null;
      let url: string | null = null;
      let inStock: boolean = true;
      
      // Find all products and look for one that matches our lure name
      const products = $('.product, .item, [itemtype*="Product"]');
      
      for (let i = 0; i < products.length; i++) {
        const product = products.eq(i);
        const productName = product.find('h2, h3, .name, .title').text().trim();
        
        // Basic check if this product might be our lure
        // (Case insensitive partial match)
        if (productName.toLowerCase().includes(lure.name.toLowerCase())) {
          // Extract price
          const priceText = product.find(priceSelector).first().text().trim();
          if (priceText) {
            price = this.extractPrice(priceText);
          }
          
          // Extract URL
          const relativeUrl = product.find(urlSelector).first().attr('href');
          if (relativeUrl) {
            // Convert relative URL to absolute
            url = new URL(relativeUrl, source.url).toString();
            
            // Add affiliate code if available
            if (source.affiliation && source.affiliateCode) {
              url = this.addAffiliateCode(url, source.affiliateCode);
            }
          }
          
          // Check stock status
          if (inStockSelector) {
            const stockText = product.find(inStockSelector).first().text().trim().toLowerCase();
            inStock = !stockText.includes('out of stock') && !stockText.includes('sold out');
          }
          
          // If we found both price and URL, we're done
          if (price && url) {
            break;
          }
        }
      }
      
      return { price, url, inStock };
    } catch (error) {
      console.error(`Web scraping error for ${lure.name} from ${source.name}:`, error);
      return { price: null, url: null, inStock: false };
    }
  }

  /**
   * Check for any price alerts that should be triggered based on current prices
   */
  private static async checkPriceAlerts(sourceId?: number): Promise<void> {
    try {
      console.log(`Checking price alerts${sourceId ? ` for source ${sourceId}` : ''}`);

      // Build the query based on whether we're checking for a specific source
      let alertsQuery = db
        .select()
        .from(userPriceAlerts)
        .where(
          and(
            eq(userPriceAlerts.isActive, true),
            sourceId ? 
              or(
                eq(userPriceAlerts.anySource, true),
                eq(userPriceAlerts.specificSourceId, sourceId)
              ) : 
              undefined
          )
        );

      const alerts = await alertsQuery;
      console.log(`Found ${alerts.length} active price alerts to check`);

      let triggeredCount = 0;

      // Check each alert
      for (const alert of alerts) {
        // Get lowest price for the lure
        let lowestPriceQuery = db
          .select({
            price: lurePrices.price,
            sourceId: lurePrices.sourceId,
            sourceName: lureSources.name,
            url: lurePrices.url
          })
          .from(lurePrices)
          .innerJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
          .where(
            and(
              eq(lurePrices.lureId, alert.lureId),
              eq(lurePrices.inStock, true),
              eq(lureSources.isActive, true),
              alert.specificSourceId && !alert.anySource ? 
                eq(lurePrices.sourceId, alert.specificSourceId) : 
                undefined
            )
          )
          .orderBy(lurePrices.price)
          .limit(1);

        const lowestPrices = await lowestPriceQuery;
        
        if (lowestPrices.length === 0) {
          continue; // No prices found, skip this alert
        }

        const lowestPrice = parseFloat(lowestPrices[0].price.toString());
        const alertPrice = parseFloat(alert.targetPrice.toString());
        
        // If current price is less than or equal to target price, trigger alert
        if (lowestPrice <= alertPrice) {
          // Get lure details
          const [lure] = await db
            .select({
              id: lures.id,
              name: lures.name,
              imageUrl: lures.imageUrl
            })
            .from(lures)
            .where(eq(lures.id, alert.lureId));

          if (!lure) continue; // Skip if lure not found
          
          // Check if alert was already triggered recently (within last 24 hours)
          const now = new Date();
          const lastTriggered = alert.lastTriggeredAt ? new Date(alert.lastTriggeredAt) : null;
          
          // Don't trigger more than once per day
          if (lastTriggered && (now.getTime() - lastTriggered.getTime() < 24 * 60 * 60 * 1000)) {
            continue;
          }
          
          // Update last triggered time
          await db
            .update(userPriceAlerts)
            .set({ lastTriggeredAt: now })
            .where(eq(userPriceAlerts.id, alert.id));
          
          // Send notifications through all enabled channels
          const source = lowestPrices[0];
          const formattedPrice = lowestPrice.toFixed(2);
          const formattedDate = format(now, 'MMM d, yyyy');
          
          const message = `Price Alert: ${lure.name} is now $${formattedPrice} at ${source.sourceName} - below your target of $${alertPrice.toFixed(2)}`;
          
          if (alert.emailAlert) {
            await this.sendEmailAlert(alert.userId, lure, source, lowestPrice, alertPrice);
          }
          
          if (alert.smsAlert) {
            await this.sendSmsAlert(alert.userId, lure, source, lowestPrice, alertPrice);
          }
          
          if (alert.pushAlert) {
            await this.sendPushAlert(alert.userId, lure, source, lowestPrice, alertPrice);
          }
          
          triggeredCount++;
        }
      }

      console.log(`Triggered ${triggeredCount} price alerts`);
    } catch (error) {
      console.error('Error checking price alerts:', error);
    }
  }

  // Helper methods for notifications
  
  private static async sendEmailAlert(
    userId: number, 
    lure: { id: number; name: string; imageUrl: string | null }, 
    source: { sourceName: string; url: string }, 
    currentPrice: number, 
    targetPrice: number
  ): Promise<void> {
    try {
      // Get user email
      const [user] = await db
        .select({
          email: users.email,
          username: users.username
        })
        .from(users)
        .where(eq(users.id, userId));

      if (!user || !user.email) return;

      const formattedCurrentPrice = currentPrice.toFixed(2);
      const formattedTargetPrice = targetPrice.toFixed(2);
      
      const emailData = {
        to: user.email,
        subject: `Price Alert: ${lure.name} is now $${formattedCurrentPrice}`,
        templateId: 'price-alert',
        data: {
          username: user.username,
          lureName: lure.name,
          lureImage: lure.imageUrl,
          lureId: lure.id,
          currentPrice: formattedCurrentPrice,
          targetPrice: formattedTargetPrice,
          sourceName: source.sourceName,
          sourceUrl: source.url,
          saveAmount: (targetPrice - currentPrice).toFixed(2)
        }
      };
      
      // If using a proper email service like SendGrid, use that here
      await this.notificationService.sendEmail(emailData);
      console.log(`Sent price alert email to ${user.email} for ${lure.name}`);
    } catch (error) {
      console.error('Error sending price alert email:', error);
    }
  }
  
  private static async sendSmsAlert(
    userId: number, 
    lure: { id: number; name: string; imageUrl: string | null }, 
    source: { sourceName: string; url: string }, 
    currentPrice: number, 
    targetPrice: number
  ): Promise<void> {
    try {
      // Get user phone number
      const [user] = await db
        .select({
          phone: users.phone,
          username: users.username
        })
        .from(users)
        .where(eq(users.id, userId));

      if (!user || !user.phone) return;

      const message = `OurCasts Price Alert: ${lure.name} is now $${currentPrice.toFixed(2)} at ${source.sourceName} (below your target of $${targetPrice.toFixed(2)}). Shop now: ${source.url}`;
      
      // Send SMS using a service like Twilio
      await this.notificationService.sendSms(user.phone, message);
      console.log(`Sent price alert SMS to ${user.phone} for ${lure.name}`);
    } catch (error) {
      console.error('Error sending price alert SMS:', error);
    }
  }
  
  private static async sendPushAlert(
    userId: number, 
    lure: { id: number; name: string; imageUrl: string | null }, 
    source: { sourceName: string; url: string }, 
    currentPrice: number, 
    targetPrice: number
  ): Promise<void> {
    try {
      const message = `${lure.name} is now $${currentPrice.toFixed(2)} at ${source.sourceName}`;
      
      const notification = {
        type: 'price_alert',
        message,
        data: {
          lureId: lure.id,
          lureName: lure.name,
          lureImage: lure.imageUrl,
          currentPrice: currentPrice.toFixed(2),
          targetPrice: targetPrice.toFixed(2),
          sourceName: source.sourceName,
          sourceUrl: source.url,
          timestamp: new Date().toISOString()
        }
      };
      
      // Send push notification
      await this.notificationService.sendPushNotification(userId, notification);
      console.log(`Sent price alert push notification to user ${userId} for ${lure.name}`);
    } catch (error) {
      console.error('Error sending price alert push notification:', error);
    }
  }

  // Utility methods
  
  /**
   * Extract a price from a string
   */
  private static extractPrice(text: string): number | null {
    // Remove any currency symbols and non-numeric chars except decimal point
    const priceMatch = text.replace(/[^\d.]/g, '').match(/\d+(\.\d+)?/);
    return priceMatch ? parseFloat(priceMatch[0]) : null;
  }
  
  /**
   * Add affiliate code to a URL
   */
  private static addAffiliateCode(url: string, affiliateCode: string): string {
    try {
      const parsedUrl = new URL(url);
      
      // Check if there are existing query parameters
      if (parsedUrl.search) {
        return `${url}&${affiliateCode}`;
      } else {
        return `${url}?${affiliateCode}`;
      }
    } catch (error) {
      console.error('Error adding affiliate code to URL:', error);
      return url;
    }
  }
  
  /**
   * Get a nested property from an object using a path string
   * @example getNestedProperty(obj, "data.products[0].price")
   */
  private static getNestedProperty(obj: any, path: string): any {
    const parts = path
      .replace(/\[(\w+)\]/g, '.$1') // convert indexes to properties
      .replace(/^\./, '') // strip leading dot
      .split('.');
    
    let current = obj;
    for (const part of parts) {
      if (current === null || current === undefined) {
        return undefined;
      }
      current = current[part];
    }
    return current;
  }
}

// Add table for scraping logs if it doesn't exist in schema
import { pgTable, serial, integer, text, timestamp, boolean, json } from 'drizzle-orm/pg-core';

export const lureScrapingLogs = pgTable('lure_scraping_logs', {
  id: serial('id').primaryKey(),
  sourceId: integer('source_id').notNull().references(() => lureSources.id),
  startTime: timestamp('start_time').notNull().defaultNow(),
  endTime: timestamp('end_time'),
  status: text('status', { enum: ['started', 'completed', 'failed'] }).notNull(),
  luresScraped: integer('lures_scraped').notNull().default(0),
  pricesUpdated: integer('prices_updated').notNull().default(0),
  errorMessage: text('error_message'),
  logDetails: json('log_details')
});