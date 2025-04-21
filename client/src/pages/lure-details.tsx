import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { StarRating } from '@/components/ui/star-rating';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/query-client';
import { useAuth } from '@/hooks/use-auth';
import { LureReviewForm } from '@/components/lures/lure-review-form';

export function LureDetailsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, params] = useRoute('/lures/:id');
  const lureId = params?.id;
  const [selectedImage, setSelectedImage] = useState(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  
  // Fetch lure details
  const { data: lure, isLoading } = useQuery({
    queryKey: [`/api/lures/${lureId}`],
    enabled: !!lureId,
  });

  if (isLoading || !lure) {
    return (
      <div className="container mx-auto py-8">
        <Helmet>
          <title>Loading Lure Details - BassHub</title>
        </Helmet>
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="lg:w-1/2">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <div className="flex gap-2 mt-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="w-20 h-20 rounded-md" />
              ))}
            </div>
          </div>
          
          <div className="lg:w-1/2">
            <Skeleton className="h-10 w-3/4 mb-4" />
            <Skeleton className="h-6 w-1/4 mb-6" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4 mb-6" />
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              {[...Array(6)].map((_, i) => (
                <div key={i}>
                  <Skeleton className="h-4 w-1/3 mb-1" />
                  <Skeleton className="h-6 w-2/3" />
                </div>
              ))}
            </div>
            
            <div className="flex gap-3 mt-6">
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-10 w-32" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleFavorite = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to favorite lures",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/lures/${lureId}/favorite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: [`/api/lures/${lureId}`] });
        queryClient.invalidateQueries({ queryKey: ['/api/lures/user/favorites'] });
        
        toast({
          title: data.isFavorite ? "Added to Favorites" : "Removed from Favorites",
          description: data.isFavorite ? "Lure has been added to your favorites" : "Lure has been removed from your favorites",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update favorite status",
        variant: "destructive",
      });
    }
  };

  const renderProperties = () => {
    const properties = [
      { label: 'Size', value: lure.size },
      { label: 'Weight', value: lure.weight },
      { label: 'Color', value: lure.color },
      { label: 'Hook Size', value: lure.hookSize },
      { label: 'Material', value: lure.material },
      { label: 'Manufacturer', value: lure.manufacturer }
    ].filter(prop => prop.value);

    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
        {properties.map((prop, index) => (
          <div key={index}>
            <p className="text-sm text-muted-foreground">{prop.label}</p>
            <p className="font-medium">{prop.value}</p>
          </div>
        ))}
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  return (
    <div className="container mx-auto py-8">
      <Helmet>
        <title>{lure.name} - BassHub Lure Catalog</title>
      </Helmet>
      
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left column: Images */}
        <div className="lg:w-1/2">
          <div className="aspect-square overflow-hidden rounded-lg relative">
            {lure.images && lure.images.length > 0 ? (
              <img 
                src={lure.images[selectedImage].imageUrl} 
                alt={lure.name} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-muted flex items-center justify-center">
                <p className="text-muted-foreground">No image available</p>
              </div>
            )}
          </div>
          
          {lure.images && lure.images.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
              {lure.images.map((image: any, index: number) => (
                <div 
                  key={index}
                  className={`cursor-pointer rounded-md overflow-hidden border-2 ${
                    index === selectedImage ? 'border-primary' : 'border-transparent'
                  }`}
                  onClick={() => setSelectedImage(index)}
                >
                  <img 
                    src={image.imageUrl} 
                    alt={`${lure.name} view ${index + 1}`} 
                    className="w-20 h-20 object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Right column: Details */}
        <div className="lg:w-1/2">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold">{lure.name}</h1>
              <div className="flex items-center mt-1">
                <Badge>{lure.categoryName || 'Uncategorized'}</Badge>
                {lure.brandName && (
                  <span className="ml-2 text-muted-foreground">by {lure.brandName}</span>
                )}
              </div>
            </div>
            
            <Button 
              variant={lure.isFavorite ? "default" : "outline"}
              onClick={handleFavorite}
              className="w-10 h-10 p-0 rounded-full"
            >
              {lure.isFavorite ? (
                <span className="text-red-500 text-xl">♥</span>
              ) : (
                <span className="text-xl">♡</span>
              )}
            </Button>
          </div>
          
          <div className="flex items-center mt-4">
            <StarRating rating={lure.averageRating || 0} size="md" />
            <span className="ml-2 text-muted-foreground">
              {lure.averageRating ? lure.averageRating.toFixed(1) : '0.0'} ({lure.reviewCount || 0} reviews)
            </span>
          </div>
          
          <Separator className="my-4" />
          
          <div className="prose max-w-none">
            <p>{lure.description}</p>
          </div>
          
          {renderProperties()}
          
          {lure.price && (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">Approximate Price</p>
              <p className="text-xl font-semibold">${lure.price}</p>
            </div>
          )}
          
          <div className="flex flex-wrap gap-3 mt-6">
            {lure.buyUrl && (
              <Button 
                variant="default" 
                onClick={() => window.open(lure.buyUrl, '_blank')}
              >
                Buy Now
              </Button>
            )}
            
            {user && (
              <Button variant="outline" onClick={() => setShowReviewForm(!showReviewForm)}>
                {showReviewForm ? 'Cancel Review' : 'Write a Review'}
              </Button>
            )}
          </div>
          
          {showReviewForm && (
            <div className="mt-6">
              <LureReviewForm 
                lureId={Number(lureId)} 
                onSuccess={() => {
                  setShowReviewForm(false);
                  queryClient.invalidateQueries({ queryKey: [`/api/lures/${lureId}`] });
                }}
              />
            </div>
          )}
        </div>
      </div>
      
      <Tabs defaultValue="reviews" className="mt-12">
        <TabsList>
          <TabsTrigger value="reviews">Reviews ({lure.reviews?.length || 0})</TabsTrigger>
          <TabsTrigger value="tips">Tips ({lure.tips?.length || 0})</TabsTrigger>
        </TabsList>
        
        <TabsContent value="reviews" className="mt-6">
          {lure.reviews && lure.reviews.length > 0 ? (
            <div className="space-y-6">
              {lure.reviews.map((review: any) => (
                <Card key={review.id}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between">
                      <div className="flex items-center">
                        <Avatar className="h-10 w-10 mr-3">
                          <AvatarImage src={review.avatarUrl} alt={review.username} />
                          <AvatarFallback>{review.username?.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{review.username}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(review.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div>
                        <StarRating rating={review.rating} />
                      </div>
                    </div>
                    
                    {review.title && (
                      <h4 className="font-semibold mt-4">{review.title}</h4>
                    )}
                    
                    <p className="mt-2">{review.review}</p>
                    
                    {(review.pros || review.cons) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        {review.pros && (
                          <div>
                            <p className="font-medium text-green-600 dark:text-green-500">Pros</p>
                            <p>{review.pros}</p>
                          </div>
                        )}
                        {review.cons && (
                          <div>
                            <p className="font-medium text-red-600 dark:text-red-500">Cons</p>
                            <p>{review.cons}</p>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {review.isVerified && (
                      <Badge variant="outline" className="mt-3">Verified Purchase</Badge>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <h3 className="text-xl font-medium">No reviews yet</h3>
              <p className="text-muted-foreground mt-2">Be the first to review this lure</p>
              {user ? (
                <Button className="mt-4" onClick={() => setShowReviewForm(true)}>
                  Write a Review
                </Button>
              ) : (
                <p className="mt-4 text-sm">Sign in to write a review</p>
              )}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="tips" className="mt-6">
          {lure.tips && lure.tips.length > 0 ? (
            <div className="space-y-4">
              {lure.tips.map((tip: any) => (
                <Card key={tip.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center mb-3">
                      <Avatar className="h-8 w-8 mr-2">
                        <AvatarFallback>{tip.username?.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{tip.username}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(tip.createdAt)}
                        </p>
                      </div>
                    </div>
                    <p>{tip.tip}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <h3 className="text-xl font-medium">No fishing tips yet</h3>
              <p className="text-muted-foreground mt-2">Share your experience using this lure</p>
              {user && (
                <div className="mt-4 max-w-md mx-auto">
                  <Button className="w-full">
                    Add a Fishing Tip
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default LureDetailsPage;