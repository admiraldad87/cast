import React from 'react';
import { Link as RouterLink } from 'wouter';

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
}

export default function Link({ 
  href, 
  children, 
  className, 
  ...props 
}: LinkProps) {
  const isExternalLink = 
    href.startsWith('http') || 
    href.startsWith('mailto:') || 
    href.startsWith('tel:');

  if (isExternalLink) {
    return (
      <a 
        href={href} 
        className={className} 
        rel="noopener noreferrer" 
        target="_blank" 
        {...props}
      >
        {children}
      </a>
    );
  }

  return (
    <RouterLink 
      href={href} 
      className={className} 
      {...props}
    >
      {children}
    </RouterLink>
  );
}