/**
 * Walmart Price Scraper
 * Fetches authentic pricing data for fishing lures from Walmart
 */


import axios from 'axios';
import { db } from '../db';
import { lures, lureSources, lurePrices } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import { SourcePlugin, ScrapedLure } from './source-plugin.js';

interface WalmartProduct {
  itemId: string;
  name: string;
  brand: string;
  price: number;
  salePrice?: number;
  inStock: boolean;
  url: string;
  imageUrl?: string;
  description?: string;
}


export class WalmartScraper implements SourcePlugin {
  readonly name = 'Walmart';
  readonly baseUrl = 'https://www.walmart.com';
  private apiUrl = 'https://www.walmart.com/api';
  async scrapeLures(): Promise<ScrapedLure[]> {
    // Example: Use a few common lure queries (expand as needed)
    const queries = ['fishing lure', 'crankbait', 'spinnerbait', 'jig', 'topwater'];
    const lures: ScrapedLure[] = [];
    for (const query of queries) {
      const products = await this.searchLures(query, 20);
      for (const product of products) {
        lures.push({
          name: product.name,
          brand: product.brand,
          model: '',
          price: product.price,
          description: product.description || product.name,
          imageUrl: product.imageUrl || '',
          productUrl: product.url,
          category: 'Fishing Lures',
          speciesTarget: 'fish',
          inStock: product.inStock
        });
      }
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    return lures;
  }

  async scrapeLureByUrl(productUrl: string): Promise<ScrapedLure | null> {
    // Extract itemId from URL
    const match = productUrl.match(/\/ip\/[^/]+\/(\d+)/);
    if (!match) return null;
    const itemId = match[1];
    const product = await this.getProduct(itemId);
    if (!product) return null;
    return {
      name: product.name,
      brand: product.brand,
      model: '',
      price: product.price,
      description: product.description || product.name,
      imageUrl: product.imageUrl || '',
      productUrl: product.url,
      category: 'Fishing Lures',
      speciesTarget: 'fish',
      inStock: product.inStock
    };
  }

  /**
   * Search for fishing lures on Walmart
   */
  async searchLures(query: string, limit: number = 50): Promise<WalmartProduct[]> {
    try {
      const searchUrl = `${this.apiUrl}/search`;
      const params = {
        query: query,
        cat_id: '4125', // Sports & Outdoors > Fishing category
        limit: limit,
        sort: 'best_match'
      };

      const response = await axios.get(searchUrl, {
        params,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'WM_CONSUMER.CHANNEL.TYPE': 'DESKTOP'
        },
        timeout: 30000
      });

      return this.parseSearchResults(response.data);
    } catch (error) {
      console.error('Walmart search error:', error);
      return [];
    }
  }

  /**
   * Get specific product details from Walmart
   */
  async getProduct(itemId: string): Promise<WalmartProduct | null> {
    try {
      const productUrl = `${this.apiUrl}/product/${itemId}`;
      
      const response = await axios.get(productUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
          'WM_CONSUMER.CHANNEL.TYPE': 'DESKTOP'
        },
        timeout: 30000
      });

