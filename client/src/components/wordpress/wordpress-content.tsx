import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, ClockIcon } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import Link from '@/components/ui/link';

interface WordPressContentProps {
  type: 'post' | 'page';
  slug: string;
  showAuthor?: boolean;
  showDate?: boolean;
}

export default function WordPressContent({
  type,
  slug,
  showAuthor = true,
  showDate = true,
}: WordPressContentProps) {
  const {
    data: content,
    isLoading,
    error,
  } = useQuery({
    queryKey: [`/api/wordpress/${type === 'post' ? 'posts' : 'pages'}/${slug}`],
    queryFn: async () => {
      const response = await fetch(`/api/wordpress/${type === 'post' ? 'posts' : 'pages'}/${slug}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to load content');
      }
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-2" />
        <p className="text-muted-foreground">Loading content...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className="my-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error instanceof Error ? error.message : 'An error occurred while loading content'}
        </AlertDescription>
      </Alert>
    );
  }

  if (!content) {
    return (
      <Alert className="my-4 bg-muted">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Content not found</AlertTitle>
        <AlertDescription>
          The requested content could not be found.
        </AlertDescription>
      </Alert>
    );
  }

  const contentDate = content.date ? new Date(content.date) : null;

  // Create a function to sanitize the content (optional - WordPress usually handles this)
  const renderSafeHTML = (html: string) => {
    return { __html: html };
  };

  // You can add custom styling for WordPress content
  const contentStyles = {
    // Images should be responsive
    img: 'max-w-full h-auto rounded-md',
    // Style blockquotes
    blockquote: 'border-l-4 border-primary pl-4 italic my-4',
    // Style headings
    h2: 'text-2xl font-bold mt-6 mb-3',
    h3: 'text-xl font-bold mt-5 mb-2',
    h4: 'text-lg font-bold mt-4 mb-2',
    // Style paragraphs
    p: 'my-4',
    // Style lists
    ul: 'list-disc pl-6 my-4',
    ol: 'list-decimal pl-6 my-4',
    li: 'mb-1',
    // Style links
    a: 'text-primary hover:text-primary/80 underline',
  };

  return (
    <article className="max-w-4xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold">{content.title}</h1>
        
        {showDate && contentDate && (
          <div className="flex items-center mt-2 text-muted-foreground">
            <ClockIcon className="h-4 w-4 mr-1" />
            <time dateTime={contentDate.toISOString()} title={format(contentDate, 'PPP')}>
              {formatDistanceToNow(contentDate, { addSuffix: true })}
            </time>
          </div>
        )}
        
        {showAuthor && content.author && (
          <div className="flex items-center mt-3">
            {content.author.avatar && (
              <img 
                src={content.author.avatar} 
                alt={content.author.name} 
                className="w-8 h-8 rounded-full mr-2 object-cover"
              />
            )}
            <span className="text-sm">
              By <span className="font-medium">{content.author.name}</span>
            </span>
          </div>
        )}
      </header>
      
      {content.featuredImage && (
        <figure className="my-6">
          <img 
            src={content.featuredImage} 
            alt={content.title}
            className="w-full h-auto rounded-lg shadow-md"
          />
        </figure>
      )}
      
      <div 
        className="prose prose-lg max-w-none prose-headings:text-foreground prose-p:text-foreground/90 prose-a:text-primary"
        dangerouslySetInnerHTML={renderSafeHTML(content.content)} 
      />
      
      {type === 'post' && (
        <footer className="mt-8 pt-4 border-t">
          <div className="flex flex-wrap gap-2 mb-4">
            {content.tags && content.tags.length > 0 && (
              <>
                <span className="text-sm text-muted-foreground">Tags:</span>
                {content.tags.map((tag: number) => (
                  <Link 
                    key={tag}
                    href={`/blog?tag=${tag}`}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20"
                  >
                    {tag}
                  </Link>
                ))}
              </>
            )}
          </div>
        </footer>
      )}
    </article>
  );
}