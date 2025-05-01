import React from 'react';
import { Link as WouterLink } from 'wouter';
import { cn } from '@/lib/utils';

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
  className?: string;
  target?: string;
  rel?: string;
}

const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  ({ href, children, className, target, rel, ...props }, ref) => {
    const isExternal = 
      href.startsWith('http') || 
      href.startsWith('mailto:') || 
      href.startsWith('tel:') ||
      target === '_blank';
    
    if (isExternal) {
      return (
        <a 
          ref={ref}
          href={href} 
          className={cn(className)} 
          target={target || '_blank'} 
          rel={rel || 'noopener noreferrer'}
          {...props}
        >
          {children}
        </a>
      );
    }
    
    return (
      <WouterLink href={href}>
        <a 
          ref={ref}
          className={cn(className)} 
          {...props}
        >
          {children}
        </a>
      </WouterLink>
    );
  }
);

Link.displayName = 'Link';

export default Link;