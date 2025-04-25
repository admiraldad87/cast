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
  
  // Define SVG content
  const LogoSvg = () => (
    <svg 
      className={`${sizeClasses[size]} transition-colors ${className}`} 
      viewBox="0 0 200 50" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Our (in primary color) */}
      <path 
        d="M25.2 36c-5.2 0-9.3-1.4-12.4-4.2C9.7 29 8.2 25.2 8.2 20.4c0-4.8 1.5-8.6 4.6-11.4C15.9 6.2 20 5 25.2 5c5.2 0 9.3 1.2 12.4 3.6 3.1 2.4 4.6 5.9 4.6 10.5 0 2.7-0.6 5.1-1.8 7.2-1.2 2.1-2.9 3.7-5.1 4.9-2.2 1.2-4.8 1.8-7.9 1.8c-2.1 0-4.1-0.3-5.9-0.9-1.8-0.6-3.2-1.4-4.3-2.4-1.1-1-1.7-2.1-1.9-3.3h0.6c0.4 1.8 1.6 3.2 3.6 4.2 2 1 4.5 1.5 7.6 1.5 2.9 0 5.3-0.6 7.3-1.7 2-1.1 3.5-2.6 4.6-4.5 1.1-1.9 1.6-4.1 1.6-6.6 0-4.1-1.3-7.3-4-9.6-2.7-2.3-6.5-3.4-11.4-3.4-5 0-8.9 1.1-11.7 3.4-2.8 2.3-4.2 5.5-4.2 9.6 0 4.1 1.4 7.4 4.2 9.7 2.8 2.3 6.7 3.5 11.7 3.5" 
        fill="currentColor" 
        className="text-primary"
      />
      <path 
        d="M48.5 35.5V5.5h7v12.4h13.8V5.5h7v30h-7V23.6H55.5v11.9h-7z" 
        fill="currentColor" 
        className="text-primary"
      />
      <path 
        d="M95.7 35.5l-10-30h7.4l6.6 22.5h0.2l6.9-22.5h6.8l-10.2 30h-7.7z" 
        fill="currentColor" 
        className="text-primary"
      />
      
      {/* Casts (styled differently) */}
      <path 
        d="M126.1 36c-3.2 0-6-0.6-8.4-1.8-2.4-1.2-4.3-2.9-5.7-5.1-1.4-2.2-2-4.9-2-8 0-3.1 0.7-5.7 2-8 1.4-2.3 3.3-4 5.7-5.2 2.4-1.2 5.2-1.8 8.4-1.8 3.2 0 6 0.6 8.4 1.8 2.4 1.2 4.3 2.9 5.7 5.2 1.4 2.3 2 4.9 2 8 0 3.1-0.7 5.8-2 8-1.4 2.2-3.3 3.9-5.7 5.1-2.4 1.2-5.2 1.8-8.4 1.8zm0-5.7c2.6 0 4.7-0.8 6.2-2.5 1.5-1.7 2.3-4 2.3-7 0-3-0.8-5.3-2.3-7-1.5-1.7-3.6-2.5-6.2-2.5-2.6 0-4.7 0.8-6.2 2.5-1.5 1.7-2.3 4-2.3 7 0 3 0.8 5.3 2.3 7 1.5 1.7 3.6 2.5 6.2 2.5z" 
        fill="currentColor" 
        className="italic font-light"
      />
      <path 
        d="M151.1 35.5V13.2h-6.8V7.5h20.1v5.7h-6.8v22.3h-6.5z" 
        fill="currentColor" 
        className="italic font-light"
      />
      <path 
        d="M180.9 36c-2.8 0-5.2-0.6-7.3-1.7-2.1-1.1-3.7-2.7-4.9-4.8-1.2-2.1-1.8-4.5-1.8-7.4 0-2.8 0.6-5.3 1.8-7.4 1.2-2.1 2.8-3.7 4.9-4.8 2.1-1.1 4.6-1.7 7.3-1.7 2.8 0 5.2 0.6 7.3 1.7 2.1 1.1 3.7 2.7 4.9 4.8 1.2 2.1 1.8 4.5 1.8 7.4 0 2.8-0.6 5.3-1.8 7.4-1.2 2.1-2.8 3.7-4.9 4.8-2.1 1.1-4.5 1.7-7.3 1.7zm0-5.7c1.6 0 2.9-0.3 4-1 1.1-0.7 1.9-1.6 2.5-2.9 0.6-1.3 0.9-2.7 0.9-4.3 0-1.6-0.3-3-0.9-4.3-0.6-1.3-1.4-2.2-2.5-2.9-1.1-0.7-2.4-1-4-1-1.6 0-2.9 0.3-4 1-1.1 0.7-1.9 1.6-2.5 2.9-0.6 1.3-0.9 2.7-0.9 4.3 0 1.6 0.3 3 0.9 4.3 0.6 1.3 1.4 2.2 2.5 2.9 1.1 0.7 2.4 1 4 1z" 
        fill="currentColor" 
        className="italic font-light"
      />
    </svg>
  );
  
  if (asLink) {
    return (
      <Link href="/">
        <a className="focus:outline-none focus:ring-2 focus:ring-primary rounded-md inline-block">
          <LogoSvg />
        </a>
      </Link>
    );
  }
  
  return <LogoSvg />;
};

export default Logo;