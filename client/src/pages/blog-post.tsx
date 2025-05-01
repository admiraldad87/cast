import React from 'react';
import { useRoute, useLocation } from 'wouter';
import MainLayout from '@/components/layout/main-layout';
import WordPressContent from '@/components/wordpress/wordpress-content';
import { Button } from '@/components/ui/button';
import { Calendar, User, Tag, ArrowLeft } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';

interface CategoryInfo {
  id: number;
  name: string;
  slug: string;
}

export default function BlogPostPage() {
  const [match, params] = useRoute('/blog/:slug');
  const [, navigate] = useLocation();
  const slug = params?.slug || '';
  
  // Fetch category information for the post tags
  const { data: categories } = useQuery<CategoryInfo[]>({
    queryKey: ['/api/wordpress/categories'],
    retry: 1,
    staleTime: 30 * 60 * 1000, // 30 minutes
    enabled: match,
  });
  
  // Get category names for display
  const getCategoryNames = (categoryIds: number[] = []) => {
    if (!categories) return [];
    return categoryIds.map(id => {
      const category = categories.find(c => c.id === id);
      return category ? category.name : '';
    }).filter(Boolean);
  };
  
  // Handle back button
  const handleGoBack = () => {
    navigate('/blog');
  };
  
  if (!match) {
    return null;
  }
  
  return (
    <MainLayout>
      <div className="container max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="mb-6 flex items-center gap-2"
          onClick={handleGoBack}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Button>
        
        <div className="wordpress-post bg-card rounded-lg shadow-md p-6 md:p-8">
          <WordPressContent
            type="post"
            slug={slug}
            className="blog-post-content"
          />
          
          {/* This content will be displayed below the WordPress content */}
          <div className="related-content mt-12 pt-8 border-t border-border">
            <h3 className="text-xl font-bold mb-4">Related Creek Casts</h3>
            <p className="text-muted-foreground">Discover fishing casts related to this article from our community.</p>
            
            {/* Here you would fetch and display related casts from your OurCasts platform */}
            <div className="bg-muted/30 rounded-lg p-6 text-center mt-4">
              <p className="text-muted-foreground">
                OurCasts related content integration point - creeks, casts, and user content that matches this blog post's topics will appear here.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}