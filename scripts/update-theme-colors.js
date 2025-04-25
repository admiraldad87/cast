// This script directly updates each theme color to use hex
// Since there's a limited number of themes, we can update them directly

import { db } from '../server/db.js';
import { themes } from '../shared/schema.js';
import { eq } from 'drizzle-orm';

// Helper function to convert HSL to Hex
function hslToHex(h, s, l) {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

async function updateThemeColors() {
  try {
    console.log('Starting theme color updates...');
    
    // Define the themes with their hex color values
    const themeUpdates = [
      {
        name: 'light',
        colors: {
          background: '#FFFFFF',
          foreground: '#0A0D14',
          primary: '#101828',
          secondary: '#F1F5F9',
          accent: '#E6EEF5',
          card: '#FFFFFF',
          muted: '#F7F8FA'
        }
      },
      {
        name: 'dark',
        colors: {
          background: '#030711',
          foreground: '#E1E6EF',
          primary: '#F8FAFC',
          secondary: '#101828',
          accent: '#1E293B',
          card: '#070D1A',
          muted: '#131D31'
        }
      },
      {
        name: 'ocean',
        colors: {
          background: '#F5FAFD',
          foreground: '#102A3C',
          primary: '#0083C5',
          secondary: '#07ADD8',
          accent: '#E1F5FA',
          card: '#F9FDFF',
          muted: '#EAF5FB'
        }
      },
      {
        name: 'forest',
        colors: {
          background: '#F5FBF5',
          foreground: '#0D2912',
          primary: '#1A8039',
          secondary: '#4CAA32',
          accent: '#E3F7E6',
          card: '#F9FDF9',
          muted: '#EEF6EE'
        }
      },
      {
        name: 'sunset',
        colors: {
          background: '#FBF7F5',
          foreground: '#2A1304',
          primary: '#C73B1E',
          secondary: '#F1A00A',
          accent: '#FDEEE3',
          card: '#FDFAF9',
          muted: '#F6EFE9'
        }
      },
      {
        name: 'midnight',
        colors: {
          background: '#13101B',
          foreground: '#E6DFF0',
          primary: '#9E7DE1',
          secondary: '#BF40BF',
          accent: '#2E1F47',
          card: '#1D172B',
          muted: '#28213A'
        }
      },
      {
        name: 'purple',
        colors: {
          background: '#F9F5FB',
          foreground: '#2A1138',
          primary: '#B21CAD',
          secondary: '#D458CC',
          accent: '#F3E5F9',
          card: '#FCF9FD',
          muted: '#F4EDF6'
        }
      },
      {
        name: 'mint',
        colors: {
          background: '#F5FBF9',
          foreground: '#0F2A23',
          primary: '#17AD74',
          secondary: '#25BAB9',
          accent: '#E3F7F1',
          card: '#F9FDFC',
          muted: '#EEF6F3'
        }
      },
      {
        name: 'coffee',
        colors: {
          background: '#F9F7F5',
          foreground: '#241A11',
          primary: '#8D4925',
          secondary: '#B37B3F',
          accent: '#F5EFE7',
          card: '#FCFBF9',
          muted: '#F5F3F0'
        }
      },
      {
        name: 'coral',
        colors: {
          background: '#F9F5F5',
          foreground: '#2A1311',
          primary: '#E6404F',
          secondary: '#F47B37',
          accent: '#FBEDE9',
          card: '#FCF9F8',
          muted: '#F5EFEE'
        }
      },
      {
        name: 'original',
        colors: {
          background: '#FFFFFF',
          foreground: '#0A0D14',
          primary: '#4B9395',
          secondary: '#E3EEEF',
          accent: '#F1F7F7',
          card: '#FFFFFF',
          muted: '#F5F7F9'
        }
      }
    ];
    
    // Update each theme in the database
    for (const themeUpdate of themeUpdates) {
      console.log(`Updating theme: ${themeUpdate.name}`);
      
      // Get existing theme from database
      const [existingTheme] = await db.select()
        .from(themes)
        .where(eq(themes.name, themeUpdate.name));
      
      if (existingTheme) {
        // Update theme with hex colors
        await db.update(themes)
          .set({ colors: themeUpdate.colors })
          .where(eq(themes.id, existingTheme.id));
        
        console.log(`Updated theme: ${themeUpdate.name} (ID: ${existingTheme.id})`);
      } else {
        console.log(`Theme not found: ${themeUpdate.name}`);
      }
    }
    
    console.log('Theme color updates completed successfully!');
  } catch (error) {
    console.error('Error updating theme colors:', error);
  } finally {
    console.log('Theme update process complete.');
    process.exit(0);
  }
}

updateThemeColors();