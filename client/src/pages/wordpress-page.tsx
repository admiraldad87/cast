import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import WordPressContent from '@/components/wordpress/wordpress-content';

export default function WordPressPage() {
  // Get the slug from the URL
  const [, params] = useRoute('/page/:slug');
  const slug = params?.slug || '';

  return (
    <>
      <div className="container max-w-4xl mx-auto px-4 py-8">
        <WordPressContent 
          type="page" 
          slug={slug} 
          showMetadata={false}
        />
      </div>
    </>
  );
}