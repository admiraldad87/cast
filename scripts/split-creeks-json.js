#!/usr/bin/env node

/**
 * Creek JSON Splitter for OurCasts
 * 
 * Splits the large 12MB creeks.json file into smaller state-based files
 * to reduce memory pressure during deployment and improve data organization.
 * 
 * Output files:
 * - creeks-ohio.json (OH)
 * - creeks-indiana.json (IN) 
 * - creeks-kentucky.json (KY)
 * - creeks-tennessee.json (TN)
 * - creeks-pennsylvania.json (PA)
 * - creeks-other.json (any other states)
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONDB_DIR = path.join(__dirname, '..', 'MIGRATIONDB');
const JSON_DIR = path.join(MIGRATIONDB_DIR, 'json');

// State mapping for creek organization
const STATE_MAPPING = {
  'OH': 'ohio',
  'IN': 'indiana', 
  'KY': 'kentucky',
  'TN': 'tennessee',
  'PA': 'pennsylvania'
};

async function splitCreeksJson() {
  console.log('🚀 Starting creek JSON splitting process...');
  
  try {
    // Step 1: Load the original creeks.json
    console.log('📖 Loading original creeks.json file...');
    const creeksPath = path.join(JSON_DIR, 'creeks.json');
    const creeksData = await fs.readFile(creeksPath, 'utf8');
    const creeks = JSON.parse(creeksData);
    
    console.log(`✅ Loaded ${creeks.length} creek records (${Math.round(creeksData.length / 1024 / 1024 * 10) / 10}MB)`);
    
    // Step 2: Load counties to get state information
    console.log('📖 Loading counties for state mapping...');
    const countiesPath = path.join(JSON_DIR, 'counties.json');
    const countiesData = await fs.readFile(countiesPath, 'utf8');
    const counties = JSON.parse(countiesData);
    
    // Create county_id to state code mapping
    const countyStateMap = {};
    counties.forEach(county => {
      countyStateMap[county.id] = county.state_code;
    });
    
    console.log(`✅ Loaded ${counties.length} counties for state mapping`);
    
    // Step 3: Group creeks by state
    console.log('🗂️  Grouping creeks by state...');
    const creeksByState = {};
    
    // Initialize state groups
    Object.keys(STATE_MAPPING).forEach(stateCode => {
      creeksByState[stateCode] = [];
    });
    creeksByState['OTHER'] = [];
    
    // Group creeks by state based on county
    creeks.forEach(creek => {
      const stateCode = countyStateMap[creek.county_id];
      if (stateCode && creeksByState[stateCode]) {
        creeksByState[stateCode].push(creek);
      } else {
        creeksByState['OTHER'].push(creek);
      }
    });
    
    // Step 4: Display grouping statistics
    console.log('\n📊 Creek distribution by state:');
    Object.keys(STATE_MAPPING).forEach(stateCode => {
      const stateName = STATE_MAPPING[stateCode];
      const count = creeksByState[stateCode].length;
      console.log(`   ${stateCode} (${stateName}): ${count} creeks`);
    });
    console.log(`   OTHER (unknown states): ${creeksByState['OTHER'].length} creeks`);
    
    // Step 5: Create state-specific JSON files
    console.log('\n💾 Creating state-specific JSON files...');
    
    for (const [stateCode, creekList] of Object.entries(creeksByState)) {
      if (creekList.length === 0) continue;
      
      const fileName = stateCode === 'OTHER' 
        ? 'creeks-other.json'
        : `creeks-${STATE_MAPPING[stateCode]}.json`;
      
      const filePath = path.join(JSON_DIR, fileName);
      const jsonContent = JSON.stringify(creekList, null, 2);
      
      await fs.writeFile(filePath, jsonContent, 'utf8');
      
      const fileSizeMB = Math.round(jsonContent.length / 1024 / 1024 * 10) / 10;
      console.log(`   ✅ Created ${fileName} (${creekList.length} creeks, ${fileSizeMB}MB)`);
    }
    
    // Step 6: Create index file for easy reconstruction
    console.log('\n📋 Creating creek index manifest...');
    const manifest = {
      created: new Date().toISOString(),
      originalFile: 'creeks.json',
      originalSize: `${Math.round(creeksData.length / 1024 / 1024 * 10) / 10}MB`,
      totalCreeks: creeks.length,
      splitFiles: {},
      instructions: {
        deployment: "Use individual state files during deployment to reduce memory usage",
        reconstruction: "Use creek-reconstruction-helper.js to rebuild original file if needed",
        usage: "Load state-specific files based on geographic filtering needs"
      }
    };
    
    Object.keys(STATE_MAPPING).forEach(stateCode => {
      if (creeksByState[stateCode].length > 0) {
        const fileName = `creeks-${STATE_MAPPING[stateCode]}.json`;
        manifest.splitFiles[stateCode] = {
          filename: fileName,
          creekCount: creeksByState[stateCode].length,
          stateName: STATE_MAPPING[stateCode]
        };
      }
    });
    
    if (creeksByState['OTHER'].length > 0) {
      manifest.splitFiles['OTHER'] = {
        filename: 'creeks-other.json',
        creekCount: creeksByState['OTHER'].length,
        stateName: 'Other/Unknown'
      };
    }
    
    const manifestPath = path.join(JSON_DIR, 'creeks-split-manifest.json');
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    console.log('   ✅ Created creeks-split-manifest.json');
    
    // Step 7: Create reconstruction helper script
    console.log('\n🔧 Creating reconstruction helper script...');
    const reconstructionScript = `#!/usr/bin/env node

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
      console.log(\`   ✅ Loaded \${creeksData.length} creeks from \${fileInfo.filename}\`);
    }
    
    // Write reconstructed file
    const outputPath = path.join(JSON_DIR, 'creeks-reconstructed.json');
    await fs.writeFile(outputPath, JSON.stringify(allCreeks, null, 2), 'utf8');
    
    console.log(\`🎉 Reconstructed \${allCreeks.length} total creeks to creeks-reconstructed.json\`);
    
  } catch (error) {
    console.error('❌ Error reconstructing creeks.json:', error);
    process.exit(1);
  }
}

reconstructCreeksJson();
`;
    
    const reconstructPath = path.join(__dirname, 'creek-reconstruction-helper.js');
    await fs.writeFile(reconstructPath, reconstructionScript, 'utf8');
    console.log('   ✅ Created creek-reconstruction-helper.js');
    
    // Step 8: Summary
    console.log('\n🎉 Creek JSON splitting completed successfully!');
    console.log('\n📂 Files created:');
    Object.keys(STATE_MAPPING).forEach(stateCode => {
      if (creeksByState[stateCode].length > 0) {
        console.log(`   📄 MIGRATIONDB/json/creeks-${STATE_MAPPING[stateCode]}.json`);
      }
    });
    if (creeksByState['OTHER'].length > 0) {
      console.log('   📄 MIGRATIONDB/json/creeks-other.json');
    }
    console.log('   📄 MIGRATIONDB/json/creeks-split-manifest.json');
    console.log('   📄 scripts/creek-reconstruction-helper.js');
    
    console.log('\n💡 Benefits:');
    console.log('   🧠 Reduced memory usage during deployment');
    console.log('   ⚡ Faster state-specific creek loading');
    console.log('   🗂️  Better data organization by geography');
    console.log('   🔄 Easy reconstruction when needed');
    
  } catch (error) {
    console.error('❌ Error splitting creeks JSON:', error);
    process.exit(1);
  }
}

// Run the splitter
splitCreeksJson();