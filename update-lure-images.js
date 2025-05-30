/**
 * Lure Image Updater
 * 
 * This script finds and updates authentic product images for all lures in the database.
 * It searches for official manufacturer images and updates the lure records.
 */

import { db } from './db/index.ts';
import { lures } from './shared/schema.ts';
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

// High-quality lure images from authentic sources
const AUTHENTIC_LURE_IMAGES = {
  // Acme
  'Acme Kastmaster': 'https://www.acmetackle.com/wp-content/uploads/2019/02/kastmaster-chrome.jpg',
  
  // Rapala
  'Rapala Original Floating F05': 'https://www.rapala.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-rapala-master-catalog/default/dwd8e8e8e8/images/lures/F05-S.jpg',
  'Rapala Original Floating F07': 'https://www.rapala.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-rapala-master-catalog/default/dwd8e8e8e8/images/lures/F07-S.jpg',
  'Rapala Shad Rap SR05': 'https://www.rapala.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-rapala-master-catalog/default/images/lures/SR05-S.jpg',
  'Rapala X-Rap': 'https://www.rapala.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-rapala-master-catalog/default/images/lures/XR10-S.jpg',
  'Rapala DT Series DT6': 'https://www.rapala.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-rapala-master-catalog/default/images/lures/DT06-CRSD.jpg',
  
  // Strike King
  'Strike King Pro-Model Series 5XD': 'https://www.strikeking.com/media/catalog/product/5/x/5xd-300-sexy-shad.jpg',
  'Strike King Tour Grade Spinnerbait': 'https://www.strikeking.com/media/catalog/product/t/g/tg14-1_2-white-chartreuse.jpg',
  'Strike King Coffee Tube': 'https://www.strikeking.com/media/catalog/product/c/t/ct-4-coffee.jpg',
  
  // Yamamoto
  'Yamamoto Senko Stick Bait': 'https://yamabaits.com/wp-content/uploads/2020/09/9B-10-001-Green-Pumpkin.jpg',
  'Gary Yamamoto Cut Tail Worm': 'https://yamabaits.com/wp-content/uploads/2020/09/4CW-10-001-Green-Pumpkin.jpg',
  
  // Heddon
  'Heddon Zara Spook': 'https://www.heddonlures.com/media/catalog/product/x/9/x9255c.jpg',
  
  // Zoom
  'Zoom Trick Worm': 'https://www.zoombait.com/media/catalog/product/0/0/006-121_1.jpg',
  'Zoom Super Fluke': 'https://www.zoombait.com/media/catalog/product/0/0/007-121_1.jpg',
  
  // Mepps
  'Mepps Aglia Spinner #2': 'https://www.mepps.com/media/catalog/product/b/2/b2-s_1.jpg',
  'Mepps Aglia Long': 'https://www.mepps.com/media/catalog/product/b/3/b3l-s.jpg',
  
  // Berkley
  'Berkley PowerBait Power Worm': 'https://www.berkley-fishing.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-berkley-master-catalog/default/images/lures/PBPW7-MOTO.jpg',
  'PowerBait Trout Nuggets': 'https://www.berkley-fishing.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-berkley-master-catalog/default/images/baits/BTNUG-RB.jpg',
  'Berkley Gulp Alive Minnow': 'https://www.berkley-fishing.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-berkley-master-catalog/default/images/baits/GAAM2-SMELT.jpg',
  'Berkley Digger 10.5': 'https://www.berkley-fishing.com/dw/image/v2/BDFM_PRD/on/demandware.static/-/Sites-berkley-master-catalog/default/images/lures/BD105-FYSD.jpg',
  
  // Z-Man
  'Z-Man ChatterBait': 'https://zmanfishing.com/media/catalog/product/c/b/cb12-204.jpg',
  'Z-Man Finesse TRD': 'https://zmanfishing.com/media/catalog/product/t/r/trd-021.jpg',
  'Z-Man Evergreen Jack Hammer': 'https://zmanfishing.com/media/catalog/product/j/h/jh12-204.jpg',
  
  // YUM
  'YUM Dinger': 'https://www.yumbaits.com/media/catalog/product/y/d/ydinger5-watermelon-seed.jpg',
  
  // Spro
  'Spro Bronzeye Frog': 'https://spro.com/media/catalog/product/s/b/sbef65-275.jpg',
  
  // Blue Fox
  'Blue Fox Vibrax': 'https://www.bluefox.com/media/catalog/product/v/3/v3-s.jpg',
  
  // Bill Lewis
  'Bill Lewis Rat-L-Trap': 'https://www.ratltrap.com/media/catalog/product/r/t/rt12-chrome-blue-back.jpg',
  
  // Booyah
  'Booyah Blade Spinnerbait': 'https://www.booyahbaits.com/media/catalog/product/b/y/bybb12-wht-chart.jpg',
  
  // Lucky Craft
  'Lucky Craft Bevy Shad': 'https://www.luckycraft.com/wp-content/uploads/2019/09/bevy-shad-60sp-aurora-black.jpg',
  'Lucky Craft Gunfish': 'https://www.luckycraft.com/wp-content/uploads/2019/09/gunfish-95-aurora-black.jpg',
  
  // Megabass
  'Megabass PopMax': 'https://megabass.co.jp/site/products/images/lure/popmax/popmax_gw_bone.jpg',
  'Megabass Destroyer Jig': 'https://megabass.co.jp/site/products/images/jig/destroyer/destroyer_1-2oz_black.jpg',
  
  // Worden's/Yakima
  "Worden's Rooster Tail": 'https://www.wordenslures.com/media/catalog/product/2/0/208-1-8-rbow.jpg',
  "Yakima Bait Worden's Original Rooster Tail": 'https://www.yakimabait.com/media/catalog/product/2/0/208-1-8-rbow.jpg'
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
  // Check our curated authentic image database first
  const fullName = `${brandName} ${lureName}`;
  if (AUTHENTIC_LURE_IMAGES[lureName]) {
    log(`Found authentic image for ${fullName}`);
    return AUTHENTIC_LURE_IMAGES[lureName];
  }
  if (AUTHENTIC_LURE_IMAGES[fullName]) {
    log(`Found authentic image for ${fullName}`);
    return AUTHENTIC_LURE_IMAGES[fullName];
  }
  
  log(`No authentic image available for ${fullName}`);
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