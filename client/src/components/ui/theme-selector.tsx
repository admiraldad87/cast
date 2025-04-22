
import { Button } from "@/components/ui/button";
import { useTheme, ThemeType, themeColors } from "@/hooks/use-theme";
import { Sun, Moon, Droplet, Tree as TreeIcon, Sunset, Star, Flower2, Leaf, Coffee, Shell } from "lucide-react";

const themes: { value: ThemeType; label: string; icon: React.ComponentType }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "ocean", label: "Ocean", icon: Droplet },
  { value: "forest", label: "Forest", icon: TreeIcon },
  { value: "sunset", label: "Sunset", icon: Sunset },
  { value: "midnight", label: "Midnight", icon: Star },
  { value: "purple", label: "Purple", icon: Flower2 },
  { value: "mint", label: "Mint", icon: Leaf },
  { value: "coffee", label: "Coffee", icon: Coffee },
  { value: "coral", label: "Coral", icon: Shell },
];

const themes: { value: ThemeType; label: string; icon: React.ComponentType }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "ocean", label: "Ocean", icon: Droplet },
  { value: "forest", label: "Forest", icon: Tree },
  { value: "sunset", label: "Sunset", icon: Sunset },
  { value: "midnight", label: "Midnight", icon: Star },
  { value: "purple", label: "Purple", icon: Flower2 },
  { value: "mint", label: "Mint", icon: Leaf },
  { value: "coffee", label: "Coffee", icon: Coffee },
  { value: "coral", label: "Coral", icon: Shell },
];

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
      {themes.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          variant={theme === value ? "default" : "outline"}
          size="sm"
          onClick={() => setTheme(value)}
          className="gap-2 w-full"
        >
          <Icon className="h-4 w-4" />
          {label}
        </Button>
      ))}
    </div>
  );
}
