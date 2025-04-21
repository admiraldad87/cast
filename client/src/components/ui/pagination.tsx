import React from 'react';
import { Button } from './button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Main Pagination Component
const Pagination = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <nav
    ref={ref}
    className={cn("mx-auto flex w-full justify-center", className)}
    {...props}
  />
));
Pagination.displayName = "Pagination";

// Pagination Content
const PaginationContent = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    className={cn("flex flex-row items-center gap-1", className)}
    {...props}
  />
));
PaginationContent.displayName = "PaginationContent";

// Pagination Item
const PaginationItem = React.forwardRef<HTMLLIElement, React.HTMLAttributes<HTMLLIElement>>(({ className, ...props }, ref) => (
  <li ref={ref} className={cn("", className)} {...props} />
));
PaginationItem.displayName = "PaginationItem";

// Pagination Link
type PaginationLinkProps = {
  isActive?: boolean;
} & React.ComponentProps<typeof Button>;

const PaginationLink = ({ className, isActive, ...props }: PaginationLinkProps) => (
  <Button
    variant={isActive ? "default" : "outline"}
    size="sm"
    className={cn(className)}
    {...props}
  />
);
PaginationLink.displayName = "PaginationLink";

// Pagination Previous
const PaginationPrevious = ({ className, ...props }: React.ComponentProps<typeof Button>) => (
  <Button
    variant="outline"
    size="sm"
    className={cn("gap-1", className)}
    {...props}
  >
    <ChevronLeft className="h-4 w-4" />
    <span>Previous</span>
  </Button>
);
PaginationPrevious.displayName = "PaginationPrevious";

// Pagination Next
const PaginationNext = ({ className, ...props }: React.ComponentProps<typeof Button>) => (
  <Button
    variant="outline"
    size="sm"
    className={cn("gap-1", className)}
    {...props}
  >
    <span>Next</span>
    <ChevronRight className="h-4 w-4" />
  </Button>
);
PaginationNext.displayName = "PaginationNext";

// Our custom pagination function that uses the components above
interface SimplePaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function SimplePagination({ currentPage, totalPages, onPageChange }: SimplePaginationProps) {
  const maxPageNumbers = 5;
  
  // Calculate page numbers to show
  const getPageNumbers = () => {
    if (totalPages <= maxPageNumbers) {
      // If we have fewer pages than our max, show all pages
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    
    const leftOffset = Math.floor(maxPageNumbers / 2);
    const rightOffset = Math.ceil(maxPageNumbers / 2) - 1;
    
    if (currentPage <= leftOffset) {
      // We're near the start, show first {maxPageNumbers} pages
      return Array.from({ length: maxPageNumbers }, (_, i) => i + 1);
    }
    
    if (currentPage >= totalPages - rightOffset) {
      // We're near the end, show last {maxPageNumbers} pages
      return Array.from({ length: maxPageNumbers }, (_, i) => totalPages - maxPageNumbers + i + 1);
    }
    
    // We're in the middle, show current page and surroundings
    return Array.from({ length: maxPageNumbers }, (_, i) => currentPage - leftOffset + i);
  };
  
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious 
            onClick={() => onPageChange(currentPage - 1)}
            className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
          />
        </PaginationItem>
        
        {getPageNumbers().map(page => (
          <PaginationItem key={page}>
            <PaginationLink
              onClick={() => onPageChange(page)}
              isActive={currentPage === page}
            >
              {page}
            </PaginationLink>
          </PaginationItem>
        ))}
        
        <PaginationItem>
          <PaginationNext 
            onClick={() => onPageChange(currentPage + 1)}
            className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  SimplePagination,
  SimplePagination as FeaturedCastsPagination
};