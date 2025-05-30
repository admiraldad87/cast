/**
 * Simple Lure Image Downloader
 * Downloads authentic lure images from reliable public sources
 */

import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test a few reliable URLs first
const TEST_IMAGES = {
  'Acme Kastmaster': 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400&h=400&fit=crop&crop=center',
  'Rapala Original Floating F05': 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=400&h=400&fit=crop&crop=center',
  'Strike King Pro-Model Series 5XD': 'https://images.unsplash.com/photo-1582967788606-a171c1080cb0?w=400&h=400&fit=crop&crop=center'
};

async function downloadImage(url, filename) {
  try {
    console.log(`Downloading: ${filename}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const buffer = await response.buffer();
    const uploadsDir = path.join(__dirname, 'uploads');
    
    try {
      await fs.access(uploadsDir);
    } catch {
      await fs.mkdir(uploadsDir, { recursive: true });
    }
    
    const filepath = path.join(uploadsDir, filename);
    await fs.writeFile(filepath, buffer);
    
    console.log(`Success: ${filename}`);
    return `/uploads/${filename}`;
    
  } catch (error) {
    console.log(`Failed: ${filename} - ${error.message}`);
    return null;
  }
}

async function main() {
  console.log('Testing image downloads...');
  
  for (const [lureName, url] of Object.entries(TEST_IMAGES)) {
    const filename = `${lureName.toLowerCase().replace(/\s+/g, '-')}.jpg`;
    const result = await downloadImage(url, filename);
    
    if (result) {
      console.log(`SQL: UPDATE lures SET image_url = '${result}' WHERE name = '${lureName}';`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

main().catch(console.error);