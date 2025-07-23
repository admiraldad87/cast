import React from "react";
import { Link } from "wouter";
import { useTheme } from "@/hooks/use-theme";

interface LogoProps {
  className?: string;
  size?: "small" | "medium" | "large";
  asLink?: boolean;
}

const Logo: React.FC<LogoProps> = ({
  className = "",
  size = "medium",
  asLink = true,
}) => {
  const { theme } = useTheme();

  // Size classes for the SVG container
  const sizeClasses = {
    small: "h-8",
    medium: "h-10",
    large: "h-12",
  };

  // Define SVG content
  const LogoSvg = () => (
    <svg
      className={`${sizeClasses[size]} transition-colors ${className}`}
      viewBox="0 0 200 50"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* The SVG text approach with two parts */}
      <text
        x="0"
        y="35"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="30"
        className="transition-colors"
      >
        {/* "Our" part with primary theme color */}
        <tspan fill="currentColor" className="text-primary font-bold">
          Our
        </tspan>
        {/* "Casts" part with regular text color */}
        <tspan fill="currentColor" className="italic font-light">
          Castsb :)
        </tspan>
      </text>
    </svg>
  );

  if (asLink) {
    return (
      <Link
        href="/"
        className="focus:outline-none focus:ring-2 focus:ring-primary rounded-md inline-block"
      >
        <LogoSvg />
      </Link>
    );
  }

  return <LogoSvg />;
};

export default Logo;
