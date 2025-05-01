import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export type WordPressPostContent = {
  id: number;
  title: string;
  slug: string;
  date: string;
  modified: string;
  content: string;
  excerpt: string;
  featuredImage: { url: string; alt: string } | null;
  author: {
    id: number;
    name: string;
    avatar: string | null;
  } | null;
  categories: number[];
  tags: number[];
};

export type WordPressPageContent = {
  id: number;
  title: string;
  slug: string;
  content: string;
  modified: string;
  parent: number;
  template: string;
  featuredImage: { url: string; alt: string } | null;
  author: {
    id: number;
    name: string;
    avatar: string | null;
  } | null;
};

interface WordPressContentProps {
  type: 'post' | 'page';
  slug: string;
  className?: string;
}

/**
 * WordPress Content Component
 * 
 * This component fetches and displays WordPress content (posts or pages) 
 * while maintaining our application's styling and layout.
 */
const WordPressContent: React.FC<WordPressContentProps> = ({ 
  type, 
  slug,
  className = '' 
}) => {
  const { toast } = useToast();
  
  const { data, isLoading, error } = useQuery<WordPressPostContent | WordPressPageContent>({
    queryKey: [`/api/wordpress/${type}s/${slug}`],
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  
  React.useEffect(() => {
    if (error) {
      toast({
        title: `Error loading ${type}`,
        description: `Could not load the ${type}: ${(error as Error).message}`,
        variant: 'destructive',
      });
    }
  }, [error, toast, type]);
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!data) {
    return (
      <div className="bg-muted/50 rounded-lg p-6 text-center">
        <h2 className="text-xl font-semibold mb-2">Content Not Found</h2>
        <p className="text-muted-foreground">
          The {type} you're looking for could not be found.
        </p>
      </div>
    );
  }
  
  return (
    <article className={`wordpress-content ${className}`}>
      <header className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{data.title}</h1>
        {type === 'post' && 'date' in data && (
          <div className="flex items-center text-sm text-muted-foreground">
            <time dateTime={data.date}>
              {new Date(data.date).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </time>
            {data.author && (
              <>
                <span className="mx-2">•</span>
                <span>By {data.author.name}</span>
              </>
            )}
          </div>
        )}
      </header>
      
      {data.featuredImage && (
        <div className="mb-6">
          <img 
            src={data.featuredImage.url}
            alt={data.featuredImage.alt}
            className="w-full h-auto rounded-lg object-cover"
          />
        </div>
      )}
      
      <div 
        className="prose prose-lg max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: data.content }}
      />
    </article>
  );
};

export default WordPressContent;