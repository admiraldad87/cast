import React from 'react';
import { Link as WouterLink, useRoute } from 'wouter';
import { cn } from '@/lib/utils';

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  activeClassName?: string;
  exact?: boolean;
  children: React.ReactNode;
}

const Link: React.FC<LinkProps> = ({
  href,
  children,
  className,
  activeClassName,
  exact = false,
  ...props
}) => {
  // Check if the link is to an external URL
  const isExternal = href.startsWith('http://') || href.startsWith('https://');
  
  // If it's an external link, render a regular anchor tag
  if (isExternal) {
    return (
      <a 
        href={href} 
        className={className} 
        target="_blank"
        rel="noopener noreferrer"
        {...props}
      >
        {children}
      </a>
    );
  }
  
  // If activeClassName is provided, we want to apply it when the route is active
  if (activeClassName) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const [isActive] = useRoute(exact ? href : `${href}/*`);
    
    return (
      <WouterLink 
        href={href} 
        className={cn(className, isActive && activeClassName)} 
        {...props}
      >
        {children}
      </WouterLink>
    );
  }
  
  // Regular internal link
  return (
    <WouterLink href={href} className={className} {...props}>
      {children}
    </WouterLink>
  );
};

export default Link;