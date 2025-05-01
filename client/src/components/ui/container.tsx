import React from "react";
import { cn } from "@/lib/utils";

interface ContainerProps {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
  maxWidth?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

/**
 * A responsive container component that provides consistent padding and max-width constraints
 */
const Container: React.FC<ContainerProps> = ({
  children,
  className = "",
  as: Component = "div",
  maxWidth = "xl",
}) => {
  // Map maxWidth values to Tailwind classes
  const maxWidthClasses = {
    xs: "max-w-xs",
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    full: "max-w-full",
  };

  return (
    <Component
      className={cn(
        "w-full px-4 mx-auto md:px-6",
        maxWidthClasses[maxWidth],
        className
      )}
    >
      {children}
    </Component>
  );
};

export default Container;