import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { FiArrowLeft, FiHeart, FiShare2, FiShoppingCart } from 'react-icons/fi';

export function LureDetailsPage() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('details');
  const [activeImage, setActiveImage] = useState<string | null>(null);

  // Fetch lure details
  const { data: lure, isLoading } = useQuery({
    queryKey: [`/api/lures/${id}`],
    enabled: !!id
  });

  // Set first image as active when data loads
  useEffect(() => {
    if (lure?.images?.length > 0) {
      setActiveImage(lure.images[0].imageUrl);
    } else if (lure?.featuredImage) {
      setActiveImage(lure.featuredImage);
    }
  }, [lure]);

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="md:w-1/2">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <div className="flex gap-2 mt-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="w-16 h-16 rounded-md" />
              ))}
            </div>
          </div>
          <div className="md:w-1/2 space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-1/3" />
          </div>
        </div>
      </div>
    );
  }

  if (!lure) {
    return (
      <div className="container mx-auto py-16 px-4 text-center">
        <h2 className="text-2xl font-bold mb-4">Lure Not Found</h2>
        <p className="text-muted-foreground mb-6">The requested lure could not be found or has been removed.</p>
        <Link href="/lures">
          <Button>Return to Lure Catalog</Button>
        </Link>
      </div>
    );
  }

  // Create array of images (can be from lure.images or just featuredImage)
  const images = lure.images?.length > 0 
    ? lure.images.map((img: any) => ({ url: img.imageUrl, title: img.title }))
    : (lure.featuredImage ? [{ url: lure.featuredImage, title: lure.name }] : []);

  return (
    <div className="container mx-auto py-8 px-4">
      <Helmet>
        <title>{lure.name} - Lure Details</title>
      </Helmet>
      
      <div className="mb-6">
        <Link href="/lures">
          <Button variant="ghost" size="sm" className="mb-4">
            <FiArrowLeft className="mr-2 h-4 w-4" /> Back to Catalog
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">{lure.name}</h1>
        <div className="flex items-center gap-2 mt-2">
          <span className="text-muted-foreground">by {lure.brandName || lure.manufacturer || 'Unknown'}</span>
          {lure.featured && (
            <Badge variant="secondary">Featured</Badge>
          )}
        </div>
      </div>
      
      <div className="flex flex-col md:flex-row gap-8">
        {/* Left column - Images */}
        <div className="md:w-1/2">
          <div className="aspect-square bg-muted rounded-lg overflow-hidden flex items-center justify-center mb-4">
            {activeImage ? (
              <img 
                src={activeImage} 
                alt={lure.name} 
                className="object-contain w-full h-full" 
              />
            ) : (
              <div className="text-muted-foreground">No image available</div>
            )}
          </div>
          
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.map((image: any, index: number) => (
                <div 
                  key={index}
                  className={`cursor-pointer rounded-md overflow-hidden h-16 w-16 bg-muted border-2 ${
                    activeImage === image.url ? 'border-primary' : 'border-transparent'
                  }`}
                  onClick={() => setActiveImage(image.url)}
                >
                  <img 
                    src={image.url} 
                    alt={image.title || `Image ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Right column - Details */}
        <div className="md:w-1/2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <StarRating rating={lure.averageRating || 0} size={24} />
              <span className="text-muted-foreground">
                ({lure.reviewCount || 0} {lure.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="icon">
                <FiHeart className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon">
                <FiShare2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          {lure.price && (
            <div className="text-2xl font-bold my-4">${lure.price.toFixed(2)}</div>
          )}
          
          <Tabs defaultValue="details" value={activeTab} onValueChange={setActiveTab} className="mt-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="specs">Specifications</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
            </TabsList>
            
            <TabsContent value="details" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="mb-4">{lure.description}</p>
                  
                  {lure.tips && lure.tips.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-lg font-medium mb-2">Fishing Tips</h3>
                      <ul className="space-y-2">
                        {lure.tips.map((tip: any) => (
                          <li key={tip.id} className="bg-secondary bg-opacity-30 p-3 rounded-md">
                            "{tip.tip}"
                            <div className="text-sm text-muted-foreground mt-1">- {tip.username}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {lure.buyUrl && (
                    <div className="mt-6">
                      <Button 
                        onClick={() => window.open(lure.buyUrl, '_blank')}
                        className="w-full"
                      >
                        <FiShoppingCart className="mr-2 h-4 w-4" /> Buy Now
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="specs" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="grid grid-cols-2 gap-4">
                    {lure.categoryName && (
                      <div>
                        <div className="text-sm text-muted-foreground">Category</div>
                        <div>{lure.categoryName}</div>
                      </div>
                    )}
                    {lure.manufacturer && (
                      <div>
                        <div className="text-sm text-muted-foreground">Manufacturer</div>
                        <div>{lure.manufacturer}</div>
                      </div>
                    )}
                    {lure.size && (
                      <div>
                        <div className="text-sm text-muted-foreground">Size</div>
                        <div>{lure.size}</div>
                      </div>
                    )}
                    {lure.weight && (
                      <div>
                        <div className="text-sm text-muted-foreground">Weight</div>
                        <div>{lure.weight}</div>
                      </div>
                    )}
                    {lure.colorDescription && (
                      <div>
                        <div className="text-sm text-muted-foreground">Color</div>
                        <div>{lure.colorDescription}</div>
                      </div>
                    )}
                    {lure.pattern && (
                      <div>
                        <div className="text-sm text-muted-foreground">Pattern</div>
                        <div>{lure.pattern}</div>
                      </div>
                    )}
                    {lure.hookSize && (
                      <div>
                        <div className="text-sm text-muted-foreground">Hook Size</div>
                        <div>{lure.hookSize}</div>
                      </div>
                    )}
                    {lure.material && (
                      <div>
                        <div className="text-sm text-muted-foreground">Material</div>
                        <div>{lure.material}</div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="reviews" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  {lure.reviews && lure.reviews.length > 0 ? (
                    <div className="space-y-6">
                      {lure.reviews.map((review: any) => (
                        <div key={review.id} className="border-b pb-4 last:border-0">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <StarRating rating={review.rating} />
                              <h4 className="font-medium">{review.title}</h4>
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="mt-2">{review.review}</p>
                          <div className="text-sm text-muted-foreground mt-2">
                            By {review.username} {review.isVerified && '(Verified Purchase)'}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No reviews yet for this lure.</p>
                      <Button variant="outline" className="mt-4">Write a Review</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      
      {/* Related lures section could be added here */}
    </div>
  );
}

export default LureDetailsPage;