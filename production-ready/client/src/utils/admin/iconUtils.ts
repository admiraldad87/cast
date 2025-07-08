
import * as React from "react";
import * as LucideIcons from "lucide-react";
import * as Fa from "react-icons/fa";
import * as Bi from "react-icons/bi";
import * as Md from "react-icons/md";
import * as Gi from "react-icons/gi";
import * as Im from "react-icons/im";
import * as Wi from "react-icons/wi";
import * as Si from "react-icons/si";
import * as Fi from "react-icons/fi";
import * as Hi from "react-icons/hi";
import * as Ai from "react-icons/ai";
import * as Bs from "react-icons/bs";
import * as Ri from "react-icons/ri";
import * as Ti from "react-icons/ti";
import * as Go from "react-icons/go";
import * as Di from "react-icons/di";

// Icon library mapping
export const ICON_LIBRARIES = {
  "Lucide": LucideIcons,
  "FontAwesome": Fa,
  "Bootstrap": Bi,
  "Material": Md,
  "Game": Gi,
  "IcoMoon": Im,
  "Weather": Wi,
  "Simple": Si,
  "Feather": Fi,
  "Heroicons": Hi,
  "Ant": Ai,
  "BoxIcons": Bs,
  "Remix": Ri,
  "TypeIcons": Ti,
  "Github": Go,
  "Devicons": Di,
};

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
    const iconLibrary = ICON_LIBRARIES[library as keyof typeof ICON_LIBRARIES];
    
    if (iconLibrary && iconLibrary[iconName as any]) {
      return React.createElement(iconLibrary[iconName as any]);
    }
  }
  
  return null;
};
