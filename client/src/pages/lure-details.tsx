import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { LureReviewForm } from '@/components/lures/lure-review-form';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';

export function LureDetailsPage() {
  const [match, params] = useRoute('/lures/:id');
  const { toast } = useToast();
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState('details');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isReviewFormVisible, setIsReviewFormVisible] = useState(false);
  
  const lureId = params?.id ? parseInt(params.id) : 0;
  
  // Fetch lure details
  const { data: lure, isLoading, error } = useQuery({
    queryKey: [`/api/lures/${lureId}`],
    enabled: !!lureId,
  });
  
  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="md:w-1/2">
              <div className="aspect-square bg-muted rounded-lg mb-4">
                <Skeleton className="h-full w-full rounded-lg" />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square rounded-md" />
                ))}
              </div>
            </div>
            <div className="md:w-1/2">
              <Skeleton className="h-10 w-3/4 mb-2" />
              <div className="flex items-center gap-2 mb-4">
                <Skeleton className="h-5 w-32" />
              </div>
              <Skeleton className="h-5 w-1/4 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4 mb-6" />
              <div className="grid grid-cols-2 gap-4 mb-6">
                <Skeleton className="h-24 rounded-md" />
                <Skeleton className="h-24 rounded-md" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-10 w-1/3" />
                <Skeleton className="h-10 w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  if (error || !lure) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-6xl mx-auto text-center py-12">
          <h2 className="text-2xl font-bold mb-2">Lure Not Found</h2>
          <p className="text-muted-foreground mb-6">
            We couldn't find the lure you're looking for.
          </p>
          <Button onClick={() => window.location.href = '/lures'}>
            Back to Lures
          </Button>
        </div>
      </div>
    );
  }
  
  // Set the first image as selected by default if not already set
  if (!selectedImage && lure.images && lure.images.length > 0) {
    setSelectedImage(lure.images[0].imageUrl);
  }
  
  const handleFavoriteLure = async () => {
    if (!user) {
      toast({
        title: 'Login Required',
        description: 'You need to log in to favorite lures.',
        variant: 'destructive',
      });
      return;
    }
    
    try {
      const method = lure.isFavorite ? 'DELETE' : 'POST';
      const response = await fetch(`/api/lures/${lure.id}/favorite`, {
        method,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        toast({
          title: lure.isFavorite ? 'Removed from Favorites' : 'Added to Favorites',
          description: lure.isFavorite 
            ? 'The lure has been removed from your favorites.' 
            : 'The lure has been added to your favorites.',
        });
        // Invalidate the query to refresh the favorite status
        window.location.reload();
      } else {
        toast({
          title: 'Error',
          description: 'Failed to update favorite status.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while updating favorite status.',
        variant: 'destructive',
      });
    }
  };
  
  const formatAttributeValue = (value: any, type: string = 'text'): string => {
    if (value === null || value === undefined) return 'Not specified';
    
    if (type === 'price' && typeof value === 'number') {
      return `$${value.toFixed(2)}`;
    }
    
    return String(value);
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <Helmet>
        <title>{lure.name} - Lure Details</title>
      </Helmet>
      
      <div className="max-w-6xl mx-auto">
        <div className="mb-4">
          <Button 
            variant="ghost" 
            onClick={() => window.location.href = '/lures'}
            className="px-0 text-muted-foreground"
          >
            ← Back to Lures
          </Button>
        </div>
        
        <div className="flex flex-col md:flex-row gap-8 mb-12">
          {/* Lure Images */}
          <div className="md:w-1/2">
            <div className="aspect-square bg-muted rounded-lg mb-4 overflow-hidden">
              {selectedImage ? (
                <img 
                  src={selectedImage} 
                  alt={lure.name} 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No image available
                </div>
              )}
            </div>
            
            {lure.images && lure.images.length > 0 && (
              <div className="grid grid-cols-5 gap-2">
                {lure.images.map((image: any, i: number) => (
                  <button
                    key={i}
                    className={`aspect-square rounded-md overflow-hidden border-2 ${
                      selectedImage === image.imageUrl ? 'border-primary' : 'border-transparent'
                    }`}
                    onClick={() => setSelectedImage(image.imageUrl)}
                  >
                    <img 
                      src={image.imageUrl} 
                      alt={`${lure.name} ${i + 1}`} 
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Lure Details */}
          <div className="md:w-1/2">
            <div className="flex justify-between items-start">
              <h1 className="text-3xl font-bold mb-2">{lure.name}</h1>
              {lure.featured && (
                <Badge className="bg-primary text-primary-foreground">Featured</Badge>
              )}
            </div>
            
            <div className="flex items-center gap-2 mb-4">
              <StarRating rating={lure.averageRating || 0} size="md" />
              <span className="text-sm text-muted-foreground">
                ({lure.reviewCount || 0} {lure.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </div>
            
            {lure.price && (
              <div className="text-2xl font-semibold mb-4">
                ${lure.price.toFixed(2)}
              </div>
            )}
            
            <p className="text-muted-foreground mb-6">
              {lure.description}
            </p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              {lure.manufacturer && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground">Manufacturer</div>
                  <div className="font-medium">{lure.manufacturer}</div>
                </div>
              )}
              
              {lure.categoryName && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground">Category</div>
                  <div className="font-medium">{lure.categoryName}</div>
                </div>
              )}
              
              {lure.color && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground">Color</div>
                  <div className="font-medium">{lure.color}</div>
                </div>
              )}
              
              {lure.size && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground">Size</div>
                  <div className="font-medium">{lure.size}</div>
                </div>
              )}
              
              {lure.weight && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground">Weight</div>
                  <div className="font-medium">{lure.weight}</div>
                </div>
              )}
              
              {lure.hookSize && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground">Hook Size</div>
                  <div className="font-medium">{lure.hookSize}</div>
                </div>
              )}
            </div>
            
            <div className="flex flex-wrap gap-3">
              {lure.buyUrl && (
                <Button
                  variant="default" 
                  onClick={() => window.open(lure.buyUrl, '_blank')}
                  className="flex-1 min-w-[120px]"
                >
                  Buy Now
                </Button>
              )}
              
              <Button
                variant={lure.isFavorite ? "outline" : "secondary"}
                onClick={handleFavoriteLure}
                className="flex-1 min-w-[120px]"
              >
                {lure.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
              </Button>
              
              {user && (
                <Button
                  variant="outline"
                  onClick={() => setIsReviewFormVisible(true)}
                  className="flex-1 min-w-[120px]"
                >
                  Write a Review
                </Button>
              )}
            </div>
          </div>
        </div>
        
        {/* Additional Information Tabs */}
        <Tabs 
          defaultValue="details" 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="mb-12"
        >
          <TabsList className="w-full justify-start border-b rounded-none pb-0">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="reviews">
              Reviews ({lure.reviews?.length || 0})
            </TabsTrigger>
            {lure.material && <TabsTrigger value="materials">Materials</TabsTrigger>}
            {lure.articleUrl && <TabsTrigger value="articles">Articles</TabsTrigger>}
          </TabsList>
          
          <TabsContent value="details" className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Specifications</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Name</span>
                      <span className="font-medium">{lure.name}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Category</span>
                      <span className="font-medium">{formatAttributeValue(lure.categoryName)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Manufacturer</span>
                      <span className="font-medium">{formatAttributeValue(lure.manufacturer)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Price</span>
                      <span className="font-medium">{formatAttributeValue(lure.price, 'price')}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Color</span>
                      <span className="font-medium">{formatAttributeValue(lure.color)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Size</span>
                      <span className="font-medium">{formatAttributeValue(lure.size)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Weight</span>
                      <span className="font-medium">{formatAttributeValue(lure.weight)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Hook Size</span>
                      <span className="font-medium">{formatAttributeValue(lure.hookSize)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {lure.description || 'No detailed description available for this lure.'}
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="reviews" className="pt-6">
            {isReviewFormVisible && user ? (
              <div className="mb-8">
                <LureReviewForm 
                  lureId={lure.id} 
                  onSuccess={() => {
                    setIsReviewFormVisible(false);
                    window.location.reload(); // Refresh to show the new review
                  }} 
                />
              </div>
            ) : user && (
              <div className="mb-8">
                <Button
                  onClick={() => setIsReviewFormVisible(true)}
                  className="mb-4"
                >
                  Write a Review
                </Button>
              </div>
            )}
            
            {(!lure.reviews || lure.reviews.length === 0) ? (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium mb-2">No Reviews Yet</h3>
                <p className="text-muted-foreground mb-6">
                  Be the first to review this lure and share your experience with others.
                </p>
                {user ? (
                  <Button onClick={() => setIsReviewFormVisible(true)}>
                    Write a Review
                  </Button>
                ) : (
                  <Button 
                    onClick={() => {
                      sessionStorage.setItem('redirectUrl', window.location.pathname);
                      window.location.href = '/login';
                    }}
                  >
                    Sign In to Write a Review
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {lure.reviews.map((review: any) => (
                  <Card key={review.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{review.title || 'Review'}</CardTitle>
                          <CardDescription>By {review.username} • {new Date(review.createdAt).toLocaleDateString()}</CardDescription>
                        </div>
                        <StarRating rating={review.rating} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground mb-4">{review.review}</p>
                      
                      {(review.pros || review.cons) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                          {review.pros && (
                            <div className="bg-muted/30 p-3 rounded-md">
                              <div className="font-medium mb-1">Pros</div>
                              <p className="text-sm">{review.pros}</p>
                            </div>
                          )}
                          
                          {review.cons && (
                            <div className="bg-muted/30 p-3 rounded-md">
                              <div className="font-medium mb-1">Cons</div>
                              <p className="text-sm">{review.cons}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          {lure.material && (
            <TabsContent value="materials" className="pt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Materials & Construction</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">{lure.material}</p>
                </CardContent>
              </Card>
            </TabsContent>
          )}
          
          {lure.articleUrl && (
            <TabsContent value="articles" className="pt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Related Articles</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <h3 className="font-medium mb-2">Learn more about this lure</h3>
                    <p className="text-muted-foreground mb-4">
                      Check out this article for more information, tips, and techniques for using this lure effectively.
                    </p>
                    <Button onClick={() => window.open(lure.articleUrl, '_blank')}>
                      Read Article
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
        
        {/* Related Lures */}
        {/* This would require a backend endpoint that returns related lures */}
      </div>
    </div>
  );
}

export default LureDetailsPage;