
import * as LucideIcons from 'lucide-react';

// Export all icons
export const Icons = {
  ...LucideIcons
};

// Helper function to safely render any icon by name
export const renderIcon = (iconName: string | undefined, className: string = "h-4 w-4") => {
  if (!iconName) return null;
  const Icon = (Icons as any)[iconName];
  return Icon ? <Icon className={className} /> : null;
};
