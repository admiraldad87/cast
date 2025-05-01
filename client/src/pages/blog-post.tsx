import React from 'react';
import { useParams } from 'wouter';
import { Helmet } from 'react-helmet';
import MainLayout from '@/components/layout/main-layout';
import { Container } from '@/components/ui/container';
import WordPressContent from '@/components/wordpress/wordpress-content';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';
import Link from '@/components/ui/link';

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  
  // Fetch post metadata for SEO
  const { data: postMeta } = useQuery({
    queryKey: [`/api/wordpress/posts/${slug}/meta`],
    queryFn: async () => {
      const response = await fetch(`/api/wordpress/posts/${slug}/meta`);
      if (!response.ok) {
        return { title: '', description: '', featuredImage: '' };
      }
      return response.json();
    },
  });
  
  return (
    <MainLayout>
      <Helmet>
        <title>{postMeta?.title ? `${postMeta.title} | OurCasts Blog` : 'Blog Post | OurCasts'}</title>
        <meta 
          name="description" 
          content={postMeta?.description || "Read this article on the OurCasts blog."} 
        />
        {postMeta?.featuredImage && (
          <meta property="og:image" content={postMeta.featuredImage} />
        )}
      </Helmet>
      
      <div className="bg-primary/5 py-6">
        <Container>
          <Link href="/blog">
            <Button variant="ghost" size="sm" className="mb-2">
              <ChevronLeft className="mr-2 h-4 w-4" />
              Back to Blog
            </Button>
          </Link>
        </Container>
      </div>
      
      <Container className="py-8">
        <div className="max-w-4xl mx-auto">
          <WordPressContent type="post" slug={slug} showAuthor={true} showDate={true} />
          
          <div className="mt-16 pt-8 border-t">
            <h3 className="text-xl font-semibold mb-4">Continue Reading</h3>
            <div className="flex justify-between">
              <Link href="/blog" className="text-primary hover:underline">
                Browse All Articles
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </MainLayout>
  );
}