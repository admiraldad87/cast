import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import Link from '@/components/ui/link';
import { Calendar, User } from 'lucide-react';

interface WordPressPostsListProps {
  perPage?: number;
  categories?: number[];
  tags?: number[];
  showExcerpt?: boolean;
  showAuthor?: boolean;
  showDate?: boolean;
  showFeaturedImage?: boolean;
}

interface WordPressPostListItem {
  id: number;
  title: string;
  slug: string;
  date: string;
  excerpt: string;
  featuredImage: string | null;
  author: {
    id: number;
    name: string;
    avatar: string | null;
  } | null;
}

export function WordPressPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-center space-x-2 mt-8">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
      >
        Previous
      </Button>
      
      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
        // Show pages around current page
        let pageToShow = i + 1;
        if (totalPages > 5) {
          if (currentPage > 3) {
            pageToShow = currentPage - 2 + i;
          }
          if (currentPage > totalPages - 2) {
            pageToShow = totalPages - 4 + i;
          }
        }
        return (
          <Button
            key={pageToShow}
            variant={currentPage === pageToShow ? "default" : "outline"}
            size="sm"
            onClick={() => onPageChange(pageToShow)}
            disabled={currentPage === pageToShow}
          >
            {pageToShow}
          </Button>
        );
      })}
      
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
      >
        Next
      </Button>
    </div>
  );
}

export default function WordPressPostsList({
  perPage = 10,
  categories = [],
  tags = [],
  showExcerpt = true,
  showAuthor = true,
  showDate = true,
  showFeaturedImage = true,
}: WordPressPostsListProps) {
  const [page, setPage] = React.useState(1);
  
  const {
    data,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['/api/wordpress/posts', page, perPage, categories.join(','), tags.join(',')],
    queryFn: async () => {
      const categoryParam = categories.length > 0 ? `&categories=${categories.join(',')}` : '';
      const tagParam = tags.length > 0 ? `&tags=${tags.join(',')}` : '';
      
      const res = await fetch(`/api/wordpress/posts?page=${page}&perPage=${perPage}${categoryParam}${tagParam}`);
      if (!res.ok) {
        throw new Error('Failed to fetch WordPress posts');
      }
      return await res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert variant="destructive">
        <ExclamationTriangleIcon className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error instanceof Error
            ? error.message
            : 'Unable to load WordPress posts'}
        </AlertDescription>
      </Alert>
    );
  }

  const { posts, total, page: currentPage, perPage: postsPerPage } = data;
  const totalPages = Math.ceil(total / postsPerPage);

  if (!posts || posts.length === 0) {
    return (
      <Alert>
        <AlertTitle>No Posts Found</AlertTitle>
        <AlertDescription>
          There are no posts available that match your criteria.
        </AlertDescription>
      </Alert>
    );
  }

  const stripHtmlTags = (html: string) => {
    return html.replace(/<\/?[^>]+(>|$)/g, '');
  };

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post: WordPressPostListItem) => {
          const formattedDate = new Date(post.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });
          
          return (
            <Card key={post.id} className="flex flex-col h-full">
              {showFeaturedImage && post.featuredImage && (
                <div className="aspect-video w-full overflow-hidden">
                  <img
                    src={post.featuredImage}
                    alt={post.title}
                    className="object-cover w-full h-full"
                  />
                </div>
              )}
              
              <CardHeader>
                <CardTitle className="line-clamp-2">
                  <Link href={`/blog/${post.slug}`} className="hover:text-primary transition-colors">
                    {post.title}
                  </Link>
                </CardTitle>
                
                {(showAuthor || showDate) && (
                  <CardDescription className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mt-2">
                    {showAuthor && post.author && (
                      <div className="flex items-center">
                        <User className="mr-1 h-3 w-3" />
                        <span>{post.author.name}</span>
                      </div>
                    )}
                    
                    {showDate && (
                      <div className="flex items-center">
                        <Calendar className="mr-1 h-3 w-3" />
                        <span>{formattedDate}</span>
                      </div>
                    )}
                  </CardDescription>
                )}
              </CardHeader>
              
              {showExcerpt && (
                <CardContent className="flex-grow">
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {stripHtmlTags(post.excerpt)}
                  </p>
                </CardContent>
              )}
              
              <CardFooter className="pt-0">
                <Button asChild variant="ghost" size="sm" className="mt-auto">
                  <Link href={`/blog/${post.slug}`}>
                    Read More
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      
      {totalPages > 1 && (
        <WordPressPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}