#!/usr/bin/env node

/**
 * Creek JSON Reconstruction Helper
 * Rebuilds the original creeks.json from split state files
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const JSON_DIR = path.join(__dirname, '..', 'MIGRATIONDB', 'json');

async function reconstructCreeksJson() {
  console.log('🔄 Reconstructing creeks.json from state files...');
  
  try {
    // Load manifest
    const manifestPath = path.join(JSON_DIR, 'creeks-split-manifest.json');
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
    
    let allCreeks = [];
    
    // Load each state file
    for (const [stateCode, fileInfo] of Object.entries(manifest.splitFiles)) {
      const filePath = path.join(JSON_DIR, fileInfo.filename);
      const creeksData = JSON.parse(await fs.readFile(filePath, 'utf8'));
      allCreeks = allCreeks.concat(creeksData);
      console.log(`   ✅ Loaded ${creeksData.length} creeks from ${fileInfo.filename}`);
    }
    
    // Write reconstructed file
    const outputPath = path.join(JSON_DIR, 'creeks-reconstructed.json');
    await fs.writeFile(outputPath, JSON.stringify(allCreeks, null, 2), 'utf8');
    
    console.log(`🎉 Reconstructed ${allCreeks.length} total creeks to creeks-reconstructed.json`);
    
  } catch (error) {
    console.error('❌ Error reconstructing creeks.json:', error);
    process.exit(1);
  }
}

reconstructCreeksJson();
