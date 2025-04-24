
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

export type ThemeType = 'light' | 'dark' | 'ocean' | 'forest' | 'sunset' | 'midnight' | 'purple' | 'mint' | 'coffee' | 'coral' | 'original' | string;

export type ThemeColorMap = {
  [key in ThemeType]?: ThemeColors;
};

export const themeColors: ThemeColorMap = {
  // Original theme - based on the #4D9395 primary color in theme.json
  original: {
    background: 'hsl(0 0% 100%)',
    foreground: 'hsl(222.2 84% 4.9%)',
    primary: 'hsl(182 33% 44%)', // #4D9395
    secondary: 'hsl(185 33% 90%)',
    accent: 'hsl(182 40% 96%)',
    card: 'hsl(0 0% 100%)',
    muted: 'hsl(210 14% 97%)'
  },
  
  // Light theme with a clean, modern feel
  light: { 
    background: 'hsl(0 0% 100%)', 
    foreground: 'hsl(222.2 84% 4.9%)', 
    primary: 'hsl(222.2 47.4% 11.2%)',
    secondary: 'hsl(210 40% 96.1%)',
    accent: 'hsl(210 40% 90%)',
    card: 'hsl(0 0% 100%)',
    muted: 'hsl(220 14% 96%)'
  },
  
  // Dark theme with deep blues
  dark: { 
    background: 'hsl(224 71% 4%)', 
    foreground: 'hsl(213 31% 91%)', 
    primary: 'hsl(210 40% 98%)',
    secondary: 'hsl(222.2 47.4% 11.2%)',
    accent: 'hsl(216 34% 17%)',
    card: 'hsl(224 71% 6%)',
    muted: 'hsl(223 47% 11%)'
  },
  
  // Ocean theme with vibrant blues and teals
  ocean: { 
    background: 'hsl(200 65% 97%)', 
    foreground: 'hsl(200 50% 20%)', 
    primary: 'hsl(200 98% 35%)',
    secondary: 'hsl(190 90% 40%)',
    accent: 'hsl(185 70% 90%)',
    card: 'hsl(200 70% 99%)',
    muted: 'hsl(200 60% 93%)'
  },
  
  // Forest theme with rich greens
  forest: { 
    background: 'hsl(120 25% 97%)', 
    foreground: 'hsl(120 40% 15%)', 
    primary: 'hsl(140 60% 30%)',
    secondary: 'hsl(100 40% 45%)', 
    accent: 'hsl(130 70% 90%)',
    card: 'hsl(120 30% 99%)',
    muted: 'hsl(120 20% 93%)'
  },
  
  // Sunset theme with warm oranges and reds
  sunset: { 
    background: 'hsl(30 50% 97%)', 
    foreground: 'hsl(30 50% 15%)', 
    primary: 'hsl(20 80% 45%)',
    secondary: 'hsl(40 90% 50%)',
    accent: 'hsl(30 90% 90%)',
    card: 'hsl(30 40% 99%)',
    muted: 'hsl(30 30% 93%)'
  },
  
  // Midnight theme with deep purples and blues
  midnight: { 
    background: 'hsl(250 30% 8%)', 
    foreground: 'hsl(250 20% 90%)', 
    primary: 'hsl(250 60% 60%)',
    secondary: 'hsl(280 50% 50%)',
    accent: 'hsl(260 40% 20%)',
    card: 'hsl(250 30% 12%)',
    muted: 'hsl(250 20% 16%)'
  },
  
  // Purple theme with vibrant purples and lavenders
  purple: { 
    background: 'hsl(280 30% 97%)', 
    foreground: 'hsl(280 50% 15%)', 
    primary: 'hsl(280 70% 45%)',
    secondary: 'hsl(300 60% 55%)',
    accent: 'hsl(290 70% 90%)',
    card: 'hsl(280 20% 99%)',
    muted: 'hsl(280 20% 93%)'
  },
  
  // Mint theme with fresh greens and teals
  mint: { 
    background: 'hsl(160 30% 97%)', 
    foreground: 'hsl(160 50% 15%)', 
    primary: 'hsl(160 70% 35%)',
    secondary: 'hsl(175 60% 45%)',
    accent: 'hsl(165 70% 90%)',
    card: 'hsl(160 30% 99%)',
    muted: 'hsl(160 20% 93%)'
  },
  
  // Coffee theme with warm browns
  coffee: { 
    background: 'hsl(30 20% 97%)', 
    foreground: 'hsl(30 40% 15%)', 
    primary: 'hsl(25 60% 35%)',
    secondary: 'hsl(35 50% 45%)',
    accent: 'hsl(30 60% 90%)',
    card: 'hsl(30 15% 99%)',
    muted: 'hsl(30 10% 93%)'
  },
  
  // Coral theme with vibrant pinks and oranges
  coral: { 
    background: 'hsl(10 30% 97%)', 
    foreground: 'hsl(10 50% 15%)', 
    primary: 'hsl(10 70% 50%)',
    secondary: 'hsl(25 80% 55%)',
    accent: 'hsl(15 80% 90%)',
    card: 'hsl(10 20% 99%)',
    muted: 'hsl(10 15% 93%)'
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
      dbThemeNames.forEach(name => {
        if (!allThemes.includes(name)) {
          allThemes.push(name);
        }
      });
      return allThemes;
    }
    
    return builtInThemes;
  };

  // Function to get theme colors (either from built-in or database)
  const getThemeColors = (themeName: ThemeType): ThemeColors | undefined => {
    // First check built-in themes
    if (themeColors[themeName]) {
      return themeColors[themeName];
    }
    
    // Then check database themes
    if (dbThemes && dbThemes.length > 0) {
      const dbTheme = dbThemes.find((t: ThemeData) => t.name === themeName);
      if (dbTheme) return dbTheme.colors;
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
      // Extract HSL values from color strings
      const extractHSL = (hslStr: string) => {
        const match = hslStr.match(/hsl\((\d+(?:\.\d+)?) (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%\)/);
        return match ? `${match[1]} ${match[2]}% ${match[3]}%` : hslStr;
      };
      
      // Set CSS variables for Tailwind
      root.style.setProperty('--background', extractHSL(colors.background));
      root.style.setProperty('--foreground', extractHSL(colors.foreground));
      root.style.setProperty('--primary', extractHSL(colors.primary));
      root.style.setProperty('--secondary', extractHSL(colors.secondary));
      root.style.setProperty('--accent', extractHSL(colors.accent));
      root.style.setProperty('--card', extractHSL(colors.card));
      root.style.setProperty('--muted', extractHSL(colors.muted));
      
      // Set component-specific variables
      root.style.setProperty('--card-foreground', extractHSL(colors.foreground));
      root.style.setProperty('--popover', extractHSL(colors.card));
      root.style.setProperty('--popover-foreground', extractHSL(colors.foreground));
      root.style.setProperty('--primary-foreground', 'white');
      root.style.setProperty('--secondary-foreground', extractHSL(colors.foreground));
      
      // Theme-specific foreground muted color
      const isDarkTheme = theme === 'dark' || theme === 'midnight' || 
        (dbThemes && dbThemes.find((t: ThemeData) => t.name === theme)?.colorScheme === 'dark');
      
      root.style.setProperty('--muted-foreground', extractHSL(isDarkTheme 
        ? 'hsl(240 5% 64.9%)'
        : 'hsl(240 3.8% 46.1%)'));
        
      root.style.setProperty('--accent-foreground', extractHSL(colors.foreground));
      root.style.setProperty('--destructive', 'hsl(0 84.2% 60.2%)');
      root.style.setProperty('--destructive-foreground', 'hsl(0 0% 98%)');
      
      // Set border and input colors
      root.style.setProperty('--border', extractHSL(isDarkTheme
        ? 'hsl(240 3.7% 15.9%)' 
        : 'hsl(240 5.9% 90%)'));
        
      root.style.setProperty('--input', extractHSL(isDarkTheme
        ? 'hsl(240 3.7% 15.9%)'
        : 'hsl(240 5.9% 90%)'));
        
      root.style.setProperty('--ring', extractHSL(colors.primary));
      
      // Force border radius to be consistent
      root.style.setProperty('--radius', '0.5rem');
      
      // Add chart colors
      root.style.setProperty('--chart-1', extractHSL(colors.primary));
      root.style.setProperty('--chart-2', extractHSL(colors.secondary));
      root.style.setProperty('--chart-3', extractHSL(colors.accent));
      root.style.setProperty('--chart-4', '14 100% 50%');
      root.style.setProperty('--chart-5', '217 91% 60%');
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

    // Force a re-render of themed components
    document.body.style.backgroundColor = '';
    document.body.style.transition = 'background-color 0.3s ease';
    setTimeout(() => {
      document.body.style.backgroundColor = colors?.background || '';
    }, 0);
  }, [theme, dbThemes, isLoading]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
