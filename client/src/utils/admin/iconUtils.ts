
import * as React from "react";
import * as LucideIcons from "lucide-react";

export const renderIcon = (icon: string) => {
  if (!icon) return null;
  
  // Handle Lucide icons directly if no library prefix
  const IconComponent = LucideIcons[icon as keyof typeof LucideIcons];
  if (IconComponent) {
    return React.createElement(IconComponent);
  }
  
  // Handle library-prefixed icons
  const parts = icon.split('-');
  if (parts.length === 2) {
    const [library, iconName] = parts;
    switch (library) {
      case 'Lucide':
        const LucideIcon = LucideIcons[iconName as keyof typeof LucideIcons];
        return LucideIcon ? React.createElement(LucideIcon) : null;
      // Add other icon libraries here as needed
      default:
        return null;
    }
  }
  
  return null;
};
