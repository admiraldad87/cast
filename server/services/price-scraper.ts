import { db } from "../db";
import { lureSources, lures, lurePrices, lurePriceHistory, sourceApiLogs } from "../../shared/lure-schema";
import { eq, desc, and } from "drizzle-orm";
import axios from "axios";
import * as cheerio from "cheerio";

export interface PriceScrapingResult {
  price: number;
  isInStock: boolean;
  stockQuantity?: number;
  productUrl: string;
  currency: string;
}

export interface ScrapingConfig {
  selectors: {
    price: string;
    stockStatus: string;
    stockQuantity?: string;
  };
  priceRegex: RegExp;
  stockKeywords: {
    inStock: string[];
    outOfStock: string[];
  };
}

// Scraping configurations for different retailers
const SCRAPING_CONFIGS: Record<string, ScrapingConfig> = {
  'bass-pro-shops': {
    selectors: {
      price: '.price-current, .price-value, .product-price',
      stockStatus: '.availability, .stock-status, .inventory-status',
      stockQuantity: '.quantity-available, .stock-count'
    },
    priceRegex: /\$?([\d,]+\.?\d*)/,
    stockKeywords: {
      inStock: ['in stock', 'available', 'add to cart', 'buy now'],
      outOfStock: ['out of stock', 'unavailable', 'sold out', 'back order']
    }
  },
  'cabelas': {
    selectors: {
      price: '.price, .current-price, .sale-price',
      stockStatus: '.availability-msg, .stock-message',
      stockQuantity: '.qty-available'
    },
    priceRegex: /\$?([\d,]+\.?\d*)/,
    stockKeywords: {
      inStock: ['in stock', 'available', 'ships within'],
      outOfStock: ['out of stock', 'unavailable', 'temporarily unavailable']
    }
  },
  'amazon': {
    selectors: {
      price: '.a-price-whole, .a-offscreen, .a-price .a-offscreen',
      stockStatus: '#availability span, .availability-info',
      stockQuantity: '.a-dropdown-prompt'
    },
    priceRegex: /\$?([\d,]+\.?\d*)/,
    stockKeywords: {
      inStock: ['in stock', 'available', 'usually ships'],
      outOfStock: ['out of stock', 'unavailable', 'currently unavailable']
    }
  },
  'dick-sporting-goods': {
    selectors: {
      price: '.price-display, .current-price, .sale-price',
      stockStatus: '.inventory-status, .availability',
      stockQuantity: '.stock-level'
    },
    priceRegex: /\$?([\d,]+\.?\d*)/,
    stockKeywords: {
      inStock: ['in stock', 'available', 'ready for pickup'],
      outOfStock: ['out of stock', 'unavailable', 'not available']
    }
  }
};

export class PriceScraper {
  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async logScrapingAttempt(
    sourceId: number, 
    endpoint: string, 
    success: boolean, 
    statusCode?: number, 
    errorMessage?: string,
    responseTime?: number
  ): Promise<void> {
    try {
      await db.insert(sourceApiLogs).values({
        sourceId,
        endpoint,
        method: 'GET',
        statusCode,
        responseTime,
        success,
        errorMessage,
        requestData: JSON.stringify({ userAgent: 'OurCasts Price Monitor', timestamp: new Date() }),
        responseData: success ? 'Success' : errorMessage || 'Unknown error'
      });
    } catch (error) {
      console.error('Failed to log scraping attempt:', error);
    }
  }

  private parsePrice(priceText: string, regex: RegExp): number | null {
    const match = priceText.match(regex);
    if (match && match[1]) {
      const cleanPrice = match[1].replace(/,/g, '');
      const price = parseFloat(cleanPrice);
      return isNaN(price) ? null : price;
    }
    return null;
  }

  private checkStockStatus(statusText: string, keywords: ScrapingConfig['stockKeywords']): boolean {
    const lowerStatusText = statusText.toLowerCase();
    
    // Check if it's in stock
    for (const keyword of keywords.inStock) {
      if (lowerStatusText.includes(keyword.toLowerCase())) {
        return true;
      }
    }
    
    // Check if it's out of stock
    for (const keyword of keywords.outOfStock) {
      if (lowerStatusText.includes(keyword.toLowerCase())) {
        return false;
      }
    }
    
    // Default to true if we can't determine (conservative approach)
    return true;
  }

