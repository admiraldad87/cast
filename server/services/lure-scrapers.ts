import * as cheerio from 'cheerio';
import fetch from 'node-fetch';
import puppeteer from 'puppeteer';
import { db } from '../db.js';
import { lureSources, lures, lurePrices, sourceApiLogs } from '../../shared/lure-schema.js';
import { SourcePlugin, ScrapedLure } from './source-plugin.js';
import { normalizeScrapedLure } from '../../shared/lure-mapping.js';
import { eq, sql } from 'drizzle-orm';

// Berkley Fishing Source Plugin
export class BerkleyScraper implements SourcePlugin {
  readonly name = 'Berkley Fishing';
  readonly baseUrl = 'https://www.berkley-fishing.com';

  async scrapeLures(): Promise<ScrapedLure[]> {
    const lures: ScrapedLure[] = [];
    console.log(`🐟 Starting Berkley Fishing scrape...`);

    try {
      // Use Puppeteer to get product links from homepage
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      });

      const page = await browser.newPage();
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');

      await page.goto(this.baseUrl, { waitUntil: 'load', timeout: 30000 });
      await new Promise(resolve => setTimeout(resolve, 2000));

      const content = await page.content();
      const $ = cheerio.load(content);

      // Get product links
      const productLinks: string[] = [];
      $('.product-card a').each((i, el) => {
        const href = $(el).attr('href');
        if (href && href.includes('/products/')) {
          const fullUrl = href.startsWith('http') ? href : `${this.baseUrl}${href}`;
          if (!productLinks.includes(fullUrl)) {
            productLinks.push(fullUrl);
          }
        }
      });

      console.log(`Found ${productLinks.length} product links`);

      // Limit to first 10 products for testing
      const limitedLinks = productLinks.slice(0, 10);
      console.log(`Limiting to ${limitedLinks.length} products for testing`);

      // Scrape all products
      for (const link of limitedLinks) {
        try {
          await page.goto(link, { waitUntil: 'load', timeout: 30000 });
          await new Promise(resolve => setTimeout(resolve, 1000));

          const productContent = await page.content();
          const $product = cheerio.load(productContent);
          
          const name = $product('h1').first().text().trim() || $product('.product-title').first().text().trim() || $product('.product__title').first().text().trim();
          const priceText = $product('.price-item--regular').first().text().trim() || 
                           $product('.price__regular .price-item').first().text().trim() || 
                           $product('.product-price').first().text().trim() || 
                           $product('.price').first().text().trim() ||
                           $product('.money').first().text().trim() ||
                           $product('[data-price]').first().attr('data-price') ||
                           $product('.product__price').first().text().trim();
          const imageUrl = $product('.product__media img').first().attr('src') || $product('.product-gallery img').first().attr('src') || $product('.product-gallery__image img').first().attr('src');
          const description = $product('.product-description').first().text().trim() || $product('.product-single__description').first().text().trim() || $product('.product__description').first().text().trim();

          if (name && priceText) {
            const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
            if (price > 0) {
              lures.push({
                name,
                brand: 'Berkley',
                price,
                description: description || `${name} from Berkley Fishing`,
                imageUrl: imageUrl ? (imageUrl.startsWith('http') ? imageUrl : `${this.baseUrl}${imageUrl}`) : '',
                productUrl: link,
                category: 'Lure', // Could be refined
                inStock: !$product('.out-of-stock').length
              });
            }
          }
        } catch (error) {
          console.error(`Error scraping ${link}:`, error.message);
        }
      }

      await browser.close();

    } catch (error) {
      console.error('Error in Berkley scrape:', error);
    }

    console.log(`✅ Berkley Fishing: ${lures.length} lures scraped`);
    return lures;
  }

  async scrapeLureByUrl(productUrl: string): Promise<ScrapedLure | null> {
    // TODO: Implement individual lure scraping
    return null;
  }
}