import { useState } from "react";
import { useTheme, ThemeType, themeColors } from "@/hooks/use-theme";
import { 
  Sun, 
  Moon, 
  Droplet, 
  Trees, 
  Sunset, 
  Star, 
  Flower2, 
  Leaf, 
  Coffee, 
  Shell,
  Check
} from "lucide-react";
import { cn } from "@/lib/utils";

// Define the theme options with proper typing
const themes = [
  { 
    value: "original" as ThemeType, 
    label: "Original", 
    description: "The default OurCasts theme with teal accents" 
  },
  { 
    value: "light" as ThemeType, 
    label: "Light", 
    description: "Clean and bright interface" 
  },
  { 
    value: "dark" as ThemeType, 
    label: "Dark", 
    description: "Easy on the eyes at night"
  },
  { 
    value: "ocean" as ThemeType, 
    label: "Ocean", 
    description: "Calming blues and teals"
  },
  { 
    value: "forest" as ThemeType, 
    label: "Forest", 
    description: "Refreshing natural greens"
  },
  { 
    value: "sunset" as ThemeType, 
    label: "Sunset", 
    description: "Warm oranges and reds"
  },
  { 
    value: "midnight" as ThemeType, 
    label: "Midnight", 
    description: "Deep purples and blues"
  },
  { 
    value: "purple" as ThemeType, 
    label: "Purple", 
    description: "Rich purple and lavender"
  },
  { 
    value: "mint" as ThemeType, 
    label: "Mint", 
    description: "Cool and refreshing greens"
  },
  { 
    value: "coffee" as ThemeType, 
    label: "Coffee", 
    description: "Earthy and warm browns"
  },
  { 
    value: "coral" as ThemeType, 
    label: "Coral", 
    description: "Vibrant corals and pinks"
  }
];

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [hoveredTheme, setHoveredTheme] = useState<ThemeType | null>(null);

  const handleThemeChange = async (value: ThemeType) => {
    try {
      // Update theme immediately
      setTheme(value);
      
      // Save theme preference to backend
      await fetch('/api/users/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          theme: value
        })
      });
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  };

  // Get the primary color for a theme to use as the preview color
  const getThemePreviewColors = (themeValue: ThemeType) => {
    const colors = themeColors[themeValue];
    return {
      primary: colors.primary,
      secondary: colors.secondary,
      background: colors.background,
      foreground: colors.foreground
    };
  };

  // Helper function to render the appropriate icon for each theme
  const renderThemeIcon = (value: ThemeType) => {
    switch (value) {
      case 'original': return <Droplet className="h-6 w-6" />; // Teal theme icon
      case 'light': return <Sun className="h-6 w-6" />;
      case 'dark': return <Moon className="h-6 w-6" />;
      case 'ocean': return <Droplet className="h-6 w-6" />;
      case 'forest': return <Trees className="h-6 w-6" />;
      case 'sunset': return <Sunset className="h-6 w-6" />;
      case 'midnight': return <Star className="h-6 w-6" />;
      case 'purple': return <Flower2 className="h-6 w-6" />;
      case 'mint': return <Leaf className="h-6 w-6" />;
      case 'coffee': return <Coffee className="h-6 w-6" />;
      case 'coral': return <Shell className="h-6 w-6" />;
      default: return <Sun className="h-6 w-6" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {themes.map((themeOption) => {
          const { value, label, description } = themeOption;
          const colors = getThemePreviewColors(value);
          const isSelected = theme === value;
          const isHovered = hoveredTheme === value;
          
          return (
            <div 
              key={value}
              className="flex flex-col items-center"
              onMouseEnter={() => setHoveredTheme(value)}
              onMouseLeave={() => setHoveredTheme(null)}
            >
              <button
                onClick={() => handleThemeChange(value)}
                className={cn(
                  "w-full relative rounded-md p-2 transition-all duration-200",
                  "border-2 flex flex-col items-center justify-center gap-2",
                  "hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                  isSelected 
                    ? "border-primary shadow-lg" 
                    : "border-transparent hover:border-muted"
                )}
                style={{
                  backgroundColor: colors.background,
                  color: colors.foreground,
                }}
              >
                <div 
                  className="w-full h-12 rounded flex items-center justify-center mb-1"
                  style={{ 
                    backgroundColor: colors.primary,
                    color: 'white'
                  }}
                >
                  {renderThemeIcon(value)}
                </div>
                
                <span 
                  className="font-medium text-sm"
                  style={{ color: colors.foreground }}
                >
                  {label}
                </span>
                
                {isSelected && (
                  <div className="absolute -top-2 -right-2 bg-primary text-white rounded-full p-1">
                    <Check className="h-3 w-3" />
                  </div>
                )}
              </button>
              
              {(isHovered || isSelected) && (
                <p className="text-xs text-muted-foreground mt-1 text-center">
                  {description}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}