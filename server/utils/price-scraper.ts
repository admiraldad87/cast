/**
 * Price Scraper Utility
 * 
 * This utility handles price scraping from various merchandise sources,
 * including both web scraping and API-based sources.
 */

import axios from 'axios';
import { load } from 'cheerio';
import { db } from '../db';
import { lurePrices, lurePriceHistory, lureSources } from '@shared/schema';
import { eq } from 'drizzle-orm';

interface ScrapeResult {
  success: boolean;
  price: string | null;
  url: string | null;
  inStock: boolean;
  message: string;
}

export class PriceScraper {
  /**
   * Test scrape from a merchandise source
   * @param source The source to scrape from
   * @param searchTerm The search term to use
   * @returns The scrape result
   */
  static async testScrape(source: any, searchTerm: string): Promise<ScrapeResult> {
    if (!source.isActive) {
      return {
        success: false,
        price: null,
        url: null,
        inStock: false,
        message: 'Source is inactive'
      };
    }
    
    try {
      let searchUrl = source.url;
      
      // If URL doesn't contain the search term, append it
      if (!searchUrl.includes('{searchTerm}')) {
        // Add a search parameter to the URL
        searchUrl += searchUrl.includes('?') ? '&' : '?';
        searchUrl += `q=${encodeURIComponent(searchTerm)}`;
      } else {
        // Replace the placeholder with the search term
        searchUrl = searchUrl.replace('{searchTerm}', encodeURIComponent(searchTerm));
      }
      
      if (source.apiEndpoint) {
        // Use API-based scraping
        return await this.scrapeFromApi(source, searchTerm);
      } else {
        // Use web scraping
        return await this.scrapeFromWeb(source, searchUrl);
      }
    } catch (error) {
      console.error('Error during test scrape:', error);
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
   * Scrape prices from all active sources
   */
  static async scrapeAllPrices() {
    try {
      // Get all active sources
      const sources = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.isActive, true));
      
      console.log(`Found ${sources.length} active sources to scrape`);
      
      // Get the latest product prices for comparison
      const latestPrices = await db
        .select()
        .from(lurePrices);
      
      // Group prices by product ID for easier lookup
      const priceMap = new Map();
      latestPrices.forEach(price => {
        if (!priceMap.has(price.productId)) {
          priceMap.set(price.productId, []);
        }
        priceMap.get(price.productId).push(price);
      });
      
      // Keep track of updates
      const updates = {
        newPrices: 0,
        priceChanges: 0,
        stockChanges: 0,
        errors: 0
      };
      
      // Process each source
      for (const source of sources) {
        try {
          console.log(`Scraping from source: ${source.name}`);
          
          // TODO: Implement actual scraping logic for each product
          // For now, just update the lastScrapedAt timestamp
          await db
            .update(lureSources)
            .set({ lastScrapedAt: new Date() })
            .where(eq(lureSources.id, source.id));
        } catch (sourceError) {
          console.error(`Error scraping from source ${source.name}:`, sourceError);
          updates.errors++;
        }
      }
      
      return updates;
    } catch (error) {
      console.error('Error in price scraper:', error);
      throw error;
    }
  }
  
  /**
   * Scrape from a web-based source
   * @param source The source to scrape from
   * @param url The URL to scrape
   * @returns The scrape result
   */
  private static async scrapeFromWeb(source: any, url: string): Promise<ScrapeResult> {
    if (!source.parseInstructions) {
      return {
        success: false,
        price: null,
        url: null,
        inStock: false,
        message: 'Missing parse instructions'
      };
    }
    
    try {
      const { data } = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      
      const $ = load(data);
      
      // Extract price
      let price = null;
      if (source.parseInstructions.priceSelector) {
        const priceElement = $(source.parseInstructions.priceSelector).first();
        if (priceElement.length) {
          price = priceElement.text().trim();
          // Clean up the price text (remove currency symbols, commas, etc.)
          price = price.replace(/[^0-9.]/g, '');
        }
      }
      
      // Extract product URL
      let productUrl = null;
      if (source.parseInstructions.urlSelector) {
        const urlElement = $(source.parseInstructions.urlSelector).first();
        if (urlElement.length) {
          productUrl = urlElement.attr('href');
          
          // Make relative URLs absolute
          if (productUrl && !productUrl.startsWith('http')) {
            const baseUrl = new URL(source.url).origin;
            productUrl = new URL(productUrl, baseUrl).toString();
          }
        }
      }
      
      // Check if product is in stock
      let inStock = false;
      if (source.parseInstructions.inStockSelector) {
        const stockElement = $(source.parseInstructions.inStockSelector).first();
        inStock = stockElement.length > 0;
      }
      
      // If affiliate is enabled, add affiliate code to the URL
      if (source.affiliation && source.affiliateCode && productUrl) {
        // Simple approach: Add the affiliate code as a query parameter
        const separator = productUrl.includes('?') ? '&' : '?';
        productUrl += `${separator}aff=${encodeURIComponent(source.affiliateCode)}`;
      }
      
      return {
        success: true,
        price,
        url: productUrl,
        inStock,
        message: price 
          ? `Found price: $${price}${inStock ? ' (In Stock)' : ' (Out of Stock)'}`
          : 'No price found'
      };
    } catch (error) {
      console.error('Error scraping from web:', error);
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
   * Scrape from an API-based source
   * @param source The source to scrape from
   * @param searchTerm The search term to use
   * @returns The scrape result
   */
  private static async scrapeFromApi(source: any, searchTerm: string): Promise<ScrapeResult> {
    if (!source.apiEndpoint) {
      return {
        success: false,
        price: null,
        url: null,
        inStock: false,
        message: 'Missing API endpoint'
      };
    }
    
    try {
      let apiUrl = source.apiEndpoint;
      
      // Replace placeholders in the API URL
      apiUrl = apiUrl.replace('{searchTerm}', encodeURIComponent(searchTerm));
      
      // Make the API request
      const { data } = await axios.get(apiUrl, {
        headers: {
          'Authorization': source.apiKey ? `Bearer ${source.apiKey}` : undefined,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      
      // This is a simplified implementation
      // In a real app, you'd need to handle different API response formats
      const price = data.price || data.amount || null;
      const productUrl = data.url || data.productUrl || null;
      const inStock = data.inStock || data.available || false;
      
      return {
        success: true,
        price: price ? String(price) : null,
        url: productUrl,
        inStock,
        message: price 
          ? `Found price: $${price}${inStock ? ' (In Stock)' : ' (Out of Stock)'}`
          : 'No price found'
      };
    } catch (error) {
      console.error('Error scraping from API:', error);
      return {
        success: false,
        price: null,
        url: null,
        inStock: false,
        message: `API Error: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
}