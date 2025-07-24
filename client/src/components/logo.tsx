import React from 'react';
import { Link } from 'wouter';
import { useTheme } from '@/hooks/use-theme';

interface LogoProps {
  className?: string;
  size?: 'small' | 'medium' | 'large';
  asLink?: boolean;
}

const Logo: React.FC<LogoProps> = ({ 
  className = '', 
  size = 'medium',
  asLink = true 
}) => {
  const { theme } = useTheme();
  
  // Size classes for the SVG container
  const sizeClasses = {
    small: 'h-8',
    medium: 'h-10',
    large: 'h-12'
  };
  
  // Define logo content with custom icon
  const LogoContent = () => (
    <div className={`flex items-center space-x-2 ${className}`}>
      <img 
        src="/current-casts-logo.jpg" 
        alt="Current Casts Logo" 
        className={`${sizeClasses[size]} object-contain transition-transform hover:scale-105 duration-200 rounded-sm`}
      />
      <div className="flex items-center">
        <span className="text-primary font-bold text-lg">Our</span>
        <span className="text-foreground italic font-light text-lg">Casts</span>
      </div>
    </div>
  );
  
  if (asLink) {
    return (
      <Link href="/" className="focus:outline-none focus:ring-2 focus:ring-primary rounded-md inline-block">
        <LogoContent />
      </Link>
    );
  }
  
  return <LogoContent />;
};

export default Logo;