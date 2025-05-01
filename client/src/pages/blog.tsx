import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import WordPressPostsList from '@/components/wordpress/wordpress-posts-list';

export default function Blog() {
  // Fetch SEO metadata for the blog page
  const { data: seoData } = useQuery({
    queryKey: ['/api/seo/by-route'],
    queryFn: async () => {
      const res = await fetch('/api/seo/by-route?route=/blog');
      if (!res.ok) {
        return null;
      }
      return await res.json();
    },
  });

  return (
    <>
      <Helmet>
        <title>{seoData?.title || 'Blog | OurCasts'}</title>
        <meta
          name="description"
          content={
            seoData?.description ||
            'Stay up-to-date with the latest news, guides, and stories from OurCasts.'
          }
        />
      </Helmet>

      <div className="container max-w-7xl mx-auto px-4 py-8">
        <div className="space-y-4 mb-8">
          <h1 className="text-4xl font-bold tracking-tight">Blog</h1>
          <p className="text-lg text-muted-foreground">
            News, guides, and updates from the OurCasts community
          </p>
        </div>

        <WordPressPostsList
          perPage={9}
          showExcerpt={true}
          showAuthor={true}
          showDate={true}
          showFeaturedImage={true}
        />
      </div>
    </>
  );
}