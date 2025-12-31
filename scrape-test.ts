import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { executablePath } from 'puppeteer';
import * as cheerio from 'cheerio';

puppeteer.use(StealthPlugin());

interface ScrapedProduct {
  name: string;
  price: string;
  url: string;
  image?: string;
}

interface ScrapeTestResult {
  site: string;
  success: boolean;
  productsFound: number;
  products: ScrapedProduct[];
  error?: string;
}

export class ScrapeTester {
  private browser: any;

  async init() {
    this.browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async testSite(siteName: string, baseUrl: string, productUrls: string[] = []): Promise<ScrapeTestResult> {
    console.log('Starting test for', siteName);
    const result: ScrapeTestResult = {
      site: siteName,
      success: false,
      productsFound: 0,
      products: []
    };

    try {
      console.log('Creating page');
      const page = await this.browser.newPage();

      // Listen to console logs
      page.on('console', msg => console.log('PAGE LOG:', msg.text()));

      console.log('Setting user agent');
      // Set headers to mimic real browser
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');

      console.log('Going to URL', baseUrl);

      // Try to scrape from product URLs first
      for (const url of productUrls) {
        try {
          await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

          // Wait a bit for dynamic content
          await new Promise(resolve => setTimeout(resolve, 2000));

          const products = await page.evaluate(() => {
            console.log('Evaluate started');
            const items: any[] = [];

            // Common selectors for products
            const selectors = [
              '.product-item',
              '.product-card',
              '.grid__item',
              '.product',
              '[data-product]',
              '[data-item]',
              '.item'
            ];

            for (const selector of selectors) {
              const elements = document.querySelectorAll(selector);
              console.log(`Selector ${selector} found ${elements.length} elements`);
              if (elements.length > 0) {
                elements.forEach((el) => {
                  const name = el.querySelector('h3, .title, .name, a')?.textContent?.trim();
                  const price = el.querySelector('.price, .product-price, .cost, [data-price]')?.textContent?.trim();
                  const link = el.querySelector('a')?.href;
                  const img = el.querySelector('img')?.src;

                  console.log(`Name: ${name}, Price: ${price}`);
                  if (name && price) {
                    items.push({
                      name,
                      price,
                      url: link || '',
                      image: img
                    });
                  }
                });
                break; // Found products, stop trying selectors
              }
            }

            return items.slice(0, 10); // Limit to 10 for testing
          });

          result.products.push(...products);
        } catch (err) {
          console.log(`Failed to scrape ${url}: ${err.message}`);
        }
      }

      // If no products from URLs, try homepage
      if (result.products.length === 0) {
        await page.goto(baseUrl, { waitUntil: 'load', timeout: 30000 });
        await new Promise(resolve => setTimeout(resolve, 2000));

        console.log('Before evaluate');
        const content = await page.content();
        const $ = cheerio.load(content);
        console.log('Content loaded, length:', content.length);

        const items: any[] = [];

        // Common selectors for products
        const selectors = [
          '.product-item',
          '.product-card',
          '.grid__item',
          '.product',
          '[data-product]',
          '[data-item]',
          '.item'
        ];

        for (const selector of selectors) {
          const elements = $(selector);
          console.log(`Selector ${selector} found ${elements.length} elements`);
          if (elements.length > 0) {
            elements.each((i, el) => {
              if (i < 3) {
                console.log(`Element ${i} HTML:`, $(el).html().substring(0, 1000));
                console.log(`All text: "${$(el).text().trim().substring(0, 200)}"`);
                const imgAlt = $(el).find('img').attr('alt');
                console.log(`Img alt: "${imgAlt}"`);
              }
              const name = $(el).find('h3, .title, .name, a').first().text().trim() || $(el).find('img').attr('alt') || '';
              const price = $(el).find('.price, .product-price, .cost, [data-price]').first().text().trim();
              const link = $(el).find('a').attr('href');
              const img = $(el).find('img').attr('src');

              if (i < 3) console.log(`Name: "${name}", Price: "${price}"`);
              if (name && price) {
                items.push({
                  name,
                  price,
                  url: link || '',
                  image: img
                });
              }
            });
            break; // Found products, stop trying selectors
          }
        }

        const products = items.slice(0, 10);

        result.products.push(...products);
      }

      result.productsFound = result.products.length;
      result.success = result.productsFound > 0;

    } catch (error) {
      result.error = error.message;
    }

    return result;
  }
}