import React from 'react';
import { useRoute } from 'wouter';
import MainLayout from '@/components/layout/main-layout';
import WordPressContent from '@/components/wordpress/wordpress-content';

export default function WordPressPage() {
  const [match, params] = useRoute('/page/:slug');
  const slug = params?.slug || '';
  
  if (!match) {
    return null;
  }
  
  return (
    <MainLayout>
      <div className="container max-w-4xl mx-auto px-4 py-8">
        <div className="wordpress-page bg-card rounded-lg shadow-md p-6 md:p-8">
          <WordPressContent
            type="page"
            slug={slug}
            className="wordpress-page-content"
          />
        </div>
      </div>
    </MainLayout>
  );
}