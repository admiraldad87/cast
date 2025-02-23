import { Button } from "@/components/ui/button";
import { useTheme, ThemeType } from "@/hooks/use-theme";
import { Sun, Moon, Stars, Sunset } from "lucide-react";

const themes: { value: ThemeType; label: string; icon: React.ComponentType }[] =
  [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    // { value: "midnight", label: "Midnight", icon: Stars },
    // { value: "sunset", label: "Sunset", icon: Sunset },
    // { value: "forest", label: "Forest", icon: Sun },
  ];

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-wrap gap-2">
      {themes.map(({ value, label, icon: Icon }) => (
        <Button
          key={value}
          variant={theme === value ? "default" : "outline"}
          size="sm"
          onClick={() => setTheme(value)}
          className="gap-2"
        >
          <Icon className="h-4 w-4" />
          {label}
        </Button>
      ))}
    </div>
  );
}
