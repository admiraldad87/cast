import React from 'react';
import { useParams, Link } from 'wouter';
import { Helmet } from 'react-helmet';
import LureDetailPage from '@/components/lures/LureDetailPage';
import { useLures } from '@/hooks/use-unified-lures';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const LurePage = () => {
  const { id } = useParams<{ id: string }>();
  const { getLureBySlug } = useLures();
  const { data: lure, isLoading, error } = getLureBySlug(id || '');
  
  // Basic loading and error states
  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">Loading lure details...</p>
        </div>
      </div>
    );
  }
  
  if (error || !lure) {
    return (
      <div className="container py-12">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4">Lure Not Found</h1>
          <p className="text-muted-foreground mb-6">
            {error ? `Error: ${error.message}` : "The lure you're looking for doesn't exist or has been removed."}
          </p>
          <Button asChild>
            <Link href="/lures">Back to Lures</Link>
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <>
      <Helmet>
        <title>{lure.name} | OurCasts Lures</title>
        <meta name="description" content={lure.description || `Details and pricing for ${lure.name}`} />
        {lure.featuredImage && <meta property="og:image" content={lure.featuredImage} />}
      </Helmet>
      
      <div className="bg-muted py-2">
        <div className="container">
          <Button variant="ghost" size="sm" asChild className="mb-0">
            <Link href="/lures" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Lures
            </Link>
          </Button>
        </div>
      </div>
      
      <LureDetailPage />
    </>
  );
};

export default LurePage;