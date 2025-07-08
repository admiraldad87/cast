import React, { useState } from 'react';
import { Link, useParams } from 'wouter';
import { Loader2, Heart, HeartOff, Share2, Clock, DollarSign, TrendingUp, Info, ShoppingCart, Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/use-auth';
import LurePriceChart, { PriceHistoryPoint } from './LurePriceChart';
import { toast } from '@/hooks/use-toast';
import { useLures } from '@/hooks/use-unified-lures';

// Define Lure type to match what's returned from the API with all pricing data
interface LurePrice {
  price: string;
  url: string;
  inStock: boolean;
  lastCheckedAt: string;
  lowestPriceEver: string | null;
  sourceId: number;
  sourceName: string;
  sourceLogo: string | null;
}

interface PriceHistoryItem {
  price: string;
  recordedAt: string;
  inStock: boolean;
  sourceId: number;
  sourceName: string;
}

interface Lure {
  id: number;
  name: string;
  slug: string;
  description: string;
  categoryId: number | null;
  categoryName: string | null;
  brandId: number | null;
  brandName: string | null;
  manufacturer: string | null;
  price: string | null;
  size: string | null;
  weight: string | null;
  color: string | null;
  hookSize: string | null;
  material: string | null;
  buyUrl: string | null;
  articleUrl: string | null;
  featuredImage: string | null;
  viewCount: number;
  reviewCount: number;
  favoriteCount: number;
  averageRating: number;
  images: string[];
  // Price tracking data
  prices?: LurePrice[];
  currentLowestPrice?: LurePrice | null;
  lowestPriceEver?: number | null;
  highestPriceEver?: number | null;
  priceHistory?: PriceHistoryItem[];
  historyBySource?: Record<string, PriceHistoryPoint[]>;
  hasPriceData?: boolean;
  minPrice?: string;
  sourcesCount?: number;
  isPriceTracked?: boolean;
}

interface LureDetailPageProps {
  slug?: string;
  lure?: Lure;
  priceHistory?: Record<string, PriceHistoryPoint[]>;
  isLoadingPriceHistory?: boolean;
  tab?: string;
}

const LureDetailPage = ({ 
  slug: propSlug, 
  lure: propLure, 
  priceHistory: propPriceHistory,
  isLoadingPriceHistory: propIsLoadingPriceHistory,
  tab: activeTab = 'details' 
}: LureDetailPageProps = {}) => {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = propSlug || paramSlug || '';
  const { user } = useAuth();
  const isAuthenticated = !!user && user.id > 0;
  
  // State for price alert dialog
  const [priceAlertOpen, setPriceAlertOpen] = useState(false);
  const [targetPrice, setTargetPrice] = useState<string>('');
  const [emailAlert, setEmailAlert] = useState(true);
  const [smsAlert, setSmsAlert] = useState(false);
  const [pushAlert, setPushAlert] = useState(true);
  const [anySource, setAnySource] = useState(true);
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(null);
  
  // Get lure details
  const { 
    getLureBySlug, 
    getRelatedLures,
    isLureFavorited,
    addToFavorites,
    removeFromFavorites,
    setPriceAlert,
    hasLurePriceAlert,
    getLurePriceAlert,
    deletePriceAlert
  } = useLures();
  
  // If prop lure is provided, use it, otherwise fetch from API
  const { 
    data: fetchedLure, 
    isLoading: isLoadingLure, 
    error 
  } = getLureBySlug(slug || '');

  // Use prop lure if provided, otherwise use fetched lure
  const lure = propLure || fetchedLure;
  const isLoading = !propLure && isLoadingLure;
  
  // Use prop price history if provided, otherwise get related lures
  const { 
    data: relatedLures = [], 
    isLoading: isLoadingRelated 
  } = getRelatedLures(lure?.id || 0);
  
  // Handle favorite toggle
  const handleFavoriteToggle = () => {
    if (!isAuthenticated) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to add lures to your favorites',
        variant: 'destructive',
      });
      return;
    }
    
    if (lure) {
      if (isLureFavorited(lure.id)) {
        removeFromFavorites.mutate(lure.id);
      } else {
        addToFavorites.mutate(lure.id);
      }
    }
  };
  
  // Open price alert dialog
  const openPriceAlertDialog = () => {
    if (!isAuthenticated) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to set price alerts',
        variant: 'destructive',
      });
      return;
    }
    
    // Get existing price alert if any
    if (lure && hasLurePriceAlert(lure.id)) {
      const alert = getLurePriceAlert(lure.id);
      if (alert) {
        setTargetPrice(alert.targetPrice);
        setEmailAlert(alert.emailAlert);
        setSmsAlert(alert.smsAlert);
        setPushAlert(alert.pushAlert);
        setAnySource(alert.anySource);
        setSelectedSourceId(alert.specificSourceId);
      }
    } else {
      // Set default values
      if (lure?.currentLowestPrice) {
        setTargetPrice((Number(lure.currentLowestPrice.price) * 0.9).toFixed(2));
      }
    }
    
    setPriceAlertOpen(true);
  };
  
  // Handle price alert submission
  const handlePriceAlertSubmit = () => {
    if (lure && targetPrice) {
      setPriceAlert.mutate({
        lureId: lure.id,
        targetPrice: Number(targetPrice),
        specificSourceId: !anySource ? selectedSourceId : null,
        emailAlert,
        smsAlert,
        pushAlert,
        anySource,
      });
      
      setPriceAlertOpen(false);
    }
  };
  
  // Handle price alert deletion
  const handleDeletePriceAlert = () => {
    if (lure) {
      const alert = getLurePriceAlert(lure.id);
      if (alert) {
        deletePriceAlert.mutate(alert.id);
      }
    }
  };
  
  // Format price for display
  const formatPrice = (price: string | null) => {
    if (!price) return 'N/A';
    return `$${Number(price).toFixed(2)}`;
  };
  
  // Calculate percent savings
  const calculateSavings = (currentPrice: string | null, originalPrice: string | null) => {
    if (!currentPrice || !originalPrice) return null;
    const current = Number(currentPrice);
    const original = Number(originalPrice);
    if (original <= 0) return null;
    
    const savingsPercent = ((original - current) / original) * 100;
    return savingsPercent > 0 ? savingsPercent.toFixed(0) : null;
  };
  
  // Check if lure is in stock
  const isInStock = (lure?: Lure) => {
    if (!lure?.prices || lure.prices?.length === 0) return false;
    return lure.prices.some((price: { inStock: boolean }) => price.inStock);
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (error || !lure) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <h1 className="text-2xl font-bold mb-4">Lure Not Found</h1>
        <p className="text-muted-foreground mb-6">The lure you're looking for doesn't exist or has been removed.</p>
        <Button asChild>
          <Link href="/lures">Back to Lures</Link>
        </Button>
      </div>
    );
  }
  
  const isFavorited = isLureFavorited(lure.id);
  const hasPriceAlert = hasLurePriceAlert(lure.id);
  const isPriceTrackingTab = activeTab === 'price-tracking';
  
  // Get minimum price from all available prices
  const calculateMinPrice = (lureData?: Lure): string | null => {
    if (!lureData?.prices || lureData.prices.length === 0) return null;
    
    const minPriceObj = lureData.prices.reduce((min, current) => {
      return Number(current.price) < Number(min.price) ? current : min;
    }, lureData.prices[0]);
    
    return minPriceObj.price;
  };
  
  return (
    <div className="container py-8">
      {/* Price Tracking Banner - Always Show */}
      {lure.hasPriceData && lure.currentLowestPrice && (
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 mb-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
            <div className="flex items-center mb-3 md:mb-0">
              <DollarSign className="h-6 w-6 text-primary mr-2" />
              <div>
                <h3 className="font-bold text-lg">
                  {formatPrice(lure.currentLowestPrice.price)}
                  {lure.currentLowestPrice.lowestPriceEver && 
                    calculateSavings(lure.currentLowestPrice.price, lure.currentLowestPrice.lowestPriceEver) && (
                    <Badge className="ml-2 bg-green-600">
                      Save {calculateSavings(lure.currentLowestPrice.price, lure.currentLowestPrice.lowestPriceEver)}%
                    </Badge>
                  )}
                </h3>
                <p className="text-sm text-muted-foreground">Best price from {lure.currentLowestPrice.sourceName}</p>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <Button 
                asChild
                className="flex-1 md:flex-initial"
              >
                <a 
                  href={lure.currentLowestPrice.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  View Deal
                </a>
              </Button>
              <Button 
                variant="outline" 
                onClick={hasPriceAlert ? handleDeletePriceAlert : openPriceAlertDialog}
                title={hasPriceAlert ? "Remove price alert" : "Set price alert"}
                className="flex-initial"
              >
                {hasPriceAlert ? (
                  <>
                    <BellOff className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Remove Alert</span>
                  </>
                ) : (
                  <>
                    <Bell className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Price Alert</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left column - Images */}
        <div className="lg:col-span-1">
          <div className="bg-card rounded-lg overflow-hidden mb-4">
            {lure.featuredImage ? (
              <img 
                src={lure.featuredImage} 
                alt={lure.name} 
                className="w-full h-auto object-cover aspect-square"
              />
            ) : (
              <div className="bg-muted w-full aspect-square flex items-center justify-center">
                <Info className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>
          
          {/* Thumbnail images */}
          {lure.images && lure.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {lure.images.map((image, index) => (
                <div key={index} className="aspect-square rounded-md overflow-hidden bg-muted">
                  <img 
                    src={image} 
                    alt={`${lure.name} - image ${index+1}`} 
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Center column - Details */}
        <div className="lg:col-span-1">
          <div className="mb-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold">{lure.name}</h1>
                {lure.brandName && (
                  <p className="text-muted-foreground">{lure.brandName}</p>
                )}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={handleFavoriteToggle}
                  title={isFavorited ? "Remove from favorites" : "Add to favorites"}
                >
                  {isFavorited ? (
                    <Heart className="h-4 w-4 fill-destructive text-destructive" />
                  ) : (
                    <Heart className="h-4 w-4" />
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  size="icon"
                  title="Share"
                >
                  <Share2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {lure.categoryName && (
              <Badge variant="outline" className="mt-2">
                {lure.categoryName}
              </Badge>
            )}
          </div>
          
          <div className="mb-6">
            <p className="text-sm leading-relaxed">{lure.description}</p>
          </div>
          
          <Separator className="my-4" />
          
          {/* Specifications */}
          <div className="mb-6">
            <h2 className="font-semibold mb-3">Specifications</h2>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              {lure.manufacturer && (
                <>
                  <dt className="text-muted-foreground">Manufacturer</dt>
                  <dd>{lure.manufacturer}</dd>
                </>
              )}
              {lure.size && (
                <>
                  <dt className="text-muted-foreground">Size</dt>
                  <dd>{lure.size}</dd>
                </>
              )}
              {lure.weight && (
                <>
                  <dt className="text-muted-foreground">Weight</dt>
                  <dd>{lure.weight}</dd>
                </>
              )}
              {lure.color && (
                <>
                  <dt className="text-muted-foreground">Color</dt>
                  <dd>{lure.color}</dd>
                </>
              )}
              {lure.hookSize && (
                <>
                  <dt className="text-muted-foreground">Hook Size</dt>
                  <dd>{lure.hookSize}</dd>
                </>
              )}
              {lure.material && (
                <>
                  <dt className="text-muted-foreground">Material</dt>
                  <dd>{lure.material}</dd>
                </>
              )}
            </dl>
          </div>
          
          <Separator className="my-4" />
          
          {/* Stats */}
          <div className="mb-6">
            <h2 className="font-semibold mb-3">Community Stats</h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{lure.viewCount || 0}</p>
                <p className="text-sm text-muted-foreground">Views</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{lure.favoriteCount || 0}</p>
                <p className="text-sm text-muted-foreground">Favorites</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{lure.reviewCount || 0}</p>
                <p className="text-sm text-muted-foreground">Reviews</p>
              </div>
            </div>
          </div>
          
          {/* Direct links */}
          {(lure.buyUrl || lure.articleUrl) && (
            <>
              <Separator className="my-4" />
              <div className="mb-6">
                <h2 className="font-semibold mb-3">Links</h2>
                <div className="flex flex-col gap-2">
                  {lure.buyUrl && (
                    <Button asChild variant="outline">
                      <a href={lure.buyUrl} target="_blank" rel="noopener noreferrer">
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Buy directly
                      </a>
                    </Button>
                  )}
                  {lure.articleUrl && (
                    <Button asChild variant="outline">
                      <a href={lure.articleUrl} target="_blank" rel="noopener noreferrer">
                        <Info className="h-4 w-4 mr-2" />
                        Read article
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        
        {/* Right column - Price Data */}
        <div className="lg:col-span-1">
          {lure.hasPriceData ? (
            <Card className="p-4">
              <h2 className="text-lg font-bold mb-3">Price Tracking</h2>
              
              {/* Current price information */}
              {lure.currentLowestPrice && (
                <div className="mb-4">
                  <div className="flex items-baseline justify-between mb-1">
                    <p className="text-2xl font-bold">
                      {formatPrice(lure.currentLowestPrice.price)}
                    </p>
                    {lure.currentLowestPrice.lowestPriceEver && 
                      calculateSavings(lure.currentLowestPrice.price, lure.currentLowestPrice.lowestPriceEver) && (
                      <Badge className="bg-green-600">
                        Save {calculateSavings(lure.currentLowestPrice.price, lure.currentLowestPrice.lowestPriceEver)}%
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between text-sm mb-3">
                    <span className="text-muted-foreground">
                      {isInStock(lure) ? 'In stock' : 'Out of stock'}
                    </span>
                    <span className="text-muted-foreground">
                      Updated {lure.currentLowestPrice.lastCheckedAt ? 
                        format(new Date(lure.currentLowestPrice.lastCheckedAt), 'MMM d, yyyy') : 
                        'recently'}
                    </span>
                  </div>
                  
                  <div className="flex gap-2 mb-4">
                    <Button asChild className="flex-1">
                      <a 
                        href={lure.currentLowestPrice.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                      >
                        View Deal
                      </a>
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      onClick={hasPriceAlert ? handleDeletePriceAlert : openPriceAlertDialog}
                      title={hasPriceAlert ? "Remove price alert" : "Set price alert"}
                    >
                      {hasPriceAlert ? (
                        <BellOff className="h-4 w-4" />
                      ) : (
                        <Bell className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  
                  {/* Price range */}
                  {lure.lowestPriceEver !== null && lure.highestPriceEver !== null && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-green-600">${lure.lowestPriceEver}</span>
                        <span className="text-red-600">${lure.highestPriceEver}</span>
                      </div>
                      <Progress 
                        value={((Number(lure.currentLowestPrice.price) - (lure.lowestPriceEver || 0)) / 
                          ((lure.highestPriceEver || 0) - (lure.lowestPriceEver || 0))) * 100} 
                        className="h-2"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>Lowest</span>
                        <span>Highest</span>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 text-sm bg-muted p-2 rounded">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={lure.currentLowestPrice.sourceLogo || ''} alt={lure.currentLowestPrice.sourceName} />
                      <AvatarFallback>{lure.currentLowestPrice.sourceName.substring(0, 1)}</AvatarFallback>
                    </Avatar>
                    <span>Best price from {lure.currentLowestPrice.sourceName}</span>
                  </div>
                </div>
              )}
              
              {/* Price history chart */}
              {lure.historyBySource && Object.keys(lure.historyBySource).length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold text-sm mb-2">Price History</h3>
                  <div className="h-[200px]">
                    <LurePriceChart historyData={lure.historyBySource} />
                  </div>
                </div>
              )}
              
              {/* All prices tab */}
              {lure.prices && lure.prices.length > 0 && (
                <div className="mt-6">
                  <Tabs defaultValue="prices">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="prices">All Prices</TabsTrigger>
                      <TabsTrigger value="history">Price History</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="prices" className="pt-4">
                      <div className="space-y-3">
                        {lure.prices.map((price, index) => (
                          <div key={index} className="flex justify-between items-center p-2 rounded bg-card hover:bg-accent transition-colors">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={price.sourceLogo || ''} alt={price.sourceName} />
                                <AvatarFallback>{price.sourceName.substring(0, 1)}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm">{price.sourceName}</span>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className={`text-sm font-medium ${!price.inStock && 'text-muted-foreground line-through'}`}>
                                {formatPrice(price.price)}
                              </span>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                asChild
                                disabled={!price.inStock}
                              >
                                <a href={price.url} target="_blank" rel="noopener noreferrer">
                                  <ShoppingCart className="h-3 w-3" />
                                </a>
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="history" className="pt-4">
                      <div className="space-y-2 max-h-[300px] overflow-y-auto">
                        {lure.priceHistory && lure.priceHistory.slice(0, 10).map((item, index) => (
                          <div key={index} className="flex justify-between items-center p-2 rounded bg-card text-sm">
                            <div className="flex items-center gap-2">
                              <Clock className="h-3 w-3 text-muted-foreground" />
                              <span>{format(new Date(item.recordedAt), 'MMM d, yyyy')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span>{item.sourceName}</span>
                              <span className="font-medium">{formatPrice(item.price)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-4">
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <DollarSign className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No Price Data Available</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  We haven't found any price data for this lure yet. Check back soon!
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
      
      {/* Related lures */}
      {relatedLures.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold mb-6">Related Lures</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedLures.map((related) => (
              <Link key={related.id} href={`/lures/${related.slug}`}>
                <Card className="h-full overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
                  <div className="aspect-square bg-muted relative">
                    {related.featuredImage ? (
                      <img 
                        src={related.featuredImage} 
                        alt={related.name} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Info className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    
                    {related.hasPriceData && (
                      <div className="absolute bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm p-2">
                        <div className="flex justify-between items-center">
                          <Badge variant="outline" className="text-xs">
                            {related.currentLowestPrice 
                              ? `From ${formatPrice(related.currentLowestPrice.price)}`
                              : related.prices && related.prices.length > 0
                                ? `From ${formatPrice(calculateMinPrice(related))}`
                                : 'Price tracked'
                            }
                          </Badge>
                          {related.prices && related.prices.length > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {related.prices.length} source{related.prices.length !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium line-clamp-1">{related.name}</h3>
                    {related.categoryName && (
                      <p className="text-xs text-muted-foreground mt-1">{related.categoryName}</p>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
      
      {/* Price Alert Dialog */}
      <Dialog open={priceAlertOpen} onOpenChange={setPriceAlertOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Price Alert</DialogTitle>
            <DialogDescription>
              We'll notify you when this lure drops below your target price.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="price">Target Price</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="pl-9"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Alert Sources</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={anySource}
                  onCheckedChange={setAnySource}
                  id="any-source"
                />
                <Label htmlFor="any-source">Alert me for any source</Label>
              </div>
              
              {!anySource && lure.prices && (
                <div className="mt-2 space-y-2">
                  {lure.prices.map((price, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id={`source-${price.sourceId}`}
                        name="source"
                        checked={selectedSourceId === price.sourceId}
                        onChange={() => setSelectedSourceId(price.sourceId)}
                        className="h-4 w-4"
                      />
                      <Label htmlFor={`source-${price.sourceId}`} className="flex items-center">
                        <Avatar className="h-5 w-5 mr-2">
                          <AvatarImage src={price.sourceLogo || ''} alt={price.sourceName} />
                          <AvatarFallback>{price.sourceName.substring(0, 1)}</AvatarFallback>
                        </Avatar>
                        {price.sourceName}
                      </Label>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <Label>Notification Methods</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={emailAlert}
                    onCheckedChange={setEmailAlert}
                    id="email-alert"
                  />
                  <Label htmlFor="email-alert">Email</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={smsAlert}
                    onCheckedChange={setSmsAlert}
                    id="sms-alert"
                  />
                  <Label htmlFor="sms-alert">SMS</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={pushAlert}
                    onCheckedChange={setPushAlert}
                    id="push-alert"
                  />
                  <Label htmlFor="push-alert">Push Notification</Label>
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPriceAlertOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handlePriceAlertSubmit}>
              Set Alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LureDetailPage;