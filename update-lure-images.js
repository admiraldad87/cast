/**
 * Lure Image Updater
 * 
 * This script finds and updates authentic product images for all lures in the database.
 * It searches for official manufacturer images and updates the lure records.
 */

import { db } from './db/index.js';
import { lures } from './shared/schema.js';
import { eq } from 'drizzle-orm';
import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure your image search API here
const IMAGE_SEARCH_CONFIG = {
  // Add your Google Custom Search API key here
  googleApiKey: process.env.GOOGLE_SEARCH_API_KEY,
  googleCxId: process.env.GOOGLE_SEARCH_CX_ID,
  
  // Alternative: Bing Image Search API
  bingApiKey: process.env.BING_SEARCH_API_KEY,
  
  // Or use manufacturer direct URLs (more reliable)
  useManufacturerSites: true
};

// Known manufacturer image patterns
const MANUFACTURER_PATTERNS = {
  'Rapala': 'https://www.rapala.com/products/',
  'Strike King': 'https://www.strikeking.com/products/',
  'Yamamoto': 'https://yamabaits.com/products/',
  'Lucky Craft': 'https://luckycraft.co.jp/products/',
  'Megabass': 'https://megabass.co.jp/products/',
  'Berkley': 'https://www.berkley-fishing.com/products/',
  'Zoom': 'https://www.zoombait.com/products/',
  'Z-Man': 'https://zmanfishing.com/products/',
  'Mepps': 'https://www.mepps.com/products/',
  'Heddon': 'https://www.heddonlures.com/products/',
  'Storm': 'https://www.stormlures.com/products/'
};

async function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

async function searchLureImage(lureName, brandName) {
  const searchQuery = `${brandName} ${lureName} fishing lure`;
  
  try {
    if (IMAGE_SEARCH_CONFIG.googleApiKey && IMAGE_SEARCH_CONFIG.googleCxId) {
      return await searchGoogleImages(searchQuery);
    } else if (IMAGE_SEARCH_CONFIG.bingApiKey) {
      return await searchBingImages(searchQuery);
    } else if (IMAGE_SEARCH_CONFIG.useManufacturerSites) {
      return await searchManufacturerSite(lureName, brandName);
    } else {
      throw new Error('No image search service configured');
    }
  } catch (error) {
    log(`Error searching for ${lureName}: ${error.message}`);
    return null;
  }
}

async function searchGoogleImages(query) {
  const url = `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(query)}&cx=${IMAGE_SEARCH_CONFIG.googleCxId}&key=${IMAGE_SEARCH_CONFIG.googleApiKey}&searchType=image&imgType=photo&imgSize=medium&num=5`;
  
  const response = await fetch(url);
  const data = await response.json();
  
  if (data.items && data.items.length > 0) {
    // Return the first high-quality image
    const item = data.items.find(item => 
      item.link.includes('.jpg') || 
      item.link.includes('.jpeg') || 
      item.link.includes('.png')
    );
    return item ? item.link : null;
  }
  
  return null;
}

async function searchBingImages(query) {
  const url = `https://api.cognitive.microsoft.com/bing/v7.0/images/search?q=${encodeURIComponent(query)}&count=5&imageType=Photo&size=Medium`;
  
  const response = await fetch(url, {
    headers: {
      'Ocp-Apim-Subscription-Key': IMAGE_SEARCH_CONFIG.bingApiKey
    }
  });
  
  const data = await response.json();
  
  if (data.value && data.value.length > 0) {
    return data.value[0].contentUrl;
  }
  
  return null;
}

async function searchManufacturerSite(lureName, brandName) {
  // This would need to be implemented with specific scraping logic for each manufacturer
  // For now, return a placeholder that indicates manual intervention needed
  log(`Manual image search needed for ${brandName} ${lureName}`);
  return null;
}

async function downloadAndSaveImage(imageUrl, lureName, brandName) {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const buffer = await response.buffer();
    const ext = path.extname(new URL(imageUrl).pathname) || '.jpg';
    const filename = `${brandName.toLowerCase().replace(/\s+/g, '-')}-${lureName.toLowerCase().replace(/\s+/g, '-')}${ext}`;
    const filepath = path.join(__dirname, 'uploads', filename);
    
    await fs.writeFile(filepath, buffer);
    log(`Downloaded image for ${brandName} ${lureName}: ${filename}`);
    
    return `/uploads/${filename}`;
  } catch (error) {
    log(`Failed to download image for ${brandName} ${lureName}: ${error.message}`);
    return null;
  }
}

async function updateLureImage(lureId, imageUrl) {
  try {
    await db.update(lures)
      .set({ image_url: imageUrl, updated_at: new Date() })
      .where(eq(lures.id, lureId));
    
    log(`Updated lure ${lureId} with new image: ${imageUrl}`);
    return true;
  } catch (error) {
    log(`Failed to update lure ${lureId}: ${error.message}`);
    return false;
  }
}

async function updateAllLureImages() {
  try {
    log('Starting lure image update process...');
    
    // Get all active lures
    const allLures = await db.query.lures.findMany({
      where: eq(lures.is_active, true),
      columns: {
        id: true,
        name: true,
        brand: true,
        image_url: true
      }
    });
    
    log(`Found ${allLures.length} lures to process`);
    
    let updatedCount = 0;
    let skippedCount = 0;
    
    for (const lure of allLures) {
      // Skip if already has a non-placeholder image
      if (lure.image_url && !lure.image_url.includes('placeholder')) {
        log(`Skipping ${lure.brand} ${lure.name} - already has image`);
        skippedCount++;
        continue;
      }
      
      log(`Processing: ${lure.brand} ${lure.name}`);
      
      // Search for image
      const imageUrl = await searchLureImage(lure.name, lure.brand);
      
      if (imageUrl) {
        // Download and save the image
        const localImagePath = await downloadAndSaveImage(imageUrl, lure.name, lure.brand);
        
        if (localImagePath) {
          // Update the database
          const success = await updateLureImage(lure.id, localImagePath);
          if (success) {
            updatedCount++;
          }
        }
      } else {
        log(`No image found for ${lure.brand} ${lure.name}`);
      }
      
      // Add delay to be respectful to APIs
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    log(`Image update complete: ${updatedCount} updated, ${skippedCount} skipped`);
    
  } catch (error) {
    log(`Error in update process: ${error.message}`);
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  updateAllLureImages()
    .then(() => {
      log('Script completed');
      process.exit(0);
    })
    .catch((error) => {
      log(`Script failed: ${error.message}`);
      process.exit(1);
    });
}

export { updateAllLureImages, searchLureImage, updateLureImage };