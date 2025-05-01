import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface WordPressContentProps {
  type: 'post' | 'page';
  slug: string;
  showAuthor?: boolean;
  showDate?: boolean;
}

const WordPressContent: React.FC<WordPressContentProps> = ({
  type,
  slug,
  showAuthor = true,
  showDate = true,
}) => {
  const { data, isLoading, error } = useQuery({
    queryKey: [`/api/wordpress/${type}s/${slug}`],
    queryFn: async () => {
      const response = await fetch(`/api/wordpress/${type}s/${slug}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`${type.charAt(0).toUpperCase() + type.slice(1)} not found`);
        }
        throw new Error(`Failed to fetch ${type}`);
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-3/4 rounded-lg" />
        {showAuthor && (
          <div className="flex items-center gap-3 mt-6">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div>
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-3 w-32 mt-1 rounded" />
            </div>
          </div>
        )}
        <div className="space-y-3 mt-6">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
          <Skeleton className="h-40 w-full rounded-lg mt-4" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-5/6 rounded" />
          <Skeleton className="h-4 w-full rounded" />
        </div>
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
            : `Failed to load ${type}. Please try again later.`}
        </AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return (
      <Alert variant="destructive" className="mb-6">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {`${type.charAt(0).toUpperCase() + type.slice(1)} not found.`}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <article className="prose prose-slate dark:prose-invert max-w-none">
      <h1 className="text-3xl md:text-4xl font-bold mb-6">{data.title}</h1>
      
      {showAuthor && data.author && (
        <div className="flex items-center gap-3 mb-6">
          <Avatar className="h-10 w-10">
            <AvatarImage src={data.author.avatar} alt={data.author.name} />
            <AvatarFallback>{data.author.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{data.author.name}</div>
            {showDate && data.date && (
              <time className="text-sm text-muted-foreground">
                {format(new Date(data.date), 'MMMM d, yyyy')}
              </time>
            )}
          </div>
        </div>
      )}
      
      {!showAuthor && showDate && data.date && (
        <div className="text-sm text-muted-foreground mb-6">
          <time>
            {format(new Date(data.date), 'MMMM d, yyyy')}
          </time>
        </div>
      )}
      
      {data.featuredImage && (
        <div className="my-6">
          <img 
            src={data.featuredImage} 
            alt={`Featured image for ${data.title}`}
            className="w-full h-auto rounded-lg"
          />
        </div>
      )}
      
      <div 
        className="wordpress-content" 
        dangerouslySetInnerHTML={{ __html: data.content }} 
      />
    </article>
  );
};

export default WordPressContent;