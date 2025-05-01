import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import Link from '@/components/ui/link';

interface WordPressContentProps {
  type: 'post' | 'page';
  slug: string;
  showFeaturedImage?: boolean;
  showMetadata?: boolean;
}

interface WordPressAuthor {
  id: number;
  name: string;
  avatar: string | null;
}

interface WordPressPost {
  id: number;
  title: string;
  slug: string;
  date: string;
  modified: string;
  content: string;
  excerpt: string;
  featuredImage: string | null;
  author: WordPressAuthor | null;
  categories: number[];
  tags: number[];
}

export default function WordPressContent({
  type,
  slug,
  showFeaturedImage = true,
  showMetadata = true,
}: WordPressContentProps) {
  const {
    data: content,
    isLoading,
    error,
  } = useQuery({
    queryKey: [`/api/wordpress/${type}s/${slug}`],
    queryFn: async () => {
      const res = await fetch(`/api/wordpress/${type}s/${slug}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch WordPress ${type}`);
      }
      return await res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !content) {
    return (
      <Alert variant="destructive">
        <ExclamationTriangleIcon className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          {error instanceof Error
            ? error.message
            : `Unable to load ${type} content`}
        </AlertDescription>
      </Alert>
    );
  }

  const post = content as WordPressPost;
  const formattedDate = new Date(post.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>

        {showMetadata && (
          <div className="flex items-center gap-x-4 text-sm text-muted-foreground">
            {post.author && (
              <div className="flex items-center gap-x-2">
                {post.author.avatar && (
                  <img
                    src={post.author.avatar}
                    alt={post.author.name}
                    className="h-8 w-8 rounded-full"
                  />
                )}
                <span>{post.author.name}</span>
              </div>
            )}
            <time dateTime={post.date}>{formattedDate}</time>
          </div>
        )}
      </header>

      {showFeaturedImage && post.featuredImage && (
        <div className="overflow-hidden rounded-lg">
          <img
            src={post.featuredImage}
            alt={post.title}
            className="w-full h-auto object-cover"
          />
        </div>
      )}

      <div
        className="prose max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />

      {type === 'post' && (
        <footer className="mt-8 border-t pt-4">
          <Link href="/blog" className="text-sm text-primary hover:underline">
            ← Back to all posts
          </Link>
        </footer>
      )}
    </article>
  );
}