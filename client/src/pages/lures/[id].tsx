import React, { useState, useMemo } from 'react';
import { useLocation } from 'wouter';
import { useParams } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Heart, AlertCircle, Share2, DollarSign, PlusCircle, ChevronLeft } from 'lucide-react';
import LureDetailPage from '@/components/lures/LureDetailPage';
import { queryClient } from '@/lib/queryClient';
import NotFound from '@/pages/not-found';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2 } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import type { Lure } from '@shared/schema';
import { Helmet } from 'react-helmet';

export default function LureDetailPageWrapper() {
  const params = useParams<{ id: string }>();
  const slug = params.id; // Use the slug directly instead of trying to parse as ID
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [tab, setTab] = useState<string>('details');

  // Fetch lure details with price data
  const {
    data: lure,
    isLoading,
    isError,
    error
  } = useQuery<Lure>({
    queryKey: [`/api/lures/slug/${slug}`, 'with-prices'],
    queryFn: async () => {
      const res = await fetch(`/api/lures/slug/${slug}?includePrices=true`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Lure not found');
        }
        throw new Error('Failed to fetch lure details');
      }
      return res.json();
    },
  });

  // Fetch price history data (only after we have the lure data with ID)
  const {
    data: priceHistory,
    isLoading: isLoadingPriceHistory,
  } = useQuery({
    queryKey: [`/api/lures/${lure?.id}/price-history`],
    queryFn: async () => {
      if (!lure?.id) return {};
      const res = await fetch(`/api/lures/${lure.id}/price-history`);
      if (!res.ok) {
        return {};
      }
      return res.json();
    },
    enabled: !!lure?.id, // Only run this query after we have the lure data
  });

  // Check if user has favorited this lure
  const {
    data: favorite,
    isLoading: isLoadingFavorite,
  } = useQuery({
    queryKey: [`/api/lures/${lure?.id}/favorite`],
    queryFn: async () => {
      if (!lure?.id) return { isFavorite: false };
      const res = await fetch(`/api/lures/${lure.id}/favorite`);
      if (!res.ok) {
        return { isFavorite: false };
      }
      return res.json();
    },
    enabled: !!lure?.id, // Only run this query after we have the lure data
  });

  // Toggle favorite status
  const toggleFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (!lure?.id) {
        throw new Error('Lure ID is missing');
      }
      
      const method = favorite?.isFavorite ? 'DELETE' : 'POST';
      const res = await apiRequest(
        method,
        `/api/lures/${lure.id}/favorite`
      );
      return res.json();
    },
    onSuccess: () => {
      if (!lure?.id) return;
      
      queryClient.invalidateQueries({ queryKey: [`/api/lures/${lure.id}/favorite`] });
      queryClient.invalidateQueries({ queryKey: ['/api/lures/favorites'] });
      toast({
        title: favorite?.isFavorite ? 'Removed from favorites' : 'Added to favorites',
        description: favorite?.isFavorite 
          ? 'This lure has been removed from your favorites'
          : 'This lure has been added to your favorites',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to update favorites',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleFavoriteClick = () => {
    toggleFavoriteMutation.mutate();
  };

  const handleShareClick = () => {
    if (navigator.share) {
      navigator.share({
        title: lure?.name || 'Check out this fishing lure',
        text: `Check out ${lure?.name} on OurCasts`,
        url: window.location.href,
      })
      .catch((err) => {
        toast({
          title: 'Sharing failed',
          description: 'Unable to share this lure',
          variant: 'destructive',
        });
      });
    } else {
      // Fallback for browsers that don't support navigator.share
      navigator.clipboard.writeText(window.location.href)
        .then(() => {
          toast({
            title: 'Link copied',
            description: 'Lure link copied to clipboard',
          });
        })
        .catch(() => {
          toast({
            title: 'Copy failed',
            description: 'Unable to copy the link',
            variant: 'destructive',
          });
        });
    }
  };

  const goBack = () => {
    navigate('/lures');
  };

  const goToPriceTracker = () => {
    navigate('/lures/price-tracker');
  };

  // Format SEO meta description
  const metaDescription = useMemo(() => {
    if (!lure) return 'Loading lure details...';
    
    let desc = `${lure.name} by ${lure.brand || 'Unknown Brand'}`;
    
    if (lure.lowestPrice) {
      desc += ` - Available from $${lure.lowestPrice.toFixed(2)}`;
    }
    
    if (lure.description) {
      const shortDesc = lure.description.length > 100 
        ? lure.description.substring(0, 100) + '...' 
        : lure.description;
      desc += `. ${shortDesc}`;
    }
    
    return desc;
  }, [lure]);

  if (isLoading) {
    return (
      <div className="container max-w-6xl py-6">
        <div className="mb-6 flex items-center">
          <Button
            variant="ghost"
            onClick={goBack}
            className="mr-2"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <Skeleton className="h-8 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Skeleton className="h-96 w-full" />
          </div>
          <div>
            <Skeleton className="h-48 w-full mb-4" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !lure) {
    return (
      <div className="container max-w-6xl py-6">
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : 'Unable to load lure details'}
          </AlertDescription>
        </Alert>
        <div className="flex justify-center">
          <Button onClick={goBack} variant="outline">
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back to Lures
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${lure.name} | OurCasts Lures`}</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:title" content={`${lure.name} | OurCasts Lures`} />
        <meta property="og:description" content={metaDescription} />
        {lure.primaryImage && <meta property="og:image" content={lure.primaryImage} />}
      </Helmet>
      
      <div className="container max-w-6xl py-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center">
            <Button
              variant="ghost"
              onClick={goBack}
              className="mr-2"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">{lure.name}</h1>
          </div>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleShareClick}
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </Button>
            <Button
              variant={favorite?.isFavorite ? "default" : "outline"}
              size="sm"
              onClick={handleFavoriteClick}
              disabled={isLoadingFavorite || toggleFavoriteMutation.isPending}
            >
              {isLoadingFavorite || toggleFavoriteMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Heart 
                  className={`h-4 w-4 mr-2 ${favorite?.isFavorite ? 'fill-current' : ''}`} 
                />
              )}
              {favorite?.isFavorite ? 'Favorited' : 'Favorite'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={goToPriceTracker}
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Price Tracker
            </Button>
          </div>
        </div>

        {lure.isPriceTracked && (
          <Alert className="mb-6 bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-900">
            <PlusCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
            <AlertTitle className="text-green-600 dark:text-green-400">Price Tracking Enabled</AlertTitle>
            <AlertDescription className="text-green-600/90 dark:text-green-400/90">
              This lure is being price-tracked across multiple retailers. You can set up price alerts to be notified when the price drops.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="details" value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="details">Details</TabsTrigger>
            {lure.isPriceTracked && (
              <TabsTrigger value="price-tracking">Price Tracking</TabsTrigger>
            )}
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="tips">Tips & Techniques</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-0">
            <LureDetailPage 
              lure={lure} 
              priceHistory={priceHistory || {}}
              isLoadingPriceHistory={isLoadingPriceHistory} 
              tab="details"
            />
          </TabsContent>

          {lure.isPriceTracked && (
            <TabsContent value="price-tracking" className="mt-0">
              <LureDetailPage 
                lure={lure} 
                priceHistory={priceHistory || {}}
                isLoadingPriceHistory={isLoadingPriceHistory}
                tab="price-tracking"
              />
            </TabsContent>
          )}

          <TabsContent value="reviews" className="mt-0">
            <LureDetailPage 
              lure={lure} 
              priceHistory={priceHistory || {}}
              isLoadingPriceHistory={isLoadingPriceHistory}
              tab="reviews"
            />
          </TabsContent>

          <TabsContent value="tips" className="mt-0">
            <LureDetailPage 
              lure={lure} 
              priceHistory={priceHistory || {}}
              isLoadingPriceHistory={isLoadingPriceHistory}
              tab="tips"
            />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}