  async scrapePrice(sourceId: number, productUrl: string): Promise<PriceScrapingResult | null> {
    const startTime = Date.now();
    
    try {
      // Get source information
      const [source] = await db.select().from(lureSources).where(eq(lureSources.id, sourceId));
      if (!source) {
        throw new Error(`Source with ID ${sourceId} not found`);
      }

      const config = SCRAPING_CONFIGS[source.name.toLowerCase().replace(/\s+/g, '-')];
      if (!config) {
        throw new Error(`No scraping configuration found for source: ${source.name}`);
      }

      // Add delay to be respectful to the website
      await this.delay(2000 + Math.random() * 3000); // 2-5 second delay

      // Make the request with appropriate headers
      const response = await axios.get(productUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        timeout: 30000,
        validateStatus: (status) => status < 500 // Accept redirects and client errors
      });

      const responseTime = Date.now() - startTime;

      if (response.status >= 400) {
        await this.logScrapingAttempt(sourceId, productUrl, false, response.status, `HTTP ${response.status}`, responseTime);
        return null;
      }

      // Parse HTML
      const $ = cheerio.load(response.data);

      // Extract price
      let price: number | null = null;
      const priceElements = $(config.selectors.price);
      
      for (let i = 0; i < priceElements.length; i++) {
        const priceText = $(priceElements[i]).text().trim();
        price = this.parsePrice(priceText, config.priceRegex);
        if (price !== null) break;
      }

      if (price === null) {
        await this.logScrapingAttempt(sourceId, productUrl, false, response.status, 'Price not found', responseTime);
        return null;
      }

      // Extract stock status
      let isInStock = true;
      const stockElements = $(config.selectors.stockStatus);
      
      if (stockElements.length > 0) {
        const stockText = stockElements.first().text().trim();
        isInStock = this.checkStockStatus(stockText, config.stockKeywords);
      }

      // Extract stock quantity if available
      let stockQuantity: number | undefined;
      if (config.selectors.stockQuantity) {
        const qtyElements = $(config.selectors.stockQuantity);
        if (qtyElements.length > 0) {
          const qtyText = qtyElements.first().text().trim();
          const qtyMatch = qtyText.match(/(\d+)/);
          if (qtyMatch) {
            stockQuantity = parseInt(qtyMatch[1]);
          }
        }
      }

      await this.logScrapingAttempt(sourceId, productUrl, true, response.status, undefined, responseTime);

      return {
        price,
        isInStock,
        stockQuantity,
        productUrl,
        currency: 'USD'
      };

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      await this.logScrapingAttempt(sourceId, productUrl, false, undefined, error.message, responseTime);
      console.error(`Failed to scrape price from ${productUrl}:`, error.message);
      return null;
    }
  }

  async updateLurePrices(lureId?: number): Promise<void> {
    try {
      // Get lures to update (either specific lure or all lures)
      const luresToUpdate = lureId
        ? await db.select().from(lures).where(eq(lures.id, lureId))
        : await db.select().from(lures);

      console.log(`Starting price update for ${luresToUpdate.length} lures...`);

      for (const lure of luresToUpdate) {
        // Get current prices for this lure
        const currentPrices = await db.select({
          id: lurePrices.id,
          sourceId: lurePrices.sourceId,
          price: lurePrices.price,
          productUrl: lurePrices.productUrl
        })
        .from(lurePrices)
        .where(eq(lurePrices.lureId, lure.id));

        for (const currentPrice of currentPrices) {
          if (!currentPrice.productUrl) {
            console.log(`Skipping price update for lure ${lure.id}, source ${currentPrice.sourceId}: No product URL`);
            continue;
          }

          console.log(`Updating price for lure "${lure.name}" from source ${currentPrice.sourceId}...`);

          const scrapingResult = await this.scrapePrice(currentPrice.sourceId, currentPrice.productUrl);
          
          if (scrapingResult) {
            const oldPrice = parseFloat(currentPrice.price);
            const newPrice = scrapingResult.price;
            const priceChange = newPrice - oldPrice;
            const percentageChange = oldPrice > 0 ? ((priceChange / oldPrice) * 100) : 0;

            // Update current price
            await db.update(lurePrices)
              .set({
                price: newPrice.toString(),
                isInStock: scrapingResult.isInStock,
                stockQuantity: scrapingResult.stockQuantity,
                lastChecked: new Date(),
                updatedAt: new Date()
              })
              .where(eq(lurePrices.id, currentPrice.id));

            // Add to price history if price changed
            if (Math.abs(priceChange) > 0.01) { // Only record if change is more than 1 cent
              await db.insert(lurePriceHistory).values({
                lureId: lure.id,
                sourceId: currentPrice.sourceId,
                price: newPrice.toString(),
                currency: scrapingResult.currency,
                priceChange: priceChange.toString(),
                percentageChange: percentageChange.toString(),
                isInStock: scrapingResult.isInStock
              });

              console.log(`Price updated for lure "${lure.name}": $${oldPrice} → $${newPrice} (${priceChange > 0 ? '+' : ''}${priceChange.toFixed(2)})`);
            }
          }

          // Add delay between requests to be respectful
          await this.delay(3000 + Math.random() * 2000); // 3-5 second delay
        }
      }

      console.log('Price update completed successfully');
    } catch (error) {
      console.error('Failed to update lure prices:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const priceScraper = new PriceScraper();