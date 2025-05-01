import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Calendar, User } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import type { WordPressPostContent } from './wordpress-content';

interface WordPressPostsResponse {
  posts: WordPressPostContent[];
  pagination: {
    page: number;
    perPage: number;
    totalPosts: number;
    totalPages: number;
  };
}

interface WordPressPostsListProps {
  title?: string;
  perPage?: number;
  categories?: number[];
  tags?: number[];
  search?: string;
  showFeaturedImage?: boolean;
  showExcerpt?: boolean;
  showMetadata?: boolean;
  className?: string;
}

/**
 * WordPress Posts List Component
 * 
 * This component fetches and displays a list of WordPress posts 
 * while maintaining our application's styling and layout.
 */
const WordPressPostsList: React.FC<WordPressPostsListProps> = ({
  title = 'Blog Posts',
  perPage = 6,
  categories = [],
  tags = [],
  search = '',
  showFeaturedImage = true,
  showExcerpt = true,
  showMetadata = true,
  className = '',
}) => {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [page, setPage] = React.useState(1);
  
  // Build query parameters
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());
  queryParams.append('perPage', perPage.toString());
  
  if (search) queryParams.append('search', search);
  if (categories.length) queryParams.append('categories', categories.join(','));
  if (tags.length) queryParams.append('tags', tags.join(','));
  
  const queryKey = [`/api/wordpress/posts?${queryParams.toString()}`];
  
  const { data, isLoading, error } = useQuery<WordPressPostsResponse>({
    queryKey,
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  
  React.useEffect(() => {
    if (error) {
      toast({
        title: 'Error loading posts',
        description: `Could not load WordPress posts: ${(error as Error).message}`,
        variant: 'destructive',
      });
    }
  }, [error, toast]);
  
  // Handle page navigation
  const handlePreviousPage = () => {
    if (page > 1) {
      setPage(page - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  
  const handleNextPage = () => {
    if (data && page < data.pagination.totalPages) {
      setPage(page + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  
  // Navigate to the post detail
  const navigateToPost = (slug: string) => {
    navigate(`/blog/${slug}`);
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!data || data.posts.length === 0) {
    return (
      <div className="bg-muted/50 rounded-lg p-6 text-center">
        <h2 className="text-xl font-semibold mb-2">No Posts Found</h2>
        <p className="text-muted-foreground">
          No posts were found matching your criteria.
        </p>
      </div>
    );
  }
  
  return (
    <div className={`wordpress-posts-list ${className}`}>
      {title && <h2 className="text-3xl font-bold mb-8">{title}</h2>}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {data.posts.map((post) => (
          <Card 
            key={post.id} 
            className="overflow-hidden flex flex-col h-full transition-all duration-200 hover:shadow-md"
          >
            {showFeaturedImage && post.featuredImage && (
              <div className="aspect-video overflow-hidden">
                <img
                  src={post.featuredImage.url}
                  alt={post.featuredImage.alt}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                  loading="lazy"
                />
              </div>
            )}
            
            <CardHeader>
              <h3 
                className="text-xl font-semibold hover:text-primary cursor-pointer transition-colors"
                onClick={() => navigateToPost(post.slug)}
              >
                {post.title}
              </h3>
              
              {showMetadata && (
                <div className="flex flex-wrap items-center text-sm text-muted-foreground gap-4 mt-2">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    <time dateTime={post.date}>
                      {new Date(post.date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </time>
                  </div>
                  
                  {post.author && (
                    <div className="flex items-center">
                      <User className="h-4 w-4 mr-1" />
                      <span>{post.author.name}</span>
                    </div>
                  )}
                </div>
              )}
            </CardHeader>
            
            {showExcerpt && (
              <CardContent>
                <div 
                  className="text-muted-foreground line-clamp-3"
                  dangerouslySetInnerHTML={{ __html: post.excerpt }}
                />
              </CardContent>
            )}
            
            <CardFooter className="mt-auto">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => navigateToPost(post.slug)}
                className="mt-4"
              >
                Read More
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
      
      {/* Pagination */}
      {data.pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <Button
            variant="outline"
            onClick={handlePreviousPage}
            disabled={page === 1}
          >
            Previous
          </Button>
          
          <span className="text-sm">
            Page {page} of {data.pagination.totalPages}
          </span>
          
          <Button
            variant="outline"
            onClick={handleNextPage}
            disabled={page >= data.pagination.totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default WordPressPostsList;