import React from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, ExternalLink, ShoppingCart, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function LureDetailPage() {
  const { id, slug } = useParams();
  const lureId = id || slug; // Support both ID and slug for compatibility
  
  const { data: lure, isLoading, error } = useQuery({
    queryKey: ['/api/lures', lureId],
    queryFn: async () => {
      const response = await fetch(`/api/lures/${lureId}`);
      if (!response.ok) {
        throw new Error('Lure not found');
      }
      return response.json();
    },
    enabled: !!lureId
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/3 mb-4"></div>
          <div className="h-64 bg-gray-300 rounded mb-4"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  if (error || !lure) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Lure Not Found</h1>
          <p className="text-gray-600 mb-4">The lure you're looking for doesn't exist.</p>
          <Link href="/striketime">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to StrikeTime
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back Navigation */}
      <div className="mb-6">
        <Link href="/striketime">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to StrikeTime
          </Button>
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Lure Image */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              {lure.imageUrl ? (
                <img
                  src={lure.imageUrl}
                  alt={lure.name}
                  className="w-full h-64 object-cover rounded-lg"
                />
              ) : (
                <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                  <span className="text-gray-500">No image available</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Lure Details */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{lure.name}</h1>
            {lure.brand && (
              <p className="text-lg text-gray-600 mb-4">by {lure.brand}</p>
            )}
            
            {/* Rating */}
            {lure.averageRating && (
              <div className="flex items-center gap-2 mb-4">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-5 w-5 ${
                        i < Math.floor(lure.averageRating)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600">
                  {lure.averageRating} ({lure.reviewCount} reviews)
                </span>
              </div>
            )}

            {/* Price */}
            {lure.price && (
              <div className="mb-6">
                <span className="text-3xl font-bold text-green-600">
                  ${lure.price}
                </span>
                <span className="text-sm text-gray-500 ml-2">USD</span>
              </div>
            )}
          </div>

          {/* Specifications */}
          <Card>
            <CardHeader>
              <CardTitle>Specifications</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {lure.weight && (
                  <div>
                    <span className="font-medium text-gray-700">Weight:</span>
                    <span className="text-gray-600 ml-2">{lure.weight}</span>
                  </div>
                )}
                {lure.length && (
                  <div>
                    <span className="font-medium text-gray-700">Length:</span>
                    <span className="text-gray-600 ml-2">{lure.length}</span>
                  </div>
                )}
                {lure.color && (
                  <div className="col-span-2">
                    <span className="font-medium text-gray-700">Color:</span>
                    <Badge className="ml-2" style={{backgroundColor: lure.color.toLowerCase(), color: 'white'}}>
                      {lure.color}
                    </Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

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

          {/* Action Buttons */}
          <div className="space-y-3">
            {lure.amazonUrl && (
              <Button className="w-full" size="lg">
                <ShoppingCart className="h-5 w-5 mr-2" />
                Buy on Amazon
              </Button>
            )}
            
            {lure.cabelas && (
              <Button variant="outline" className="w-full" size="lg">
                <ExternalLink className="h-5 w-5 mr-2" />
                View on Cabela's
              </Button>
            )}
            
            {lure.bassProShops && (
              <Button variant="outline" className="w-full" size="lg">
                <ExternalLink className="h-5 w-5 mr-2" />
                View on Bass Pro Shops
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}