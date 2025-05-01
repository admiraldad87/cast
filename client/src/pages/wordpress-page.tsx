import React from 'react';
import { useParams, useLocation } from 'wouter';
import { Helmet } from 'react-helmet';
import { Container } from '@/components/ui/container';
import WordPressContent from '@/components/wordpress/wordpress-content';
import MainLayout from '@/components/layout/main-layout';
import { useQuery } from '@tanstack/react-query';

export default function WordPressPage() {
  const params = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const slug = params?.slug;
  
  // Fetch page metadata for title and description
  const { data: pageData, isLoading, error } = useQuery({
    queryKey: [`/api/wordpress/pages/${slug}`],
    queryFn: async () => {
      if (!slug) return null;
      
      try {
        const response = await fetch(`/api/wordpress/pages/${slug}`);
        if (!response.ok) {
          if (response.status === 404) {
            setLocation('/404');
            return null;
          }
          throw new Error('Failed to load page');
        }
        return response.json();
      } catch (err) {
        console.error('Error fetching page:', err);
        throw err;
      }
    },
    enabled: !!slug,
  });
  
  if (!slug) {
    setLocation('/404');
    return null;
  }
  
  return (
    <MainLayout>
      <Helmet>
        <title>{pageData?.title || slug} | OurCasts</title>
        <meta 
          name="description" 
          content={pageData?.excerpt?.replace(/<[^>]*>/g, '').substring(0, 160) || 'WordPress page'} 
        />
      </Helmet>
      
      <Container className="py-8">
        <WordPressContent 
          type="page" 
          slug={slug} 
          showAuthor={false}
          showDate={false}
        />
      </Container>
    </MainLayout>
  );
}