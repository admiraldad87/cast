// src/utils/admin/iconUtils.ts
import * as LucideIcons from "lucide-react";
import * as Fa from "react-icons/fa";
import * as Bi from "react-icons/bi";
// Import other icon libraries as needed...
export const renderIcon = (icon: string) => {
  const parts = icon.split("-");
  if (parts.length < 2) {
    console.error("Invalid icon format. Expected format: library-iconName");
    return null;
  }
  const [library, iconName] = parts;
  switch (library) {
    case "Lucide":
      const LucideIcon = LucideIcons[iconName as keyof typeof LucideIcons];
      return LucideIcon ? React.createElement(LucideIcon) : null;
    case "FontAwesome":
      const FontAwesomeIcon = Fa[iconName as keyof typeof Fa];
      return FontAwesomeIcon ? React.createElement(FontAwesomeIcon) : null;
    case "Bootstrap":
      const BootstrapIcon = Bi[iconName as keyof typeof Bi];
      return BootstrapIcon ? React.createElement(BootstrapIcon) : null;
    // Add other cases for other libraries as needed...
    default:
      console.error(`Icon library "${library}" is not supported.`);
      return null;
  }
};
