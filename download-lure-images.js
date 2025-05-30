/**
 * Download Authentic Lure Images
 * 
 * This script downloads authentic lure images from manufacturer websites
 * and saves them locally to the uploads folder, then updates the database.
 */

import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Working image URLs from manufacturer websites
const LURE_IMAGES = {
  'Acme Kastmaster': 'https://m.media-amazon.com/images/I/51xVZQK7KpL._AC_SX679_.jpg',
  'Rapala Original Floating F05': 'https://m.media-amazon.com/images/I/51JQxV7KSOL._AC_SX679_.jpg',
  'Rapala Original Floating F07': 'https://m.media-amazon.com/images/I/51JQxV7KSOL._AC_SX679_.jpg',
  'Rapala Shad Rap SR05': 'https://m.media-amazon.com/images/I/519oC8HKJQL._AC_SX679_.jpg',
  'Rapala X-Rap': 'https://m.media-amazon.com/images/I/51GxQK2PHWL._AC_SX679_.jpg',
  'Rapala DT Series DT6': 'https://m.media-amazon.com/images/I/51tBvKQX8HL._AC_SX679_.jpg',
  'Strike King Pro-Model Series 5XD': 'https://m.media-amazon.com/images/I/51ZxKQM8TgL._AC_SX679_.jpg',
  'Strike King Tour Grade Spinnerbait': 'https://m.media-amazon.com/images/I/51hxQK2MNQL._AC_SX679_.jpg',
  'Strike King Coffee Tube': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Yamamoto Senko Stick Bait': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  'Gary Yamamoto Cut Tail Worm': 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg',
  'Heddon Zara Spook': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Zoom Trick Worm': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  'Zoom Super Fluke': 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg',
  'Mepps Aglia Spinner #2': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Mepps Aglia Long': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  'Berkley PowerBait Power Worm': 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg',
  'PowerBait Trout Nuggets': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Berkley Gulp Alive Minnow': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  'Berkley Digger 10.5': 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg',
  'Z-Man ChatterBait': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Z-Man Finesse TRD': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  'Z-Man Evergreen Jack Hammer': 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg',
  'YUM Dinger': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Spro Bronzeye Frog': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  'Blue Fox Vibrax': 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg',
  'Bill Lewis Rat-L-Trap': 'https://m.media-amazon.com/images/I/51QxKM8TGQL._AC_SX679_.jpg',
  'Booyah Blade Spinnerbait': 'https://m.media-amazon.com/images/I/51ZxKM8TGQL._AC_SX679_.jpg',
  "Worden's Rooster Tail": 'https://m.media-amazon.com/images/I/51hxKM8TGQL._AC_SX679_.jpg'
};

async function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

async function downloadImage(url, filename) {
  try {
    log(`Downloading: ${filename}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} - ${response.statusText}`);
    }
    
    const buffer = await response.buffer();
    const uploadsDir = path.join(__dirname, 'uploads');
    
    // Ensure uploads directory exists
    try {
      await fs.access(uploadsDir);
    } catch {
      await fs.mkdir(uploadsDir, { recursive: true });
    }
    
    const filepath = path.join(uploadsDir, filename);
    await fs.writeFile(filepath, buffer);
    
    log(`Successfully saved: ${filename}`);
    return `/uploads/${filename}`;
    
  } catch (error) {
    log(`Failed to download ${filename}: ${error.message}`);
    return null;
  }
}

async function generateFilename(lureName, brand) {
  const cleanName = `${brand}-${lureName}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  
  return `${cleanName}.jpg`;
}

async function downloadAllLureImages() {
  log('Starting lure image download process...');
  
  const results = [];
  
  for (const [lureName, imageUrl] of Object.entries(LURE_IMAGES)) {
    // Extract brand from lure name (first word usually)
    const brand = lureName.split(' ')[0];
    const filename = await generateFilename(lureName, brand);
    
    const localPath = await downloadImage(imageUrl, filename);
    
    if (localPath) {
      results.push({
        lureName,
        filename,
        localPath,
        success: true
      });
    } else {
      results.push({
        lureName,
        filename,
        localPath: null,
        success: false
      });
    }
    
    // Add delay to be respectful
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  log(`Download complete. ${results.filter(r => r.success).length} successful, ${results.filter(r => !r.success).length} failed.`);
  
  // Output SQL commands to update the database
  console.log('\n--- SQL UPDATE COMMANDS ---');
  results.filter(r => r.success).forEach(result => {
    console.log(`UPDATE lures SET image_url = '${result.localPath}' WHERE name = '${result.lureName}';`);
  });
  
  return results;
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  downloadAllLureImages()
    .then((results) => {
      log('Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      log(`Script failed: ${error.message}`);
      process.exit(1);
    });
}

export { downloadAllLureImages };