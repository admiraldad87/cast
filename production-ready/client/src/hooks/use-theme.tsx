import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

export type ThemeType = 'light' | 'dark' | 'ocean' | 'forest' | 'sunset' | 'midnight' | 'purple' | 'mint' | 'coffee' | 'coral' | 'original' | string;

export type ThemeColorMap = {
  [key in ThemeType]?: ThemeColors;
};

export const themeColors: ThemeColorMap = {
  // Original teal theme
  original: {
    background: '#F5FCFD',
    foreground: '#0A3436',
    primary: '#63D0D4',
    secondary: '#D6FEFF',
    accent: '#E8F9FA',
    card: '#FFFFFF',
    muted: '#F0F8F9'
  },

  // Light teal theme - white background with teal accents
  light: { 
    background: '#FFFFFF', 
    foreground: '#0A3436', 
    primary: '#63D0D4',
    secondary: '#D6FEFF',
    accent: '#E8F9FA',
    card: '#FFFFFF',
    muted: '#F5FBFC'
  },

  // Dark teal theme - black background with teal elements
  dark: { 
    background: '#0A1718', 
    foreground: '#E6F5F5', 
    primary: '#63D0D4',
    secondary: '#144548',
    accent: '#1A3536',
    card: '#0F2223',
    muted: '#152A2B'
  },

  // Ocean Blue theme
  ocean: { 
    background: '#F5F9FC', 
    foreground: '#0A1727', 
    primary: '#003E78',
    secondary: '#0AA3CF',
    accent: '#E3EEF7',
    card: '#FFFFFF',
    muted: '#EDF3F8'
  },

  // Forest Green theme
  forest: { 
    background: '#F5FAF7', 
    foreground: '#0A2716', 
    primary: '#003B1B',
    secondary: '#288654',
    accent: '#E3F1E8',
    card: '#FFFFFF',
    muted: '#EDF6F1'
  },

  // Sunset theme with warm oranges
  sunset: { 
    background: '#FDF8F5', 
    foreground: '#271309', 
    primary: '#DE9C10',
    secondary: '#EC7E39',
    accent: '#FAF0E3',
    card: '#FFFFFF',
    muted: '#F8F2EC'
  },

  // Midnight Purple theme
  midnight: { 
    background: '#13101B', 
    foreground: '#E6DFF0', 
    primary: '#541B54',
    secondary: '#9E40BF',
    accent: '#1D1428',
    card: '#1D172B',
    muted: '#28213A'
  },

  // Rich Purple theme
  purple: { 
    background: '#F9F5FB', 
    foreground: '#2A1138', 
    primary: '#6B4AD4',
    secondary: '#A366E8',
    accent: '#F3E5F9',
    card: '#FFFFFF',
    muted: '#F4EDF6'
  },

  // Mint theme with fresh greens
  mint: { 
    background: '#F5FCF8', 
    foreground: '#0A271A', 
    primary: '#17AD74',
    secondary: '#8FC9A3',
    accent: '#E3F7EE',
    card: '#FFFFFF',
    muted: '#EEFAF3'
  },

  // Coffee Brown theme
  coffee: { 
    background: '#FAF7F5', 
    foreground: '#271A0E', 
    primary: '#66402B',
    secondary: '#A16D4E',
    accent: '#F5EDE7',
    card: '#FFFFFF',
    muted: '#F5F0EB'
  },

  // Vibrant Coral theme
  coral: { 
    background: '#FDF7F7', 
    foreground: '#270F0E', 
    primary: '#F26A66',
    secondary: '#FB9062',
    accent: '#FDEDEC',
    card: '#FFFFFF',
    muted: '#FAF1F0'
  }
};

const ThemeContext = createContext<{
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
}>({
  theme: 'original',
  setTheme: () => {},
});

// Type defining what a theme looks like
export type ThemeColors = {
  background: string;
  foreground: string;
  primary: string;
  secondary: string;
  accent: string;
  card: string;
  muted: string;
  [key: string]: string;
};

// Type for custom CSS per device
export type CustomCSS = {
  desktop?: string;
  tablet?: string;
  mobile?: string;
};

// Type for database theme data
export type ThemeData = {
  id: number;
  name: string;
  displayName: string;
  isDefault: boolean;
  isActive: boolean;
  colorScheme: 'light' | 'dark';
  colors: ThemeColors;
  headerColors?: ThemeColors;
  sidebarColors?: ThemeColors;
  navMenuColors?: ThemeColors;
  creekContainerColors?: ThemeColors;
  iconColors?: ThemeColors;
  buttonColors?: ThemeColors;
  cardColors?: ThemeColors;
  avatarColors?: ThemeColors;
  backgroundElementColors?: ThemeColors;
  cssDesktop?: string;
  cssTablet?: string;
  cssMobile?: string;
};

