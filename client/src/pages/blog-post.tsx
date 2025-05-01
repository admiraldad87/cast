import React from 'react';
import { useParams, useLocation } from 'wouter';
import { Helmet } from 'react-helmet';
import { Container } from '@/components/ui/container';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';
import WordPressContent from '@/components/wordpress/wordpress-content';
import MainLayout from '@/components/layout/main-layout';
import Link from '@/components/ui/link';

export default function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const slug = params?.slug;
  
  if (!slug) {
    // Redirect to blog if no slug is provided
    setLocation('/blog');
    return null;
  }
  
  return (
    <MainLayout>
      <Helmet>
        <title>Blog Post | OurCasts</title>
        <meta name="description" content="Read our latest blog post" />
      </Helmet>
      
      <Container className="py-8">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            size="sm" 
            className="gap-1" 
            onClick={() => setLocation('/blog')}
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Blog
          </Button>
        </div>
        
        <WordPressContent 
          type="post" 
          slug={slug} 
          showAuthor={true}
          showDate={true}
        />
        
        <div className="mt-12 border-t pt-8">
          <h3 className="text-lg font-medium mb-4">Continue Reading</h3>
          <Link href="/blog" className="text-primary hover:underline">
            Back to all blog posts
          </Link>
        </div>
      </Container>
    </MainLayout>
  );
}