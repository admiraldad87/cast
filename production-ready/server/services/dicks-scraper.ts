/**
 * Dick's Sporting Goods Price Scraper
 * Fetches authentic pricing data for fishing lures from Dick's Sporting Goods
 */

import axios from 'axios';
import { db } from '../db';
import { lures, lureSources, lurePrices } from '../../shared/schema';
import { eq } from 'drizzle-orm';

interface DicksProduct {
  id: string;
  name: string;
  brand: string;
  price: number;
  originalPrice?: number;
  inStock: boolean;
  url: string;
  imageUrl?: string;
  description?: string;
}

export class DicksScraper {
  private baseUrl = 'https://www.dickssportinggoods.com';
  private apiUrl = 'https://www.dickssportinggoods.com/search/api';

  constructor() {}

  /**
   * Search for fishing lures on Dick's Sporting Goods
   */
  async searchLures(query: string, limit: number = 50): Promise<DicksProduct[]> {
    try {
      const searchUrl = `${this.apiUrl}/search`;
      const params = {
        q: query,
        category: 'fishing-lures',
        limit: limit,
        format: 'json'
      };

      const response = await axios.get(searchUrl, {
        params,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
        },
        timeout: 30000
      });

      return this.parseSearchResults(response.data);
    } catch (error) {
      console.error('Dick\'s search error:', error);
      return [];
    }
  }

  /**
   * Get specific product details from Dick's
   */
  async getProduct(productId: string): Promise<DicksProduct | null> {
    try {
      const productUrl = `${this.apiUrl}/product/${productId}`;
      
      const response = await axios.get(productUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json',
        },
        timeout: 30000
      });

      return this.parseProductData(response.data);
    } catch (error) {
      console.error(`Dick's product fetch error for ${productId}:`, error);
      return null;
    }
  }

  /**
   * Update prices for existing lures in database
   */
  async updateLurePrices(): Promise<void> {
    console.log('🎣 Starting Dick\'s Sporting Goods price updates...');
    
    try {
      // Get Dick's source ID
      const [dicksSource] = await db.select()
        .from(lureSources)
        .where(eq(lureSources.name, 'Dick\'s Sporting Goods'))
        .limit(1);

      if (!dicksSource) {
        // Create Dick's source if it doesn't exist
        const [newSource] = await db.insert(lureSources)
          .values({
            name: 'Dick\'s Sporting Goods',
            url: 'https://www.dickssportinggoods.com',
            isActive: true,
            scrapingEnabled: true
          })
          .returning();
        
        console.log('✅ Created Dick\'s Sporting Goods source');
      }

      // Get all lures from database
      const allLures = await db.select().from(lures).limit(100);
      
      let updatedCount = 0;
      
      for (const lure of allLures) {
        try {
          // Search for this lure on Dick's
          const searchQuery = `${lure.brand} ${lure.name}`;
          const products = await this.searchLures(searchQuery, 5);
          
          // Find best match
          const match = this.findBestMatch(lure, products);
          
          if (match) {
            // Update or insert price
            await this.savePriceData(lure.id, match, dicksSource?.id || 0);
            updatedCount++;
            console.log(`💰 Updated price for ${lure.name}: $${match.price}`);
          }
          
          // Rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`Error updating ${lure.name}:`, error);
        }
      }
      
      console.log(`✅ Dick's price update complete: ${updatedCount} lures updated`);
    } catch (error) {
      console.error('Dick\'s price update failed:', error);
    }
  }

  private parseSearchResults(data: any): DicksProduct[] {
    try {
      const products: DicksProduct[] = [];
      
      if (data.products && Array.isArray(data.products)) {
        for (const item of data.products) {
          const product = this.parseProductData(item);
          if (product) {
            products.push(product);
          }
        }
      }
      
      return products;
    } catch (error) {
      console.error('Error parsing Dick\'s search results:', error);
      return [];
    }
  }

  private parseProductData(item: any): DicksProduct | null {
    try {
      if (!item || !item.id || !item.name) {
        return null;
      }

      const price = parseFloat(item.price?.current || item.price || 0);
      if (price <= 0) {
        return null;
      }

      return {
        id: item.id,
        name: item.name || '',
        brand: item.brand || '',
        price: price,
        originalPrice: parseFloat(item.price?.original || price),
        inStock: item.availability?.inStock !== false,
        url: `${this.baseUrl}${item.url || ''}`,
        imageUrl: item.image?.url || item.imageUrl,
        description: item.description || ''
      };
    } catch (error) {
      console.error('Error parsing Dick\'s product data:', error);
      return null;
    }
  }

  private findBestMatch(lure: any, products: DicksProduct[]): DicksProduct | null {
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

  private async savePriceData(lureId: number, product: DicksProduct, sourceId: number): Promise<void> {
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
          originalPrice: product.originalPrice,
          productId: product.id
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
      console.error('Error saving Dick\'s price data:', error);
    }
  }
}