import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute, useParams } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Star, Heart, Bell, TrendingDown, TrendingUp, DollarSign, Calendar, MapPin, Fish, Target, User, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface LureDetails {
  id: number;
  name: string;
  brand: string;
  model: string;
  lureType: string;
  waterType: string;
  depthRange: string;
  season: string;
  description: string | null;
  imageUrl: string | null;
  currentPrice: number | null;
  averageRating: number | null;
  reviewCount: number;
  priceHistory: Array<{
    price: number;
    date: string;
    source: string;
  }>;
  reviews: Array<{
    id: number;
    rating: number;
    review: string;
    userName: string;
    createdAt: string;
  }>;
  techniques: Array<{
    id: number;
    title: string;
    description: string;
    season: string;
    waterConditions: string;
  }>;
}

export default function LureDetailPage() {
  // Handle both URL formats: /lures/:id and /lure/:brand/:name/:id
  const [, regularParams] = useRoute("/lures/:id");
  const [, seoParams] = useRoute("/lure/:brand/:name/:id");

  const lureId = regularParams?.id || seoParams?.id;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState("");
  const [priceAlertTarget, setPriceAlertTarget] = useState("");
  const [showPriceAlert, setShowPriceAlert] = useState(false);

  const { data: lure, isLoading } = useQuery({
    queryKey: [`/api/lures/${lureId}`],
    enabled: !!lureId
  });

  const addReviewMutation = useMutation({
    mutationFn: (data: { rating: number; review: string }) =>
      apiRequest(`/api/lures/${lureId}/reviews`, {
        method: "POST",
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/lures/${lureId}`] });
      setReviewText("");
      setReviewRating(5);
      toast({
        title: "Review Added",
        description: "Your review has been successfully added!"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add review. Please try again.",
        variant: "destructive"
      });
    }
  });

  const addPriceAlertMutation = useMutation({
    mutationFn: (targetPrice: number) =>
      apiRequest(`/api/lures/${lureId}/price-alerts`, {
        method: "POST",
        body: JSON.stringify({ targetPrice })
      }),
    onSuccess: () => {
      setPriceAlertTarget("");
      setShowPriceAlert(false);
      toast({
        title: "Price Alert Set",
        description: "You'll be notified when the price drops to your target!"
      });
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to set price alert. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleAddReview = () => {
    if (!reviewText.trim()) {
      toast({
        title: "Error",
        description: "Please write a review before submitting.",
        variant: "destructive"
      });
      return;
    }
    addReviewMutation.mutate({ rating: reviewRating, review: reviewText });
  };

  const handleSetPriceAlert = () => {
    const targetPrice = parseFloat(priceAlertTarget);
    if (isNaN(targetPrice) || targetPrice <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid price.",
        variant: "destructive"
      });
      return;
    }
    addPriceAlertMutation.mutate(targetPrice);
  };

  const formatPrice = (price: number | null) => {
    if (!price) return "Price N/A";
    return `$${price.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 bg-gray-200 rounded"></div>
            <div className="space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!lure) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Lure Not Found</h1>
        <p className="text-gray-600 mb-4">The lure you're looking for doesn't exist.</p>
        <Button onClick={() => window.history.back()}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{lure.name}</h1>
            <p className="text-lg text-gray-600">{lure.brand} - {lure.model}</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" size="sm">
              <Heart className="w-4 h-4 mr-2" />
              Add to Favorites
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowPriceAlert(true)}
            >
              <Bell className="w-4 h-4 mr-2" />
              Price Alert
            </Button>
          </div>
        </div>

        <div className="flex items-center space-x-4">
            {lure.lureType && (
              <Badge variant="secondary" className="capitalize">
                {lure.lureType.replace('_', ' ')}
              </Badge>
            )}
            {lure.waterType && (
              <Badge variant="outline" className="capitalize">
                {lure.waterType}
              </Badge>
            )}
            {lure.season && (
              <Badge variant="outline" className="capitalize">
                {lure.season}
              </Badge>
            )}
          </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Image */}
        <div className="aspect-square relative overflow-hidden rounded-lg bg-gradient-to-br from-blue-100 to-green-100">
          {lure.imageUrl ? (
            <img
              src={lure.imageUrl}
              alt={lure.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Fish className="w-24 h-24 text-gray-400" />
            </div>
          )}
        </div>

        {/* Lure Info */}
        <div className="space-y-6">
          {/* Price Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="w-5 h-5 mr-2 text-green-600" />
                Current Price
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 mb-2">
                {formatPrice(lure.currentPrice)}
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>Last updated: {formatDate(new Date().toISOString())}</span>
              </div>
            </CardContent>
          </Card>

          {/* Rating Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Star className="w-5 h-5 mr-2 text-yellow-500" />
                User Rating
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2 mb-2">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-5 h-5 ${
                        star <= (lure.averageRating || 0)
                          ? "text-yellow-500 fill-current"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-lg font-semibold">
                  {lure.averageRating?.toFixed(1) || "No ratings"}
                </span>
                <span className="text-gray-600">
                  ({lure.reviewCount} reviews)
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Specifications */}
          <Card>
            <CardHeader>
              <CardTitle>Specifications</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-600">Water Type</Label>
                <p className="capitalize">{lure.waterType}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600">Depth Range</Label>
                <p className="capitalize">{lure.depthRange.replace('_', '-')}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600">Best Season</Label>
                <p className="capitalize">{lure.season}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-600">Type</Label>
                <p className="capitalize">{lure.lureType.replace('_', ' ')}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Price Alert Modal */}
      {showPriceAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Set Price Alert</CardTitle>
              <CardDescription>
                Get notified when the price drops to your target
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="targetPrice">Target Price</Label>
                <Input
                  id="targetPrice"
                  type="number"
                  step="0.01"
                  placeholder="Enter target price"
                  value={priceAlertTarget}
                  onChange={(e) => setPriceAlertTarget(e.target.value)}
                />
              </div>
              <div className="flex space-x-2">
                <Button 
                  onClick={handleSetPriceAlert}
                  disabled={addPriceAlertMutation.isPending}
                  className="flex-1"
                >
                  {addPriceAlertMutation.isPending ? "Setting..." : "Set Alert"}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowPriceAlert(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs Section */}
      <Tabs defaultValue="description" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="description">Description</TabsTrigger>
          <TabsTrigger value="techniques">Techniques</TabsTrigger>
          <TabsTrigger value="reviews">Reviews ({lure.reviewCount})</TabsTrigger>
          <TabsTrigger value="price-history">Price History</TabsTrigger>
        </TabsList>

        <TabsContent value="description" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>About This Lure</CardTitle>
            </CardHeader>
            <CardContent>
              {lure.description ? (
                <p className="text-gray-700 leading-relaxed">{lure.description}</p>
              ) : (
                <p className="text-gray-500 italic">No description available for this lure.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="techniques" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Fishing Techniques
              </CardTitle>
            </CardHeader>
            <CardContent>
              {lure.techniques && lure.techniques.length > 0 ? (
                <div className="space-y-4">
                  {lure.techniques.map((technique) => (
                    <div key={technique.id} className="border-l-4 border-blue-500 pl-4">
                      <h4 className="font-semibold mb-1">{technique.title}</h4>
                      <p className="text-gray-700 mb-2">{technique.description}</p>
                      <div className="flex space-x-4 text-sm text-gray-600">
                        <span>Season: {technique.season}</span>
                        <span>Conditions: {technique.waterConditions}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 italic">No techniques available. Be the first to share your tips!</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          {/* Add Review */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Plus className="w-5 h-5 mr-2" />
                Write a Review
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Rating</Label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-6 h-6 cursor-pointer ${
                        star <= reviewRating
                          ? "text-yellow-500 fill-current"
                          : "text-gray-300"
                      }`}
                      onClick={() => setReviewRating(star)}
                    />
                  ))}
                  <span className="ml-2 text-sm text-gray-600">
                    {reviewRating} star{reviewRating !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              <div>
                <Label htmlFor="review">Your Review</Label>
                <Textarea
                  id="review"
                  placeholder="Share your experience with this lure..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  rows={4}
                />
              </div>
              <Button 
                onClick={handleAddReview}
                disabled={addReviewMutation.isPending}
              >
                {addReviewMutation.isPending ? "Submitting..." : "Submit Review"}
              </Button>
            </CardContent>
          </Card>

          {/* Reviews List */}
          <div className="space-y-4">
            {lure.reviews && lure.reviews.length > 0 ? (
              lure.reviews.map((review) => (
                <Card key={review.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <User className="w-5 h-5 text-gray-400" />
                        <span className="font-medium">{review.userName}</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= review.rating
                                  ? "text-yellow-500 fill-current"
                                  : "text-gray-300"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <span className="text-sm text-gray-500">
                        {formatDate(review.createdAt)}
                      </span>
                    </div>
                    <p className="text-gray-700">{review.review}</p>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-gray-500 italic">No reviews yet. Be the first to review this lure!</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="price-history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Price History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {lure.priceHistory && lure.priceHistory.length > 0 ? (
                <div className="space-y-2">
                  {lure.priceHistory.map((entry, index) => (
                    <div key={index} className="flex items-center justify-between py-2 border-b">
                      <div>
                        <span className="font-medium">{formatPrice(entry.price)}</span>
                        <span className="text-sm text-gray-600 ml-2">from {entry.source}</span>
                      </div>
                      <span className="text-sm text-gray-500">{formatDate(entry.date)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 italic">No price history available yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* JSON Data Display */}
        <TabsContent value="json" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Raw JSON Data</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted p-4 rounded-lg overflow-x-auto">
                {JSON.stringify(lure, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add JSON tab trigger */}
      <TabsList className="grid w-full grid-cols-5">
        <TabsTrigger value="description">Description</TabsTrigger>
        <TabsTrigger value="techniques">Techniques</TabsTrigger>
        <TabsTrigger value="reviews">Reviews ({lure.reviewCount})</TabsTrigger>
        <TabsTrigger value="price-history">Price History</TabsTrigger>
        <TabsTrigger value="json">JSON</TabsTrigger>
      </TabsList>
    </div>
  );
}