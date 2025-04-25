import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

export type ThemeType = 'light' | 'dark' | 'ocean' | 'forest' | 'sunset' | 'midnight' | 'purple' | 'mint' | 'coffee' | 'coral' | 'original' | string;

export type ThemeColorMap = {
  [key in ThemeType]?: ThemeColors;
};

export const themeColors: ThemeColorMap = {
  // Original theme - using #4B9395 as primary color
  original: {
    background: '#FFFFFF',
    foreground: '#0A0D14',
    primary: '#4B9395',
    secondary: '#E3EEEF',
    accent: '#F1F7F7',
    card: '#FFFFFF',
    muted: '#F5F7F9'
  },

  // Light theme with a clean, modern feel
  light: { 
    background: '#FFFFFF', 
    foreground: '#0A0D14', 
    primary: '#101828',
    secondary: '#F1F5F9',
    accent: '#E6EEF5',
    card: '#FFFFFF',
    muted: '#F7F8FA'
  },

  // Dark theme with deep blues
  dark: { 
    background: '#030711', 
    foreground: '#E1E6EF', 
    primary: '#F8FAFC',
    secondary: '#101828',
    accent: '#1E293B',
    card: '#070D1A',
    muted: '#131D31'
  },

  // Ocean theme with vibrant blues and teals
  ocean: { 
    background: '#F5FAFD', 
    foreground: '#102A3C', 
    primary: '#0083C5',
    secondary: '#07ADD8',
    accent: '#E1F5FA',
    card: '#F9FDFF',
    muted: '#EAF5FB'
  },

  // Forest theme with rich greens
  forest: { 
    background: '#F5FBF5', 
    foreground: '#0D2912', 
    primary: '#1A8039',
    secondary: '#4CAA32',
    accent: '#E3F7E6',
    card: '#F9FDF9',
    muted: '#EEF6EE'
  },

  // Sunset theme with warm oranges and reds
  sunset: { 
    background: '#FBF7F5', 
    foreground: '#2A1304', 
    primary: '#C73B1E',
    secondary: '#F1A00A',
    accent: '#FDEEE3',
    card: '#FDFAF9',
    muted: '#F6EFE9'
  },

  // Midnight theme with deep purples and blues
  midnight: { 
    background: '#13101B', 
    foreground: '#E6DFF0', 
    primary: '#9E7DE1',
    secondary: '#BF40BF',
    accent: '#2E1F47',
    card: '#1D172B',
    muted: '#28213A'
  },

  // Purple theme with vibrant purples and lavenders
  purple: { 
    background: '#F9F5FB', 
    foreground: '#2A1138', 
    primary: '#B21CAD',
    secondary: '#D458CC',
    accent: '#F3E5F9',
    card: '#FCF9FD',
    muted: '#F4EDF6'
  },

  // Mint theme with fresh greens and teals
  mint: { 
    background: '#F5FBF9', 
    foreground: '#0F2A23', 
    primary: '#17AD74',
    secondary: '#25BAB9',
    accent: '#E3F7F1',
    card: '#F9FDFC',
    muted: '#EEF6F3'
  },

  // Coffee theme with warm browns
  coffee: { 
    background: '#F9F7F5', 
    foreground: '#241A11', 
    primary: '#8D4925',
    secondary: '#B37B3F',
    accent: '#F5EFE7',
    card: '#FCFBF9',
    muted: '#F5F3F0'
  },

  // Coral theme with vibrant pinks and oranges
  coral: { 
    background: '#F9F5F5', 
    foreground: '#2A1311', 
    primary: '#E6404F',
    secondary: '#F47B37',
    accent: '#FBEDE9',
    card: '#FCF9F8',
    muted: '#F5EFEE'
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

// Convert color value to hex if it's HSL
const ensureHexColor = (color: string): string => {
  if (color.startsWith('hsl(')) {
    return parseHslToHex(color);
  }
  return color;
};

// Helper to convert hex colors to RGB format for CSS variables
const hexToRgb = (hex: string) => {
  // First ensure the color is in hex format
  hex = ensureHexColor(hex);
  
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
  
  return `${r} ${g} ${b}`;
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