// Helper to convert HSL color to Hex color
const hslToHex = (h: number, s: number, l: number): string => {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

// Parse HSL string and return hex color
const parseHslToHex = (hslStr: string): string => {
  const match = hslStr.match(/hsl\((\d+(?:\.\d+)?) (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%\)/);
  if (match) {
    const h = parseFloat(match[1]);
    const s = parseFloat(match[2]);
    const l = parseFloat(match[3]);
    return hslToHex(h, s, l);
  }
  return hslStr; // Return original if not HSL
};

// Convert color value to hex if it's not already in hex format
const ensureHexColor = (color: string): string => {
  if (!color) return '#000000'; // Default to black if no color provided
  
  // If already in hex format, return as is
  if (color.startsWith('#')) {
    return color;
  }
  
  // If it's an HSL color
  if (color.startsWith('hsl(')) {
    return parseHslToHex(color);
  }
  
  // If it's an RGB color, convert to hex
  if (color.startsWith('rgb')) {
    try {
      // Extract RGB values using regex
      const rgbMatch = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
      if (rgbMatch) {
        const r = parseInt(rgbMatch[1]);
        const g = parseInt(rgbMatch[2]);
        const b = parseInt(rgbMatch[3]);
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
      }
    } catch (e) {
      console.error('RGB conversion failed:', e);
    }
  }
  
  // For other formats or if conversion fails, try using browser
  try {
    const tempEl = document.createElement('div');
    tempEl.style.color = color;
    document.body.appendChild(tempEl);
    const computedColor = getComputedStyle(tempEl).color;
    document.body.removeChild(tempEl);
    
    // If computed color is RGB, convert it to hex
    const rgbMatch = computedColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (rgbMatch) {
      const r = parseInt(rgbMatch[1]);
      const g = parseInt(rgbMatch[2]);
      const b = parseInt(rgbMatch[3]);
      return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    
    // If we got here, return computed color as is
    return computedColor;
  } catch (e) {
    console.error('Color conversion failed:', e);
    return color; // Return original if conversion fails
  }
};

// Helper to convert hex colors to RGB format for CSS variables
const hexToRgb = (hex: string) => {
  // Handle null or undefined
  if (!hex) return '0 0 0';
  
  // First ensure the color is in hex format
  hex = ensureHexColor(hex);
  
  try {
    // Remove # if present
    hex = hex.replace(/^#/, '');
    
    // Convert 3-digit hex to 6-digits
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    
    // Convert hex to RGB values
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    // Check if we have valid RGB values
    if (isNaN(r) || isNaN(g) || isNaN(b)) {
      console.error('Invalid hex color conversion:', hex);
      return '0 0 0';
    }
    
    return `${r} ${g} ${b}`;
  } catch (error) {
    console.error('Error converting hex to RGB:', hex, error);
    return '0 0 0';
  }
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Get all themes from the database
  const { data: dbThemes, isLoading } = useQuery({
    queryKey: ['/api/themes'],
    queryFn: async () => {
      try {
        const response = await axios.get('/api/themes');
        return response.data;
      } catch (error) {
        console.error('Failed to fetch themes:', error);
        return [];
      }
    }
  });

  const [theme, setTheme] = useState<ThemeType>(() => {
    const stored = localStorage.getItem('theme');
    return (stored as ThemeType) || 'original';
  });

  // Get the default theme name from database or use 'original' as fallback
  const getDefaultTheme = (): ThemeType => {
    if (dbThemes && dbThemes.length > 0) {
      const defaultTheme = dbThemes.find((t: ThemeData) => t.isDefault);
      if (defaultTheme) return defaultTheme.name as ThemeType;
    }
    return 'original';
  };
  
  // Initialize theme from database when themes are loaded
  useEffect(() => {
    if (isLoading) return;
    
    // Only set default if there's no stored theme or if we're forcing reset
    const stored = localStorage.getItem('theme');
    if (!stored) {
      const defaultTheme = getDefaultTheme();
      console.log('Setting default theme from database:', defaultTheme);
      setTheme(defaultTheme);
    }
  }, [dbThemes, isLoading]);

  // Combined themes from built-in and database
  const getAllThemeNames = (): ThemeType[] => {
    const builtInThemes: ThemeType[] = ['light', 'dark', 'ocean', 'forest', 'sunset', 'midnight', 'purple', 'mint', 'coffee', 'coral', 'original'];

    if (dbThemes && dbThemes.length > 0) {
      const dbThemeNames = dbThemes.map((t: ThemeData) => t.name as ThemeType);
      // Return unique theme names (no duplicates)
      const allThemes = [...builtInThemes];
      dbThemeNames.forEach((name: ThemeType) => {
        if (!allThemes.includes(name)) {
          allThemes.push(name);
        }
      });
      return allThemes;
    }

    return builtInThemes;
  };

  // Function to get theme colors (prioritizing database values over hardcoded)
  const getThemeColors = (themeName: ThemeType): ThemeColors | undefined => {
    // First check database themes - database has priority
    if (dbThemes && dbThemes.length > 0) {
      const dbTheme = dbThemes.find((t: ThemeData) => t.name === themeName);
      if (dbTheme) return dbTheme.colors;
    }

    // Then check built-in themes as fallback
    if (themeColors[themeName]) {
      return themeColors[themeName];
    }

    // Fallback to original theme if not found
    return themeColors.original;
  };
  
  // Function to get header-specific colors for a theme
  const getHeaderColors = (themeName: ThemeType): ThemeColors | undefined => {
    // Check database themes first
    if (dbThemes && dbThemes.length > 0) {
      const dbTheme = dbThemes.find((t: ThemeData) => t.name === themeName);
      if (dbTheme && dbTheme.headerColors) {
        return dbTheme.headerColors;
      }
    }
    
    // If no header-specific colors, return null
    return undefined;
  };
  
  // Function to get sidebar-specific colors for a theme
  const getSidebarColors = (themeName: ThemeType): ThemeColors | undefined => {
    // Check database themes first
    if (dbThemes && dbThemes.length > 0) {
      const dbTheme = dbThemes.find((t: ThemeData) => t.name === themeName);
      if (dbTheme && dbTheme.sidebarColors) {
        return dbTheme.sidebarColors;
      }
    }
    
    // If no sidebar-specific colors, return null
    return undefined;
  };

  // Get custom CSS for the current theme
  const getCustomCSS = (themeName: ThemeType): CustomCSS => {
    if (dbThemes && dbThemes.length > 0) {
      const dbTheme = dbThemes.find((t: ThemeData) => t.name === themeName);
      if (dbTheme) {
        return {
          desktop: dbTheme.cssDesktop,
          tablet: dbTheme.cssTablet,
          mobile: dbTheme.cssMobile
        };
      }
    }
    return {};
  };

  // Apply CSS transitions
  useEffect(() => {
    document.documentElement.style.transition = 'background-color 0.3s ease, color 0.3s ease';
  }, []);

  // Apply theme whenever it changes
  useEffect(() => {
    if (isLoading) return;

    const root = document.documentElement;
    const themes = getAllThemeNames();

    // Remove all theme classes
    root.classList.remove(...themes);
    // Add new theme class
    root.classList.add(theme);

    // Persist theme in localStorage
    localStorage.setItem('theme', theme);

    // Apply theme colors
    const colors = getThemeColors(theme);
    if (colors) {
      console.log(`Applying theme: ${theme}`, colors);

      // Set CSS variables for Tailwind
      root.style.setProperty('--background', hexToRgb(colors.background));
      root.style.setProperty('--foreground', hexToRgb(colors.foreground));
      root.style.setProperty('--primary', hexToRgb(colors.primary));
      root.style.setProperty('--secondary', hexToRgb(colors.secondary));
      root.style.setProperty('--accent', hexToRgb(colors.accent));
      root.style.setProperty('--card', hexToRgb(colors.card));
      root.style.setProperty('--muted', hexToRgb(colors.muted));

      // Set component-specific variables
      root.style.setProperty('--card-foreground', hexToRgb(colors.foreground));
      root.style.setProperty('--popover', hexToRgb(colors.card));
      root.style.setProperty('--popover-foreground', hexToRgb(colors.foreground));
      root.style.setProperty('--primary-foreground', '255 255 255'); // white
      root.style.setProperty('--secondary-foreground', hexToRgb(colors.foreground));

      // Theme-specific foreground muted color
      const isDarkTheme = theme === 'dark' || theme === 'midnight' || 
        (dbThemes && dbThemes.find((t: ThemeData) => t.name === theme)?.colorScheme === 'dark');

      root.style.setProperty('--muted-foreground', hexToRgb(isDarkTheme 
        ? '#A8A8B0'  // Light gray for dark themes
        : '#737380'  // Darker gray for light themes
      ));

      root.style.setProperty('--accent-foreground', hexToRgb(colors.foreground));
      root.style.setProperty('--destructive', hexToRgb('#EF4444')); // Red
      root.style.setProperty('--destructive-foreground', hexToRgb('#FAFAFA')); // Almost white

      // Set border and input colors
      root.style.setProperty('--border', hexToRgb(isDarkTheme
        ? '#2E2E3A'  // Dark borders for dark themes
        : '#E5E5EA'  // Light borders for light themes
      ));

      root.style.setProperty('--input', hexToRgb(isDarkTheme
        ? '#2E2E3A'  // Dark input borders for dark themes
        : '#E5E5EA'  // Light input borders for light themes
      ));

      root.style.setProperty('--ring', hexToRgb(colors.primary));

      // Force border radius to be consistent
      root.style.setProperty('--radius', '0.5rem');

      // Add chart colors
      root.style.setProperty('--chart-1', hexToRgb(colors.primary));
      root.style.setProperty('--chart-2', hexToRgb(colors.secondary));
      root.style.setProperty('--chart-3', hexToRgb(colors.accent));
      root.style.setProperty('--chart-4', '255 59 59'); // Bright red
      root.style.setProperty('--chart-5', '59 130 246'); // Blue
      
      // Apply sidebar colors (custom if available, fallback to main colors)
      const sidebarColors = getSidebarColors(theme);
      root.style.setProperty('--sidebar-background', hexToRgb(sidebarColors?.background || colors.background));
      root.style.setProperty('--sidebar-foreground', hexToRgb(sidebarColors?.foreground || colors.foreground));
      root.style.setProperty('--sidebar-primary', hexToRgb(sidebarColors?.primary || colors.primary));
      root.style.setProperty('--sidebar-primary-foreground', sidebarColors?.primaryForeground ? hexToRgb(sidebarColors.primaryForeground) : '255 255 255');
      root.style.setProperty('--sidebar-accent', hexToRgb(sidebarColors?.accent || colors.accent));
      root.style.setProperty('--sidebar-accent-foreground', hexToRgb(sidebarColors?.accentForeground || colors.foreground));
      root.style.setProperty('--sidebar-border', hexToRgb(sidebarColors?.border || (isDarkTheme ? '#2E2E3A' : '#E5E5EA')));
      root.style.setProperty('--sidebar-ring', hexToRgb(sidebarColors?.ring || colors.primary));
      
      // Apply header colors (custom if available, fallback to main colors)
      const headerColors = getHeaderColors(theme);
      root.style.setProperty('--header-background', hexToRgb(headerColors?.background || colors.background));
      root.style.setProperty('--header-foreground', hexToRgb(headerColors?.foreground || colors.foreground));
      root.style.setProperty('--header-primary', hexToRgb(headerColors?.primary || colors.primary));
      root.style.setProperty('--header-primary-foreground', headerColors?.primaryForeground ? hexToRgb(headerColors.primaryForeground) : '255 255 255');
      root.style.setProperty('--header-accent', hexToRgb(headerColors?.accent || colors.accent));
      root.style.setProperty('--header-accent-foreground', hexToRgb(headerColors?.accentForeground || colors.foreground));
      root.style.setProperty('--header-border', hexToRgb(headerColors?.border || (isDarkTheme ? '#2E2E3A' : '#E5E5EA')));
      root.style.setProperty('--header-ring', hexToRgb(headerColors?.ring || colors.primary));
    }

    // Apply custom CSS
    const customCSS = getCustomCSS(theme);

    // Remove any previous custom style elements
    const existingStyleElements = document.querySelectorAll('style[data-theme-custom]');
    existingStyleElements.forEach(el => el.remove());

    // Add device-specific custom CSS
    if (customCSS.desktop || customCSS.tablet || customCSS.mobile) {
      const styleElement = document.createElement('style');
      styleElement.setAttribute('data-theme-custom', theme);

      let cssContent = '';

      if (customCSS.desktop) {
        cssContent += `/* Desktop styles */\n${customCSS.desktop}\n\n`;
      }

      if (customCSS.tablet) {
        cssContent += `/* Tablet styles */\n@media (max-width: 1024px) {\n${customCSS.tablet}\n}\n\n`;
      }

      if (customCSS.mobile) {
        cssContent += `/* Mobile styles */\n@media (max-width: 640px) {\n${customCSS.mobile}\n}\n`;
      }

      styleElement.textContent = cssContent;
      document.head.appendChild(styleElement);
    }

    // Apply background color directly for additional compatibility
    if (colors?.background) {
      document.documentElement.style.setProperty('--background', hexToRgb(colors.background));
    }
  }, [theme, dbThemes, isLoading]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);