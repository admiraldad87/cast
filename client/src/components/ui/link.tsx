import React from 'react';
import { Link as WouterLink } from 'wouter';
import { cn } from '@/lib/utils';

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
  className?: string;
  activeClassName?: string;
  target?: string;
  rel?: string;
}

const Link: React.FC<LinkProps> = ({
  href,
  children,
  className,
  activeClassName = '',
  target,
  rel,
  ...props
}) => {
  const isExternal = href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:');
  
  // For external links, use a regular anchor tag
  if (isExternal) {
    return (
      <a 
        href={href}
        className={className}
        target={target || '_blank'}
        rel={rel || 'noopener noreferrer'}
        {...props}
      >
        {children}
      </a>
    );
  }
  
  // For internal links, use Wouter's Link component
  return (
    <WouterLink
      href={href}
      {...props}
    >
      {(active) => (
        <a 
          className={cn(
            className,
            active && activeClassName
          )}
        >
          {children}
        </a>
      )}
    </WouterLink>
  );
};

export default Link;