      return this.parseProductData(response.data);
    } catch (error) {
      console.error(`Walmart product fetch error for ${itemId}:`, error);
      return null;
    }
  }

  /**
   * Update prices for existing lures in database
   */
  async updateLurePrices(): Promise<void> {
    console.log('🎣 Starting Walmart price updates...');
    
    try {
      // Get Walmart source ID
      const [walmartSource] = await db.select()
        .from(lureSources)
        .where(eq(lureSources.name, 'Walmart'))
        .limit(1);

      if (!walmartSource) {
        // Create Walmart source if it doesn't exist
        const [newSource] = await db.insert(lureSources)
          .values({
            name: 'Walmart',
            url: 'https://www.walmart.com',
            isActive: true,
            scrapingEnabled: true
          })
          .returning();
        
        console.log('✅ Created Walmart source');
      }

      // Get all lures from database
      const allLures = await db.select().from(lures).limit(100);
      
      let updatedCount = 0;
      
      for (const lure of allLures) {
        try {
          // Search for this lure on Walmart
          const searchQuery = `${lure.brand} ${lure.name} fishing lure`;
          const products = await this.searchLures(searchQuery, 5);
          
          // Find best match
          const match = this.findBestMatch(lure, products);
          
          if (match) {
            // Update or insert price
            await this.savePriceData(lure.id, match, walmartSource?.id || 0);
            updatedCount++;
            console.log(`💰 Updated price for ${lure.name}: $${match.price}`);
          }
          
          // Rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`Error updating ${lure.name}:`, error);
        }
      }
      
      console.log(`✅ Walmart price update complete: ${updatedCount} lures updated`);
    } catch (error) {
      console.error('Walmart price update failed:', error);
    }
  }

  private parseSearchResults(data: any): WalmartProduct[] {
    try {
      const products: WalmartProduct[] = [];
      
      if (data.items && Array.isArray(data.items)) {
        for (const item of data.items) {
          const product = this.parseProductData(item);
          if (product) {
            products.push(product);
          }
        }
      }
      
      return products;
    } catch (error) {
      console.error('Error parsing Walmart search results:', error);
      return [];
    }
  }

  private parseProductData(item: any): WalmartProduct | null {
    try {
      if (!item || !item.itemId || !item.name) {
        return null;
      }

      const price = parseFloat(item.priceInfo?.currentPrice?.price || item.price || 0);
      if (price <= 0) {
        return null;
      }

      return {
        itemId: item.itemId,
        name: item.name || '',
        brand: item.brand || '',
        price: price,
        salePrice: parseFloat(item.priceInfo?.wasPrice?.price || price),
        inStock: item.availabilityStatus !== 'OUT_OF_STOCK',
        url: `${this.baseUrl}/ip/${item.name.replace(/\s+/g, '-')}/${item.itemId}`,
        imageUrl: item.imageInfo?.thumbnailUrl || item.image,
        description: item.shortDescription || ''
      };
    } catch (error) {
      console.error('Error parsing Walmart product data:', error);
      return null;
    }
  }

  private findBestMatch(lure: any, products: WalmartProduct[]): WalmartProduct | null {
    if (!products.length) return null;

    // Simple matching based on name similarity
    const lureName = lure.name.toLowerCase();
    const lureBrand = lure.brand.toLowerCase();

    for (const product of products) {
      const productName = product.name.toLowerCase();
      const productBrand = product.brand.toLowerCase();

      // Check if brand matches
      if (productBrand.includes(lureBrand) || lureBrand.includes(productBrand)) {
        // Check if name has significant overlap
        const nameWords = lureName.split(' ');
        const productWords = productName.split(' ');
        
        const matchingWords = nameWords.filter(word => 
          productWords.some(pWord => pWord.includes(word) || word.includes(pWord))
        );

        if (matchingWords.length >= Math.min(2, nameWords.length * 0.5)) {
          return product;
        }
      }
    }

    return products[0]; // Return first result if no strong match
  }

  private async savePriceData(lureId: number, product: WalmartProduct, sourceId: number): Promise<void> {
    try {
      // Check if price already exists
      const [existingPrice] = await db.select()
        .from(lurePrices)
        .where(eq(lurePrices.lureId, lureId))
        .where(eq(lurePrices.sourceId, sourceId))
        .limit(1);

      const priceData = {
        lureId: lureId,
        sourceId: sourceId,
        price: product.price.toString(),
        currency: 'USD',
        inStock: product.inStock,
        url: product.url,
        lastCheckedAt: new Date(),
        metadata: {
          salePrice: product.salePrice,
          itemId: product.itemId
        }
      };

      if (existingPrice) {
        // Update existing price
        await db.update(lurePrices)
          .set(priceData)
          .where(eq(lurePrices.id, existingPrice.id));
      } else {
        // Insert new price
        await db.insert(lurePrices).values(priceData);
      }
    } catch (error) {
      console.error('Error saving Walmart price data:', error);
    }
  }
}