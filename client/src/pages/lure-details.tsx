import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { 
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbList,
} from "@/components/ui/breadcrumb";
import { StarRating } from '@/components/ui/star-rating';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle 
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Info,
  Heart,
  ShoppingCart,
  ChevronRight,
  MapPin,
  FileText,
  Fish,
  Tag,
  AlertCircle,
  Store
} from 'lucide-react';

export default function LureDetailsPage() {
  const { id } = useParams();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Fetch lure details
  const { data: lure, isLoading: isLoadingLure } = useQuery({
    queryKey: [`/api/lures/${id}`],
  });
  
  // Fetch related lures (same category)
  const { data: relatedLures, isLoading: isLoadingRelated } = useQuery({
    queryKey: [`/api/lures/related/${id}`],
  });
  
  // Set the featured image as the selected image when data is loaded
  if (lure?.featuredImage && !selectedImage) {
    setSelectedImage(lure.featuredImage);
  }
  
  return (
    <div className="container mx-auto py-8 px-4">
      <HelmetProvider>
        <Helmet>
          <title>{lure ? `${lure.name} - Fishing Lure Details` : 'Lure Details'}</title>
          <meta 
            name="description" 
            content={lure ? `Details about ${lure.name} fishing lure` : 'Fishing lure details page'}
          />
        </Helmet>
      </HelmetProvider>
      
      {/* Breadcrumbs */}
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink as={Link} href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink as={Link} href="/lures">Lures</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink>{lure?.name || 'Loading...'}</BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      
      {/* Loading state */}
      {isLoadingLure && (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="animate-spin h-12 w-12 border-4 border-primary rounded-full border-t-transparent"></div>
          <p className="mt-4 text-muted-foreground">Loading lure details...</p>
        </div>
      )}
      
      {/* Lure not found */}
      {!isLoadingLure && !lure && (
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <AlertCircle className="h-16 w-16 text-destructive mb-4" />
          <h2 className="text-2xl font-bold mb-2">Lure Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The lure you're looking for doesn't exist or has been removed.
          </p>
          <Button as={Link} href="/lures">
            Browse All Lures
          </Button>
        </div>
      )}
      
      {/* Lure details */}
      {!isLoadingLure && lure && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          {/* Left column - Images */}
          <div className="lg:col-span-5">
            <div className="bg-muted/30 rounded-lg overflow-hidden h-[400px] flex items-center justify-center mb-4">
              {selectedImage ? (
                <img 
                  src={selectedImage} 
                  alt={lure.name} 
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-muted-foreground">No image available</div>
              )}
            </div>
            
            {/* Thumbnail gallery */}
            {lure.images && lure.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {lure.images.map((image, index) => (
                  <div 
                    key={index}
                    className={`
                      cursor-pointer border-2 rounded-md overflow-hidden h-20 w-20 
                      ${selectedImage === image ? 'border-primary' : 'border-transparent'}
                    `}
                    onClick={() => setSelectedImage(image)}
                  >
                    <img 
                      src={image} 
                      alt={`${lure.name} - view ${index + 1}`} 
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Right column - Details */}
          <div className="lg:col-span-7">
            <div className="flex flex-col h-full">
              {/* Header info */}
              <div>
                {lure.categoryName && (
                  <Badge variant="outline" className="mb-2">
                    {lure.categoryName}
                  </Badge>
                )}
                
                <h1 className="text-3xl font-bold mb-2">{lure.name}</h1>
                
                {lure.manufacturer && (
                  <p className="text-muted-foreground mb-3">
                    by <span className="font-medium">{lure.manufacturer}</span>
                    {lure.brandName && ` (${lure.brandName})`}
                  </p>
                )}
                
                {/* Rating */}
                <div className="flex items-center gap-2 mb-4">
                  <StarRating rating={lure.averageRating || 0} size={18} />
                  <span className="text-sm text-muted-foreground">
                    ({lure.reviewCount || 0} {lure.reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
                
                {/* Price */}
                {lure.price && (
                  <div className="mb-6">
                    <span className="text-2xl font-bold">${Number(lure.price).toFixed(2)}</span>
                  </div>
                )}
                
                {/* Description */}
                <div className="mb-6">
                  <h2 className="text-lg font-medium mb-2">Description</h2>
                  <p className="text-muted-foreground">{lure.description}</p>
                </div>
                
                {/* Specs */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 mb-6">
                  {lure.size && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Size:</span>
                      <span className="font-medium">{lure.size}</span>
                    </div>
                  )}
                  
                  {lure.weight && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Weight:</span>
                      <span className="font-medium">{lure.weight}</span>
                    </div>
                  )}
                  
                  {lure.color && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Color:</span>
                      <span className="font-medium">{lure.color}</span>
                    </div>
                  )}
                  
                  {lure.hookSize && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Hook Size:</span>
                      <span className="font-medium">{lure.hookSize}</span>
                    </div>
                  )}
                  
                  {lure.material && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Material:</span>
                      <span className="font-medium">{lure.material}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Action buttons */}
              <div className="flex gap-4 mt-auto">
                {lure.buyUrl && (
                  <Button asChild className="gap-2">
                    <a href={lure.buyUrl} target="_blank" rel="noopener noreferrer">
                      <ShoppingCart className="h-4 w-4" />
                      <span>Buy Now</span>
                    </a>
                  </Button>
                )}
                
                <Button variant="outline" className="gap-2">
                  <Heart className="h-4 w-4" />
                  <span>Add to Favorites</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Additional info tabs */}
      {!isLoadingLure && lure && (
        <Tabs defaultValue="tips" className="mb-12">
          <TabsList className="mb-6">
            <TabsTrigger value="tips" className="gap-2">
              <Info className="h-4 w-4" />
              <span>Fishing Tips</span>
            </TabsTrigger>
            <TabsTrigger value="reviews" className="gap-2">
              <FileText className="h-4 w-4" />
              <span>Reviews</span>
            </TabsTrigger>
            <TabsTrigger value="locations" className="gap-2">
              <MapPin className="h-4 w-4" />
              <span>Best Locations</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="tips" className="p-6 border rounded-lg bg-card">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Fish className="h-5 w-5" />
              <span>Fishing Tips for {lure.name}</span>
            </h2>
            
            <div className="space-y-4">
              <div className="bg-muted/40 p-4 rounded-md">
                <h3 className="font-medium mb-2">Best Retrieval Techniques</h3>
                <p className="text-muted-foreground">
                  For this type of lure, try varying your retrieval speed to trigger reaction strikes. Start with a slow, steady retrieve and then mix in occasional faster movements to mimic an injured baitfish.
                </p>
              </div>
              
              <div className="bg-muted/40 p-4 rounded-md">
                <h3 className="font-medium mb-2">Seasonal Recommendations</h3>
                <p className="text-muted-foreground">
                  This lure works particularly well during summer and early fall when fish are more active in warmer waters. For spring fishing, try slower retrieves in shallow areas where fish are starting to become more active.
                </p>
              </div>
              
              <div className="bg-muted/40 p-4 rounded-md">
                <h3 className="font-medium mb-2">Target Species</h3>
                <p className="text-muted-foreground">
                  Ideal for bass (largemouth and smallmouth), pike, and walleye. Some anglers have reported success with larger specimens when targeting muskie as well.
                </p>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="reviews" className="p-6 border rounded-lg bg-card">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              <span>Customer Reviews</span>
            </h2>
            
            <div className="mb-6 flex items-center gap-6">
              <div>
                <span className="text-4xl font-bold">{lure.averageRating ? lure.averageRating.toFixed(1) : "0.0"}</span>
                <div className="mt-1">
                  <StarRating rating={lure.averageRating || 0} size={20} />
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Based on {lure.reviewCount || 0} {lure.reviewCount === 1 ? 'review' : 'reviews'}
                </p>
              </div>
              
              <Separator orientation="vertical" className="h-16" />
              
              <div>
                <Button>Write a Review</Button>
              </div>
            </div>
            
            {lure.reviewCount === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground mb-4">No reviews yet. Be the first to review this lure!</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* This would be populated with actual reviews from the API */}
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Great lure for bass fishing</CardTitle>
                        <CardDescription>Posted by John D.</CardDescription>
                      </div>
                      <StarRating rating={4.5} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p>I've caught several large bass using this lure. The action in the water is fantastic and really attracts fish. Highly recommend for morning fishing in shallow waters.</p>
                  </CardContent>
                  <CardFooter className="flex justify-between text-sm text-muted-foreground">
                    <span>April 12, 2025</span>
                    <span>Verified Purchase</span>
                  </CardFooter>
                </Card>
                
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Durable and effective</CardTitle>
                        <CardDescription>Posted by Sarah M.</CardDescription>
                      </div>
                      <StarRating rating={5} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p>This has become my go-to lure for all my fishing trips. It's incredibly durable and has survived being attacked by some pretty big fish. The colors stay vibrant even after multiple uses.</p>
                  </CardContent>
                  <CardFooter className="flex justify-between text-sm text-muted-foreground">
                    <span>March 30, 2025</span>
                    <span>Verified Purchase</span>
                  </CardFooter>
                </Card>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="locations" className="p-6 border rounded-lg bg-card">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              <span>Recommended Fishing Locations</span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-muted/40 p-4 rounded-md">
                <h3 className="font-medium mb-2">Lake Environments</h3>
                <p className="text-muted-foreground">
                  Works well near structure in lakes, particularly around submerged trees, rock piles, and weed edges. Try targeting depths of 5-15 feet during summer months.
                </p>
              </div>
              
              <div className="bg-muted/40 p-4 rounded-md">
                <h3 className="font-medium mb-2">River Settings</h3>
                <p className="text-muted-foreground">
                  Excellent for current seams and eddies in rivers with moderate flow. Cast upstream and let the lure work with the current for a natural presentation.
                </p>
              </div>
            </div>
            
            <div className="bg-muted/40 p-4 rounded-md mb-4">
              <h3 className="font-medium mb-2">Weather Conditions</h3>
              <p className="text-muted-foreground">
                This lure tends to perform best on partly cloudy days with light winds. During bright, sunny conditions, try fishing deeper or in shaded areas for better results.
              </p>
            </div>
            
            <Button variant="outline" className="w-full">
              Browse Fishing Creeks
            </Button>
          </TabsContent>
        </Tabs>
      )}
      
      {/* Related lures */}
      {!isLoadingLure && lure && (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Related Lures</h2>
            <Button variant="ghost" asChild className="gap-1 text-primary">
              <Link href="/lures">
                <span>View All</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          
          {isLoadingRelated ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="aspect-square bg-muted animate-pulse" />
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted animate-pulse rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-muted animate-pulse rounded w-1/2 mb-4"></div>
                    <div className="flex justify-between items-center">
                      <div className="h-4 bg-muted animate-pulse rounded w-1/4"></div>
                      <div className="h-4 bg-muted animate-pulse rounded w-1/4"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {relatedLures && relatedLures.length > 0 ? (
                relatedLures.map((relatedLure: any) => (
                  <Link href={`/lures/${relatedLure.id}`} key={relatedLure.id}>
                    <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow h-full">
                      <div className="aspect-square bg-muted flex items-center justify-center p-4">
                        {relatedLure.featuredImage ? (
                          <img
                            src={relatedLure.featuredImage}
                            alt={relatedLure.name}
                            className="object-contain max-h-full max-w-full"
                          />
                        ) : (
                          <div className="text-muted-foreground text-sm">No image</div>
                        )}
                      </div>
                      
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-lg truncate">{relatedLure.name}</h3>
                        
                        {relatedLure.categoryName && (
                          <Badge variant="outline" className="mb-2">
                            {relatedLure.categoryName}
                          </Badge>
                        )}
                        
                        {relatedLure.price && (
                          <p className="font-semibold mt-2">${relatedLure.price.toFixed(2)}</p>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))
              ) : (
                <div className="col-span-full text-center py-10">
                  <p className="text-muted-foreground">No related lures found</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}