import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import Link from '@/components/ui/link';

interface WordPressPostsListProps {
  searchTerm?: string;
  categoryId?: number;
  tagId?: number;
  perPage?: number;
}

const WordPressPostsList: React.FC<WordPressPostsListProps> = ({
  searchTerm = '',
  categoryId,
  tagId,
  perPage = 9,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/wordpress/posts', currentPage, perPage, searchTerm, categoryId, tagId],
    queryFn: async () => {
      let url = `/api/wordpress/posts?page=${currentPage}&per_page=${perPage}`;
      
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      if (categoryId) url += `&category=${categoryId}`;
      if (tagId) url += `&tag=${tagId}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch posts');
      }
      return response.json();
    },
  });
  
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top when changing pages
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, index) => (
          <Card key={index} className="overflow-hidden">
            <Skeleton className="h-48 w-full" />
            <CardContent className="p-4">
              <Skeleton className="h-6 w-5/6 mb-2" />
              <Skeleton className="h-4 w-full mb-1" />
              <Skeleton className="h-4 w-4/5" />
            </CardContent>
            <CardFooter className="p-4 pt-0 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-4 w-16" />
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }
  
  if (error) {
    return (
      <Alert variant="destructive" className="mb-6">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {error instanceof Error 
            ? error.message 
            : 'Failed to load blog posts. Please try again later.'}
        </AlertDescription>
      </Alert>
    );
  }
  
  if (!data || !data.posts || data.posts.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-medium mb-2">No posts found</h3>
        <p className="text-muted-foreground">
          {searchTerm 
            ? `No posts match your search for "${searchTerm}".` 
            : categoryId 
              ? 'No posts found in this category.' 
              : 'No blog posts have been published yet.'}
        </p>
      </div>
    );
  }
  
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.posts.map((post: any) => (
          <Card key={post.id} className="overflow-hidden flex flex-col h-full">
            {post.featuredImage && (
              <div className="relative h-48 overflow-hidden">
                <Link href={`/blog/${post.slug}`}>
                  <img
                    src={post.featuredImage}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform hover:scale-105"
                  />
                </Link>
              </div>
            )}
            <CardContent className="p-4 flex-grow">
              <Link href={`/blog/${post.slug}`}>
                <h3 className="text-xl font-bold mb-2 hover:text-primary transition-colors">
                  {post.title}
                </h3>
              </Link>
              <div 
                className="text-muted-foreground line-clamp-3"
                dangerouslySetInnerHTML={{ 
                  __html: post.excerpt || post.content.substring(0, 150) + '...' 
                }}
              />
            </CardContent>
            <CardFooter className="p-4 pt-0 border-t flex justify-between items-center">
              {post.author ? (
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={post.author.avatar} alt={post.author.name} />
                    <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm text-muted-foreground truncate max-w-[120px]">
                    {post.author.name}
                  </span>
                </div>
              ) : (
                <div />
              )}
              
              {post.date && (
                <span className="text-xs text-muted-foreground">
                  {format(new Date(post.date), 'MMM d, yyyy')}
                </span>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
      
      {data.totalPages > 1 && (
        <Pagination className="mt-8">
          <PaginationContent>
            {currentPage > 1 && (
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="cursor-pointer"
                />
              </PaginationItem>
            )}
            
            {[...Array(Math.min(5, data.totalPages))].map((_, i) => {
              let pageNum: number;
              
              // Calculate which page numbers to show
              if (data.totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= data.totalPages - 2) {
                pageNum = data.totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              
              // Only render if pageNum is valid
              if (pageNum > 0 && pageNum <= data.totalPages) {
                return (
                  <PaginationItem key={pageNum}>
                    <PaginationLink
                      onClick={() => handlePageChange(pageNum)}
                      isActive={pageNum === currentPage}
                      className="cursor-pointer"
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                );
              }
              return null;
            })}
            
            {currentPage < data.totalPages && (
              <PaginationItem>
                <PaginationNext 
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="cursor-pointer"
                />
              </PaginationItem>
            )}
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
};

export default WordPressPostsList;