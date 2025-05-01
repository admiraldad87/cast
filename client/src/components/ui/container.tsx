import React, { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

interface ContainerProps {
  className?: string;
  as?: React.ElementType;
  maxWidth?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

/**
 * Container component for consistent layout and spacing
 */
const Container: React.FC<PropsWithChildren<ContainerProps>> = ({
  children,
  className = "",
  as: Component = "div",
  maxWidth = "xl",
}) => {
  const maxWidthClass = {
    xs: "max-w-xs",
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    full: "max-w-full",
  }[maxWidth];

  return (
    <Component
      className={cn(
        "w-full mx-auto px-4 sm:px-6 md:px-8",
        maxWidthClass,
        className
      )}
    >
      {children}
    </Component>
  );
};

export default Container;