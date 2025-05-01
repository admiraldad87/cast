import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import Link from '@/components/ui/link';
import WordPressContent from '@/components/wordpress/wordpress-content';

export default function BlogPost() {
  // Get the slug from the URL
  const [, params] = useRoute('/blog/:slug');
  const slug = params?.slug || '';

  // Fetch the post data
  const {
    data: post,
    isLoading,
    error,
  } = useQuery({
    queryKey: [`/api/wordpress/posts/${slug}`],
    queryFn: async () => {
      if (!slug) {
        throw new Error('Post slug is required');
      }
      const res = await fetch(`/api/wordpress/posts/${slug}`);
      if (res.status === 404) {
        throw new Error('Post not found');
      }
      if (!res.ok) {
        throw new Error('Failed to fetch post');
      }
      return await res.json();
    },
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-12 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-12">
        <Alert variant="destructive">
          <ExclamationTriangleIcon className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : 'Failed to load post'}
          </AlertDescription>
        </Alert>
        <div className="mt-6">
          <Button asChild variant="outline">
            <Link href="/blog">Back to Blog</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{post.title} | OurCasts Blog</title>
        <meta
          name="description"
          content={post.excerpt.replace(/<\/?[^>]+(>|$)/g, '').substring(0, 160)}
        />
      </Helmet>

      <div className="container max-w-4xl mx-auto px-4 py-12">
        <WordPressContent type="post" slug={slug} />

        <div className="mt-8 border-t pt-4">
          <Button asChild variant="outline">
            <Link href="/blog">
              ← Back to Blog
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}