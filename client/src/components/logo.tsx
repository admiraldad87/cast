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
      viewBox="0 0 180 40" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* "Our" - in primary color */}
      <g className="text-primary" fill="currentColor">
        <path d="M17.6 30C13.9 30 10.9 28.9 8.6 26.8C6.3 24.7 5.1 21.8 5.1 18.3C5.1 14.8 6.3 11.9 8.6 9.8C11 7.6 14 6.5 17.6 6.5C21.2 6.5 24.2 7.6 26.6 9.7C29 11.8 30.2 14.6 30.2 18.1C30.2 20.9 29.5 23.2 28.1 25C26.7 26.8 24.8 28.1 22.3 28.9C19.8 29.6 17.1 30 14.2 29.9L15.1 27.1C18.3 27.2 21 26.5 23.1 25.1C25.2 23.7 26.3 21.4 26.3 18.3C26.3 15.9 25.5 13.9 23.9 12.5C22.3 11.1 20.2 10.4 17.6 10.4C15 10.4 12.9 11.1 11.3 12.5C9.7 13.9 8.9 15.9 8.9 18.3C8.9 20.7 9.7 22.7 11.3 24.1C12.9 25.5 15 26.2 17.6 26.2V30Z" />
        <path d="M37.9 30V6.9H47.5C50.3 6.9 52.5 7.6 54.1 9C55.7 10.4 56.5 12.3 56.5 14.7C56.5 17.1 55.7 19 54.1 20.4C52.5 21.8 50.3 22.5 47.5 22.5H41.8V30H37.9ZM41.8 18.9H47.2C48.6 18.9 49.7 18.5 50.5 17.8C51.3 17.1 51.7 16 51.7 14.7C51.7 13.4 51.3 12.3 50.5 11.6C49.7 10.9 48.6 10.5 47.2 10.5H41.8V18.9Z" />
        <path d="M74.9 30V17.9C74.9 16.1 74.5 14.7 73.6 13.8C72.7 12.9 71.4 12.4 69.7 12.4C68 12.4 66.7 12.9 65.8 13.8C64.9 14.7 64.5 16.1 64.5 17.9V30H60.6V6.9H64.5V11.5C65.2 9.9 66.2 8.7 67.6 7.9C69 7.1 70.6 6.7 72.5 6.7C75.2 6.7 77.3 7.4 79 8.9C80.7 10.4 81.5 12.6 81.5 15.5V30H74.9Z" />
      </g>
      
      {/* "Casts" - in regular text color */}
      <g className="italic font-light" fill="currentColor">
        <path d="M92.6 30.3C90.3 30.3 88.3 29.8 86.6 28.8C84.9 27.8 83.6 26.4 82.7 24.7C81.8 23 81.3 21.1 81.3 19C81.3 16.9 81.8 15 82.7 13.3C83.6 11.6 84.9 10.2 86.6 9.2C88.3 8.2 90.3 7.7 92.6 7.7C94.9 7.7 97 8.2 98.7 9.2C100.4 10.2 101.7 11.6 102.6 13.3C103.5 15 104 16.9 104 19C104 21.1 103.5 23 102.6 24.7C101.7 26.4 100.4 27.8 98.7 28.8C97 29.8 94.9 30.3 92.6 30.3ZM92.6 26.6C94.2 26.6 95.6 26.2 96.7 25.3C97.8 24.4 98.6 23.2 99.2 21.7C99.7 20.2 100 18.6 100 16.9C100 15.2 99.7 13.6 99.2 12.1C98.6 10.6 97.8 9.4 96.7 8.5C95.6 7.6 94.2 7.2 92.6 7.2C91 7.2 89.6 7.6 88.5 8.5C87.4 9.4 86.6 10.6 86 12.1C85.5 13.6 85.2 15.2 85.2 16.9C85.2 18.6 85.5 20.2 86 21.7C86.6 23.2 87.4 24.4 88.5 25.3C89.6 26.2 91 26.6 92.6 26.6Z" />
        <path d="M115.3 30L107 7.9H111.3L117.4 25.6H117.6L123.7 7.9H127.7L119.4 30H115.3Z" />
        <path d="M134.2 30V11.5H128.7V7.9H144V11.5H138.5V30H134.2Z" />
        <path d="M148.8 30V7.9H153V16.4H163.3V7.9H167.6V30H163.3V20H153V30H148.8Z" />
      </g>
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