import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { parseLureUrl, buildLureSearchQuery } from '@/utils/url-helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, DollarSign, Star, Package } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { LurePriceHistory } from '@/components/lure-price-history';
import { LurePriceAlerts } from '@/components/lure-price-alerts';

interface Lure {
  id: number;
  name: string;
  brand: string;
  manufacturer?: string;
  description?: string;
  category?: string;
  image_url?: string;
  price?: number;
  size?: string;
  weight?: string;
  length?: string;
  color?: string;
  color_description?: string;
  pattern?: string;
  hook_size?: string;
  material?: string;
  buy_url?: string;
  article_url?: string;
  availability_status?: string;
  featured?: boolean;
  average_rating?: number;
  review_count?: number;
}

interface PriceTracking {
  id: number;
  price: number;
  source_name: string;
  last_checked_at: string;
  in_stock: boolean;
  url?: string;
  lowest_price_ever?: number;
}

interface LureWithPricing extends Lure {
  price_tracking?: PriceTracking[];
  cheapest_price?: number;
  cheapest_source?: string;
}

export default function LureDetailPage() {
  const [location] = useLocation();

  // Parse the URL to get lure components
  const urlComponents = parseLureUrl(location);
  
  // Debug: Log URL parsing
  console.log('Current location:', location);
  console.log('Parsed URL components:', urlComponents);

  // Query for lure data with price tracking based on URL type
  const { data: lure, isLoading, error } = useQuery<LureWithPricing>({
    queryKey: ['lure', urlComponents],
    queryFn: async () => {
      if (!urlComponents) {
        throw new Error('Invalid lure URL');
      }

      let url: string;
      if (urlComponents.id) {
        // Handle /lures/123 format - use the price tracking API
        url = `/api/lures-price-tracking/lure/${urlComponents.id}`;
      } else if (urlComponents.slug) {
        // Handle /lures/slug format - use the price tracking API with slug
        url = `/api/lures-price-tracking/${urlComponents.slug}`;
      } else if (urlComponents.species && urlComponents.maker && urlComponents.name) {
        // Handle /lure/species/maker/name format (3 segments)
        const query = buildLureSearchQuery({
          species: urlComponents.species,
          maker: urlComponents.maker,
          name: urlComponents.name
        });
        url = `/api/lures-price-tracking/lure/by-slug?${query}`;
      } else if (urlComponents.maker && urlComponents.name) {
        // Handle /lure/brand/name format (2 segments)
        const query = buildLureSearchQuery({
          maker: urlComponents.maker,
          name: urlComponents.name
        });
        url = `/api/lures-price-tracking/lure/by-slug?${query}`;
      } else {
        throw new Error('Invalid URL format');
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Lure not found');
      }
      const data = await response.json();
      
      // Debug: Log the actual data structure
      console.log('API Response for lure:', data);
      console.log('Data type:', typeof data);
      console.log('Is array:', Array.isArray(data));
      
      // Handle different response formats
      if (Array.isArray(data)) {
        return data[0]; // Return first item if array
      }
      
      // Map field names from API to component expectations
      const mappedData = {
        ...data,
        image_url: data.featuredImage || data.imageUrl || data.image_url,
        // Map price tracking fields
        cheapest_price: data.cheapest_price,
        cheapest_source: data.cheapest_source,
        price_tracking: data.price_tracking || [],
        // Add other field mappings as needed
      };
      
      return mappedData;
    },
    enabled: !!urlComponents
  });

  if (!urlComponents) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Invalid URL</h1>
          <p className="text-gray-600 mt-2">The lure URL format is not recognized.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Skeleton className="h-96 w-full" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !lure) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Lure Not Found</h1>
          <p className="text-gray-600 mt-2">
            The fishing lure you're looking for could not be found in our database.
          </p>
          <Button 
            className="mt-4" 
            onClick={() => window.location.href = '/lures'}
          >
            Browse All Lures
          </Button>
        </div>
      </div>
    );
  }

  // Debug logging for price tracking data
  console.log('Lure data:', lure);
  console.log('Price tracking data:', lure.price_tracking);
  console.log('Prices data:', lure.prices);

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
      {/* Mobile-first header with lure info */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{lure.name}</h1>
        <p className="text-lg sm:text-xl text-gray-600 mt-1">{lure.brand}</p>
        {lure.manufacturer && lure.manufacturer !== lure.brand && (
          <p className="text-sm text-gray-500">by {lure.manufacturer}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Image Section */}
        <div className="space-y-4 order-2 lg:order-1">
          <Card>
            <CardContent className="p-3 sm:p-6">
              {lure.image_url ? (
                <img
                  src={lure.image_url}
                  alt={lure.name}
                  className="w-full h-64 sm:h-96 object-contain rounded-lg"
                />
              ) : (
                <div className="w-full h-64 sm:h-96 bg-gray-200 rounded-lg flex items-center justify-center">
                  <Package className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400" />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Product Actions */}
          <div className="space-y-2">
            {lure.buy_url && (
              <Button className="w-full" asChild>
                <a href={lure.buy_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Buy from Retailer
                </a>
              </Button>
            )}
            {lure.article_url && (
              <Button variant="outline" className="w-full" asChild>
                <a href={lure.article_url} target="_blank" rel="noopener noreferrer">
                  Read More Details
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Details Section - Mobile First */}
        <div className="space-y-4 sm:space-y-6 order-1 lg:order-2">
          {/* Price Tracking Section - Most prominent on mobile */}
          {(lure.cheapest_price || lure.price) && (
            <Card className="border-2 border-green-200 bg-green-50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-green-800 text-lg">
                  <DollarSign className="h-5 w-5" />
                  Best Price Found
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold text-green-700">
                      ${lure.cheapest_price || lure.price}
                    </div>
                    {lure.cheapest_source && (
                      <p className="text-sm text-green-600 mt-1">
                        Available at {lure.cheapest_source}
                      </p>
                    )}
                    {lure.price && lure.cheapest_price && parseFloat(lure.cheapest_price) < lure.price && (
                      <Badge variant="secondary" className="mt-2 bg-green-100 text-green-800">
                        Save ${(lure.price - parseFloat(lure.cheapest_price)).toFixed(2)}
                      </Badge>
                    )}
                  </div>
                  {lure.buy_url && (
                    <Button 
                      onClick={() => window.open(lure.buy_url, '_blank')}
                      className="bg-green-600 hover:bg-green-700 w-full sm:w-auto"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Buy Now
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </div>

      {/* 5 Cheapest Prices Section - Full width on mobile */}
      {(() => {
        // Use either price_tracking or prices data, whichever is available
        const priceData = lure.price_tracking || (lure.prices ? lure.prices.map(p => ({
          id: p.id,
          price: parseFloat(p.price),
          source_name: p.sourceName,
          source_logo: p.sourceLogo,
          url: p.productUrl,
          in_stock: p.isInStock,
          last_checked_at: p.lastChecked,
          currency: p.currency || 'USD'
        })) : []);
        
        // Get the 5 cheapest available prices
        const cheapestPrices = priceData
          .filter(p => p.in_stock) // Only in-stock items
          .sort((a, b) => a.price - b.price)
          .slice(0, 5); // Top 5 cheapest
        
        const outOfStockSources = priceData.filter(p => !p.in_stock);
        const totalTrackedSources = priceData.length;
        
        return (
          <div className="mt-6">
            <Card className="border-2 border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-blue-800 text-lg sm:text-xl">
                  <DollarSign className="h-5 w-5" />
                  5 Cheapest Prices Available
                </CardTitle>
                <p className="text-sm text-blue-600 mt-1">
                  {cheapestPrices.length > 0 
                    ? `Found in ${cheapestPrices.length} of ${totalTrackedSources} tracked retailers`
                    : `Tracking ${totalTrackedSources} retailers - currently out of stock`
                  }
                </p>
              </CardHeader>
              <CardContent className="p-3 sm:p-6">
                {cheapestPrices.length > 0 ? (
                  <div className="space-y-4">
                    {/* Top 5 Cheapest Prices */}
                    <div className="space-y-3">
                      <h4 className="font-semibold text-green-700 flex items-center gap-2 text-sm sm:text-base">
                        <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                        Best Deals Available ({cheapestPrices.length} of 5 retailers)
                      </h4>
                      {cheapestPrices.map((tracking, index) => {
                        const isLowest = index === 0;
                        const highestPrice = Math.max(...cheapestPrices.map(p => p.price));
                        const barWidth = (tracking.price / highestPrice) * 100;

                        return (
                          <div key={`stock-${index}`} className={`relative p-3 sm:p-4 rounded-lg border-2 ${isLowest ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
                            {isLowest && (
                              <div className="absolute -top-2 left-2 sm:left-4">
                                <Badge className="bg-green-600 text-white text-xs">BEST PRICE</Badge>
                              </div>
                            )}

                            {/* Mobile-first layout */}
                            <div className="space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                                  <div className="font-bold text-base sm:text-lg text-gray-900">{tracking.source_name}</div>
                                  <div className="text-xl sm:text-2xl font-bold text-green-600">${tracking.price.toFixed(2)}</div>
                                  {index === 0 && cheapestPrices.length > 1 && (
                                    <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs w-fit">
                                      Save ${(cheapestPrices[cheapestPrices.length - 1].price - tracking.price).toFixed(2)}
                                    </Badge>
                                  )}
                                </div>
                                {tracking.url && (
                                  <Button 
                                    onClick={() => window.open(tracking.url, '_blank')}
                                    className={`w-full sm:w-auto ${isLowest ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                                    size="sm"
                                  >
                                    <ExternalLink className="h-4 w-4 mr-2" />
                                    Buy Now
                                  </Button>
                                )}
                              </div>

                              {/* Price bar visualization */}
                              <div className="w-full bg-gray-200 rounded-full h-2 sm:h-3">
                                <div 
                                  className={`h-2 sm:h-3 rounded-full transition-all duration-500 ${isLowest ? 'bg-green-500' : 'bg-blue-500'}`}
                                  style={{ width: `${barWidth}%` }}
                                ></div>
                              </div>

                              <div className="flex flex-col sm:flex-row sm:justify-between text-xs text-gray-500 gap-1">
                                <span>Updated: {new Date(tracking.last_checked_at).toLocaleDateString()}</span>
                                <span>#{index + 1} of {cheapestPrices.length} available</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Out of Stock Sources */}
                    {outOfStockSources.length > 0 && (
                      <div className="space-y-3 mt-6">
                        <h4 className="font-semibold text-red-700 flex items-center gap-2 text-sm sm:text-base">
                          <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                          Currently Out of Stock ({outOfStockSources.length} retailers)
                        </h4>
                        {outOfStockSources.map((tracking, index) => (
                          <div key={`out-${index}`} className="relative p-3 rounded-lg border border-red-200 bg-red-50 opacity-60">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                                <div className="font-medium text-gray-700">{tracking.source_name}</div>
                                <div className="text-lg font-bold text-gray-500">${tracking.price.toFixed(2)}</div>
                                <Badge variant="destructive" className="w-fit">Out of Stock</Badge>
                              </div>
                              <div className="text-xs text-gray-500">
                                Last seen: {new Date(tracking.last_checked_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-6 p-3 bg-blue-50 rounded-lg">
                      <div className="text-sm text-blue-800 text-center font-medium">
                        Prices updated every 6 hours from verified retailers
                      </div>
                      {cheapestPrices.length > 1 && (
                        <div className="text-xs text-blue-600 text-center mt-1">
                          Price range: ${(cheapestPrices[cheapestPrices.length - 1].price - cheapestPrices[0].price).toFixed(2)} difference
                        </div>
                      )}
                      <div className="text-xs text-gray-500 text-center mt-1">
                        Total retailers tracked: {totalTrackedSources}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-500 mb-4">
                      <DollarSign className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p className="text-lg font-medium">Price tracking in progress</p>
                      <p className="text-sm">We're monitoring retailers for the best prices on this lure</p>
                    </div>
                    <div className="bg-gray-100 rounded-lg p-4">
                      <p className="text-sm text-gray-600">
                        Our price tracking system checks Bass Pro Shops, Cabela's, Dick's Sporting Goods, and Walmart every 6 hours for availability and pricing updates.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {/* Rest of the content - mobile optimized */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">

          {/* Left Column - Rating and Badges */}
        <div className="space-y-4 sm:space-y-6">
          {/* Rating */}
          <div className="flex items-center space-x-4">
            {lure.average_rating && (
              <div className="flex items-center">
                <Star className="h-5 w-5 text-yellow-500 fill-current" />
                <span className="ml-1 font-medium">{lure.average_rating}</span>
                {lure.review_count && (
                  <span className="ml-1 text-gray-500">
                    ({lure.review_count} reviews)
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            {lure.category && (
              <Badge variant="secondary">{lure.category}</Badge>
            )}
            {lure.availability_status && (
              <Badge 
                variant={lure.availability_status === 'in_stock' ? 'default' : 'destructive'}
              >
                {lure.availability_status.replace('_', ' ')}
              </Badge>
            )}
            {lure.featured && (
              <Badge variant="outline">Featured</Badge>
            )}
          </div>

          {/* Description */}
          {lure.description && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 text-sm sm:text-base">{lure.description}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Specifications */}
        <div className="space-y-4 sm:space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Specifications</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                {lure.size && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Size:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.size}</span>
                  </div>
                )}
                {lure.weight && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Weight:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.weight}</span>
                  </div>
                )}
                {lure.length && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Length:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.length}</span>
                  </div>
                )}
                {lure.color && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Color:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.color}</span>
                  </div>
                )}
                {lure.pattern && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Pattern:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.pattern}</span>
                  </div>
                )}
                {lure.hook_size && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Hook Size:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.hook_size}</span>
                  </div>
                )}
                {lure.material && (
                  <div className="flex justify-between sm:block">
                    <span className="font-medium">Material:</span>
                    <span className="sm:ml-2 text-gray-600">{lure.material}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Price History and Alerts Section */}
      {lure && (
        <div className="mt-8 space-y-6">
          {/* Price History Chart */}
          <LurePriceHistory 
            lureId={lure.id} 
            lureName={lure.name}
          />
          
          {/* Price Alerts */}
          <LurePriceAlerts 
            lureId={lure.id}
            lureName={lure.name}
            currentPrice={lure.price_tracking && lure.price_tracking.length > 0 
              ? Math.min(...lure.price_tracking.filter(p => p.in_stock).map(p => p.price))
              : undefined
            }
          />
        </div>
      )}
    </div>
  );
}