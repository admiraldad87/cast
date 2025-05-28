import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { parseLureUrl, buildLureSearchQuery } from '@/utils/url-helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, DollarSign, Star, Package } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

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

  // Query for lure data with price tracking based on URL type
  const { data: lure, isLoading, error } = useQuery<LureWithPricing>({
    queryKey: ['lure', urlComponents],
    queryFn: async () => {
      if (!urlComponents) {
        throw new Error('Invalid lure URL');
      }

      let url: string;
      if (urlComponents.id) {
        // Handle /lures/123 format
        url = `/api/lure/${urlComponents.id}`;
      } else if (urlComponents.species && urlComponents.maker && urlComponents.name) {
        // Handle /lure/species/maker/name format
        const query = buildLureSearchQuery({
          species: urlComponents.species,
          maker: urlComponents.maker,
          name: urlComponents.name
        });
        url = `/api/lure/by-slug?${query}`;
      } else {
        throw new Error('Invalid URL format');
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Lure not found');
      }
      return response.json();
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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image Section */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              {lure.image_url ? (
                <img
                  src={lure.image_url}
                  alt={lure.name}
                  className="w-full h-96 object-contain rounded-lg"
                />
              ) : (
                <div className="w-full h-96 bg-gray-200 rounded-lg flex items-center justify-center">
                  <Package className="h-16 w-16 text-gray-400" />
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

        {/* Details Section */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{lure.name}</h1>
            <p className="text-xl text-gray-600 mt-1">{lure.brand}</p>
            {lure.manufacturer && lure.manufacturer !== lure.brand && (
              <p className="text-sm text-gray-500">by {lure.manufacturer}</p>
            )}
          </div>

          {/* Price Tracking Section - Prominently displayed */}
          {(lure.cheapest_price || lure.price) && (
            <Card className="border-2 border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <DollarSign className="h-5 w-5" />
                  Best Price Found
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-3xl font-bold text-green-700">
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
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Buy Now
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Multi-Retailer Price Comparison */}
          {lure.price_tracking && lure.price_tracking.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Price Comparison Across Retailers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {lure.price_tracking.map((tracking, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                      <div className="flex-1">
                        <div className="font-semibold text-gray-900">{tracking.source_name}</div>
                        <div className="text-2xl font-bold text-blue-600">${tracking.price.toFixed(2)}</div>
                        <div className="text-xs text-gray-500">
                          Last checked: {new Date(tracking.last_checked_at).toLocaleDateString()}
                        </div>
                        <div className={`text-xs font-medium ${tracking.in_stock ? 'text-green-600' : 'text-red-600'}`}>
                          {tracking.in_stock ? '✓ In Stock' : '✗ Out of Stock'}
                        </div>
                      </div>
                      {tracking.url && tracking.in_stock && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => window.open(tracking.url, '_blank')}
                          className="ml-4"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-sm text-gray-600 text-center">
                  Prices are automatically updated every 6 hours from authentic retailer data
                </div>
              </CardContent>
            </Card>
          )}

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
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">{lure.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Specifications */}
          <Card>
            <CardHeader>
              <CardTitle>Specifications</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {lure.size && (
                  <div>
                    <span className="font-medium">Size:</span>
                    <span className="ml-2 text-gray-600">{lure.size}</span>
                  </div>
                )}
                {lure.weight && (
                  <div>
                    <span className="font-medium">Weight:</span>
                    <span className="ml-2 text-gray-600">{lure.weight}</span>
                  </div>
                )}
                {lure.length && (
                  <div>
                    <span className="font-medium">Length:</span>
                    <span className="ml-2 text-gray-600">{lure.length}</span>
                  </div>
                )}
                {lure.color && (
                  <div>
                    <span className="font-medium">Color:</span>
                    <span className="ml-2 text-gray-600">{lure.color}</span>
                  </div>
                )}
                {lure.pattern && (
                  <div>
                    <span className="font-medium">Pattern:</span>
                    <span className="ml-2 text-gray-600">{lure.pattern}</span>
                  </div>
                )}
                {lure.hook_size && (
                  <div>
                    <span className="font-medium">Hook Size:</span>
                    <span className="ml-2 text-gray-600">{lure.hook_size}</span>
                  </div>
                )}
                {lure.material && (
                  <div>
                    <span className="font-medium">Material:</span>
                    <span className="ml-2 text-gray-600">{lure.material}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Star, ArrowLeft, DollarSign, Package, Zap, Target, Calendar, Tag } from "lucide-react";
import LurePriceChart from "@/components/lures/LurePriceChart";