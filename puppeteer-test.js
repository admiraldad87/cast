import 'dotenv/config';
import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';

async function scrapeWithPuppeteer() {
  console.log('🤖 Starting Puppeteer-based Bass Pro Shops scraping...');

  let browser;
  try {
    // Launch browser with anti-detection measures
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });

    const page = await browser.newPage();

    // Set realistic viewport
    await page.setViewport({ width: 1920, height: 1080 });

    // Set user agent
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Set extra HTTP headers
    await page.setExtraHTTPHeaders({
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'DNT': '1',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1'
    });

    // Navigate to search page
    const url = 'https://www.basspro.com/shop/en/search?query=crankbait';
    console.log(`🌐 Navigating to ${url}`);

    await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Wait a bit for dynamic content to load
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Get the HTML content
    const content = await page.content();
    console.log(`📄 Got ${content.length} characters of HTML`);

    const $ = cheerio.load(content);

    // Try to find products
    const productSelectors = [
      '.product-tile',
      '.product-item',
      '.plp-product-tile',
      '[data-product]',
      '.product-card',
      '.product-listing-item',
      '.product',
      '.search-result-item'
    ];

    let totalProducts = 0;
    for (const selector of productSelectors) {
      const products = $(selector);
      if (products.length > 0) {
        console.log(`✅ Found ${products.length} products with selector: ${selector}`);
        totalProducts += products.length;

        // Extract sample product data
        const firstProduct = products.first();
        const name = firstProduct.find('.product-title, .product-name, h3, h4, .title').first().text().trim();
        const price = firstProduct.find('.price, .product-price, .current-price').first().text().trim();

        console.log(`   Sample: "${name}" - ${price}`);
      }
    }

    console.log(`📊 Total products found: ${totalProducts}`);

    // Try to extract actual product data
    const extractedProducts = [];
    $('.product-tile, .product-item, .plp-product-tile').each((i, elem) => {
      const $product = $(elem);

      const name = $product.find('.product-title, .product-name, h3, h4, .title').first().text().trim() ||
                  $product.find('a').first().attr('title') ||
                  $product.attr('data-product-name');

      const priceText = $product.find('.price, .product-price, .current-price, .sales-price').first().text().trim() ||
                       $product.attr('data-price');

      const imageUrl = $product.find('img').first().attr('src') ||
                      $product.find('img').first().attr('data-src');

      const productUrl = $product.find('a').first().attr('href');

      if (name && priceText) {
        extractedProducts.push({
          name: name.substring(0, 100), // Limit length
          price: priceText,
          imageUrl,
          productUrl
        });
      }
    });

    console.log(`🎯 Successfully extracted ${extractedProducts.length} products:`);
    extractedProducts.slice(0, 5).forEach((product, i) => {
      console.log(`${i + 1}. ${product.name} - ${product.price}`);
    });

  } catch (error) {
    console.error('❌ Puppeteer error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

scrapeWithPuppeteer();