import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle, Clock, Search, Tag } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Link from '@/components/ui/link';

interface WordPressPostsListProps {
  perPage?: number;
  showSearch?: boolean;
  showTags?: boolean;
  title?: string;
  description?: string;
  categories?: number[];
  showPagination?: boolean;
}

export default function WordPressPostsList({
  perPage = 10,
  showSearch = true,
  showTags = true,
  title = 'Blog Posts',
  description = 'Latest articles and updates',
  categories = [],
  showPagination = true,
}: WordPressPostsListProps) {
  const [currentPage, setCurrentPage] = React.useState(1);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [searchQuery, setSearchQuery] = React.useState('');
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchTerm);
    setCurrentPage(1); // Reset to first page on new search
  };
  
  const {
    data,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['/api/wordpress/posts', currentPage, perPage, categories, searchQuery],
    queryFn: async () => {
      // Build query parameters
      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: perPage.toString(),
      });
      
      if (categories.length > 0) {
        params.append('categories', categories.join(','));
      }
      
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      
      const response = await fetch(`/api/wordpress/posts?${params}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to load posts');
      }
      return response.json();
    },
  });

  // Fetch tags for the tag cloud
  const {
    data: tagsData,
    isLoading: isLoadingTags,
  } = useQuery({
    queryKey: ['/api/wordpress/tags'],
    queryFn: async () => {
      const response = await fetch('/api/wordpress/tags');
      if (!response.ok) {
        return [];
      }
      return response.json();
    },
    enabled: showTags,
  });
  
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo(0, 0); // Scroll to top on page change
  };
  
  // Function to truncate text and add ellipsis
  const truncateText = (text: string, length: number): string => {
    if (!text) return '';
    
    // First remove any HTML tags
    const strippedText = text.replace(/<\/?[^>]+(>|$)/g, '');
    
    if (strippedText.length <= length) return strippedText;
    
    return strippedText.substring(0, length) + '...';
  };
  
  // Generate pagination items
  const renderPagination = () => {
    if (!data || !showPagination) return null;
    
    const totalPages = data.totalPages || 1;
    if (totalPages <= 1) return null;
    
    const paginationItems = [];
    
    // Always show first page
    paginationItems.push(
      <PaginationItem key="first">
        <PaginationLink 
          onClick={() => handlePageChange(1)}
          isActive={currentPage === 1}
        >
          1
        </PaginationLink>
      </PaginationItem>
    );
    
    // Show ellipsis if needed
    if (currentPage > 3) {
      paginationItems.push(
        <PaginationItem key="ellipsis1">
          <span className="px-4 py-2">...</span>
        </PaginationItem>
      );
    }
    
    // Show pages around current page
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      if (i === 1 || i === totalPages) continue; // Skip first and last as they're always shown
      
      paginationItems.push(
        <PaginationItem key={i}>
          <PaginationLink 
            onClick={() => handlePageChange(i)}
            isActive={currentPage === i}
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }
    
    // Show ellipsis if needed
    if (currentPage < totalPages - 2) {
      paginationItems.push(
        <PaginationItem key="ellipsis2">
          <span className="px-4 py-2">...</span>
        </PaginationItem>
      );
    }
    
    // Always show last page if it's not the first page
    if (totalPages > 1) {
      paginationItems.push(
        <PaginationItem key="last">
          <PaginationLink 
            onClick={() => handlePageChange(totalPages)}
            isActive={currentPage === totalPages}
          >
            {totalPages}
          </PaginationLink>
        </PaginationItem>
      );
    }
    
    return (
      <Pagination className="my-6">
        <PaginationContent>
          {currentPage > 1 && (
            <PaginationItem>
              <PaginationPrevious onClick={() => handlePageChange(currentPage - 1)} />
            </PaginationItem>
          )}
          
          {paginationItems}
          
          {currentPage < totalPages && (
            <PaginationItem>
              <PaginationNext onClick={() => handlePageChange(currentPage + 1)} />
            </PaginationItem>
          )}
        </PaginationContent>
      </Pagination>
    );
  };
  
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-2" />
        <p className="text-muted-foreground">Loading blog posts...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <Alert variant="destructive" className="my-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error instanceof Error ? error.message : 'An error occurred while loading blog posts'}
        </AlertDescription>
      </Alert>
    );
  }
  
  const posts = data?.posts || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        
        {showSearch && (
          <form onSubmit={handleSearch} className="flex w-full md:w-auto gap-2">
            <Input
              type="text"
              placeholder="Search posts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="md:w-60"
            />
            <Button type="submit" variant="outline" size="icon">
              <Search className="h-4 w-4" />
            </Button>
          </form>
        )}
      </div>
      
      {searchQuery && (
        <div className="flex items-center">
          <p className="text-sm text-muted-foreground">
            Search results for: <span className="font-medium text-foreground">"{searchQuery}"</span>
          </p>
          <Button 
            variant="ghost" 
            size="sm" 
            className="ml-2 h-7 px-2"
            onClick={() => {
              setSearchQuery('');
              setSearchTerm('');
              setCurrentPage(1);
            }}
          >
            Clear
          </Button>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.length > 0 ? (
          posts.map((post: any) => (
            <Card key={post.id} className="overflow-hidden h-full flex flex-col">
              {post.featuredImage && (
                <div className="relative h-48 overflow-hidden">
                  <img 
                    src={post.featuredImage} 
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform hover:scale-105 duration-200"
                  />
                </div>
              )}
              
              <CardHeader className="flex-none">
                <CardTitle className="line-clamp-2">
                  <Link href={`/blog/${post.slug}`} className="hover:text-primary transition-colors">
                    {post.title}
                  </Link>
                </CardTitle>
                
                <CardDescription className="flex items-center mt-2">
                  <Clock className="h-3 w-3 mr-1" />
                  <time dateTime={post.date}>
                    {formatDistanceToNow(new Date(post.date), { addSuffix: true })}
                  </time>
                  
                  {post.author && (
                    <>
                      <span className="mx-2">•</span>
                      <span>By {post.author.name}</span>
                    </>
                  )}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="flex-grow">
                <div 
                  className="text-sm text-muted-foreground line-clamp-3"
                  dangerouslySetInnerHTML={{ __html: truncateText(post.excerpt, 180) }}
                />
              </CardContent>
              
              <CardFooter className="flex-none pt-0">
                <Link 
                  href={`/blog/${post.slug}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Read More
                </Link>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-full">
            <Alert className="bg-muted">
              <AlertTitle>No posts found</AlertTitle>
              <AlertDescription>
                {searchQuery 
                  ? `No posts matching "${searchQuery}" were found. Try a different search term.` 
                  : "No posts are currently available."}
              </AlertDescription>
            </Alert>
          </div>
        )}
      </div>
      
      {renderPagination()}
      
      {showTags && tagsData && tagsData.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center mb-3">
            <Tag className="h-4 w-4 mr-2" />
            <h2 className="text-lg font-medium">Tags</h2>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {tagsData.map((tag: any) => (
              <Link 
                key={tag.id}
                href={`/blog?tag=${tag.id}`}
                className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary/10 text-primary hover:bg-primary/20"
              >
                {tag.name}
                {tag.count > 0 && (
                  <Badge variant="outline" className="ml-2 h-5 min-w-[20px] px-1">
                    {tag.count}
                  </Badge>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}