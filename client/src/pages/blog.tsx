import React from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Container } from '@/components/ui/container';
import WordPressPostsList from '@/components/wordpress/wordpress-posts-list';
import MainLayout from '@/components/layout/main-layout';

export default function BlogPage() {
  // Parse query parameters
  const [location] = useLocation();
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  const categoryId = searchParams.get('category');
  const tagId = searchParams.get('tag');
  
  // Fetch category name if category is specified
  const { data: categoryData } = useQuery({
    queryKey: ['/api/wordpress/categories'],
    queryFn: async () => {
      if (!categoryId) return null;
      
      const response = await fetch('/api/wordpress/categories');
      if (!response.ok) return null;
      
      const categories = await response.json();
      return categories.find((cat: any) => cat.id.toString() === categoryId) || null;
    },
    enabled: !!categoryId,
  });
  
  // Fetch tag name if tag is specified
  const { data: tagData } = useQuery({
    queryKey: ['/api/wordpress/tags'],
    queryFn: async () => {
      if (!tagId) return null;
      
      const response = await fetch('/api/wordpress/tags');
      if (!response.ok) return null;
      
      const tags = await response.json();
      return tags.find((tag: any) => tag.id.toString() === tagId) || null;
    },
    enabled: !!tagId,
  });
  
  // Generate page title
  let pageTitle = 'Blog';
  let pageDescription = 'Latest news, tips, and updates';
  
  if (categoryData) {
    pageTitle = `${categoryData.name} - Blog`;
    pageDescription = `Posts in the ${categoryData.name} category`;
  } else if (tagData) {
    pageTitle = `${tagData.name} - Blog`;
    pageDescription = `Posts tagged with ${tagData.name}`;
  }
  
  return (
    <MainLayout>
      <Helmet>
        <title>{pageTitle} | OurCasts</title>
        <meta name="description" content={pageDescription} />
      </Helmet>
      
      <Container className="py-8">
        <WordPressPostsList
          title={pageTitle}
          description={pageDescription}
          categories={categoryId ? [parseInt(categoryId, 10)] : []}
          showSearch={true}
          showTags={true}
          showPagination={true}
        />
      </Container>
    </MainLayout>
  );
}