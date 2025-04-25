// Script to convert HSL theme colors to HEX in the database
import { config } from 'dotenv';
import { db } from '../server/db.js';
import { themes } from '../shared/schema.js';
import { eq } from 'drizzle-orm';

config();

// Helper to convert HSL color to Hex color
const hslToHex = (h, s, l) => {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

// Parse HSL string and return hex color
const parseHslToHex = (hslStr) => {
  const match = hslStr.match(/hsl\((\d+(?:\.\d+)?) (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%\)/);
  if (match) {
    const h = parseFloat(match[1]);
    const s = parseFloat(match[2]);
    const l = parseFloat(match[3]);
    return hslToHex(h, s, l);
  }
  return hslStr; // Return original if not HSL
};

// Convert color value to hex if it's HSL
const ensureHexColor = (color) => {
  if (color && typeof color === 'string' && color.startsWith('hsl(')) {
    return parseHslToHex(color);
  }
  return color;
};

// Convert all theme colors from HSL to hex
async function convertThemeColors() {
  try {
    console.log('Fetching themes from database...');
    const allThemes = await db.select().from(themes);
    console.log(`Found ${allThemes.length} themes to process`);

    for (const theme of allThemes) {
      console.log(`Processing theme: ${theme.name} (ID: ${theme.id})`);
      
      // Skip if there are no colors
      if (!theme.colors) {
        console.log(`No colors found for theme ${theme.name}, skipping`);
        continue;
      }
      
      const updatedColors = { ...theme.colors };
      
      // Convert each color value from HSL to hex if needed
      for (const [key, value] of Object.entries(updatedColors)) {
        if (value && typeof value === 'string') {
          const hexColor = ensureHexColor(value);
          updatedColors[key] = hexColor;
          if (hexColor !== value) {
            console.log(`  - Converted ${key}: ${value} → ${hexColor}`);
          }
        }
      }
      
      // Update the theme in the database
      await db.update(themes)
        .set({ colors: updatedColors })
        .where(eq(themes.id, theme.id));
      
      console.log(`Updated theme ${theme.name} with hex colors`);
    }
    
    console.log('All themes have been successfully updated to use hex colors!');
  } catch (error) {
    console.error('Error converting theme colors:', error);
  } finally {
    // Close the database connection
    process.exit(0);
  }
}

// Run the conversion
convertThemeColors();