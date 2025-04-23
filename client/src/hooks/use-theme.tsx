
import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeType = 'light' | 'dark' | 'ocean' | 'forest' | 'sunset' | 'midnight' | 'purple' | 'mint' | 'coffee' | 'coral';

export const themeColors = {
  light: { background: 'hsl(0 0% 100%)', foreground: 'hsl(222.2 84% 4.9%)', primary: 'hsl(222.2 47.4% 11.2%)' },
  dark: { background: 'hsl(224 71% 4%)', foreground: 'hsl(213 31% 91%)', primary: 'hsl(210 40% 98%)' },
  ocean: { background: 'hsl(200 65% 96%)', foreground: 'hsl(200 50% 20%)', primary: 'hsl(200 98% 30%)' },
  forest: { background: 'hsl(120 25% 95%)', foreground: 'hsl(120 30% 20%)', primary: 'hsl(120 60% 30%)' },
  sunset: { background: 'hsl(30 50% 95%)', foreground: 'hsl(30 40% 20%)', primary: 'hsl(30 80% 40%)' },
  midnight: { background: 'hsl(250 30% 10%)', foreground: 'hsl(250 20% 90%)', primary: 'hsl(250 60% 60%)' },
  purple: { background: 'hsl(280 30% 95%)', foreground: 'hsl(280 40% 20%)', primary: 'hsl(280 70% 40%)' },
  mint: { background: 'hsl(160 30% 95%)', foreground: 'hsl(160 40% 20%)', primary: 'hsl(160 70% 30%)' },
  coffee: { background: 'hsl(30 20% 95%)', foreground: 'hsl(30 30% 20%)', primary: 'hsl(30 50% 30%)' },
  coral: { background: 'hsl(10 30% 95%)', foreground: 'hsl(10 40% 20%)', primary: 'hsl(10 70% 45%)' }
};

const ThemeContext = createContext<{
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
}>({
  theme: 'light',
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeType>(() => {
    const stored = localStorage.getItem('theme');
    return (stored as ThemeType) || 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    const themes: ThemeType[] = ['light', 'dark', 'ocean', 'forest', 'sunset', 'midnight', 'purple', 'mint', 'coffee', 'coral'];
    
    // Remove all theme classes
    root.classList.remove(...themes);
    // Add new theme class
    root.classList.add(theme);
    
    // Persist theme in localStorage
    localStorage.setItem('theme', theme);
    
    // Apply theme colors
    const colors = themeColors[theme];
    if (colors) {
      Object.entries(colors).forEach(([property, value]) => {
        root.style.setProperty(`--${property}`, value);
      });
    }

    // Force a re-render of themed components
    document.body.style.backgroundColor = '';
    setTimeout(() => {
      document.body.style.backgroundColor = colors.background;
    }, 0);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
