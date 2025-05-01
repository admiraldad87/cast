import React from 'react';
import { useParams } from 'wouter';
import { Helmet } from 'react-helmet';
import MainLayout from '@/components/layout/main-layout';
import { Container } from '@/components/ui/container';
import WordPressContent from '@/components/wordpress/wordpress-content';
import { useQuery } from '@tanstack/react-query';

export default function WordPressPage() {
  const { slug } = useParams<{ slug: string }>();
  
  // Fetch page metadata for SEO
  const { data: pageMeta } = useQuery({
    queryKey: [`/api/wordpress/pages/${slug}/meta`],
    queryFn: async () => {
      const response = await fetch(`/api/wordpress/pages/${slug}/meta`);
      if (!response.ok) {
        return { title: '', description: '', featuredImage: '' };
      }
      return response.json();
    },
  });
  
  return (
    <MainLayout>
      <Helmet>
        <title>{pageMeta?.title ? `${pageMeta.title} | OurCasts` : `Page | OurCasts`}</title>
        <meta 
          name="description" 
          content={pageMeta?.description || 'OurCasts - The best way to track and share creek information.'}
        />
        {pageMeta?.featuredImage && (
          <meta property="og:image" content={pageMeta.featuredImage} />
        )}
      </Helmet>
      
      <Container className="py-12">
        <div className="max-w-4xl mx-auto">
          <WordPressContent type="page" slug={slug} showAuthor={false} showDate={false} />
        </div>
      </Container>
    </MainLayout>
  );
}