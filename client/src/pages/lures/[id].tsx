import React, { useState } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Heart,
  Share2,
  Star,
  ShoppingCart,
  Eye,
  Fish,
  Target,
  Waves,
  MapPin,
  Calendar,
  Ruler,
  Weight,
  Palette,
  DollarSign,
  Bell,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  CheckCircle,
  Clock,
  Award,
  Users,
  MessageSquare,
  ChevronRight,
  Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger 
} from '@/components/ui/tooltip';

interface LureData {
  id: number;
  name: string;
  brand?: string;
  model?: string;
  type?: string;
  description?: string;
  imageUrl?: string;
  weight?: string;
  length?: string;
  colors?: string;
  waterType?: string;
  depthRange?: string;
  bestSeasons?: string;
  targetSpecies?: string;
  retrievalTips?: string;
  bestConditions?: string;
  effectivenessRating?: string;
  isVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
  averageRating?: number;
  reviewCount?: number;
  viewCount?: number;
  hasPriceData?: boolean;
  prices?: any[];
  reviews?: any[];
}

export default function LureDetailPage() {
  const { id } = useParams();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [isFavorited, setIsFavorited] = useState(false);

  const { data: lure, isLoading, error } = useQuery<LureData>({
    queryKey: ['/api/lures', id],
    queryFn: async () => {
      const response = await fetch(`/api/lures/${id}`);
      if (!response.ok) {
        throw new Error('Lure not found');
      }
      return response.json();
    },
    enabled: !!id
  });

  const formatSpecValue = (value: string | null | undefined): string => {
    if (!value) return 'Not specified';
    return value;
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/4 mb-6"></div>
            <div className="grid lg:grid-cols-2 gap-8">
              <div className="h-96 bg-gray-300 rounded-xl"></div>
              <div className="space-y-4">
                <div className="h-8 bg-gray-300 rounded w-3/4"></div>
                <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                <div className="h-20 bg-gray-300 rounded"></div>
                <div className="h-10 bg-gray-300 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !lure) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl">
              <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Lure Not Found
              </h1>
              <p className="text-muted-foreground mb-6">
                The lure you're looking for doesn't exist or has been removed.
              </p>
              <Link href="/lures">
                <Button className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Lures
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <Helmet>
          <title>{lure.name} - Fishing Lure Details | OurCasts</title>
          <meta name="description" content={`Detailed information about ${lure.name} fishing lure. ${lure.description || 'Expert reviews, specifications, and where to buy.'}`} />
        </Helmet>

        <div className="container mx-auto px-4 py-8">
          <div className="max-w-7xl mx-auto">
            {/* Breadcrumb Navigation */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-sm text-muted-foreground mb-6"
            >
              <Link href="/lures" className="hover:text-primary transition-colors">
                Lures
              </Link>
              <ChevronRight className="h-4 w-4" />
              <span className="font-medium text-foreground">{lure.name}</span>
            </motion.div>

            {/* Hero Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid lg:grid-cols-2 gap-8 mb-8"
            >
              {/* Lure Image */}
              <Card className="overflow-hidden bg-white/50 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="p-0">
                  <div className="aspect-square bg-gradient-to-br from-blue-100 to-blue-50 dark:from-blue-900/20 dark:to-blue-800/20 flex items-center justify-center relative">
                    {lure.imageUrl ? (
                      <img
                        src={lure.imageUrl}
                        alt={lure.name}
                        className="max-h-full max-w-full object-contain p-8"
                        onError={(e) => {
                          e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMDAgNjBDODAgNjAgNjAgNzAgNjAgOTBDNjAgMTEwIDgwIDEyMCAxMDAgMTIwQzEyMCAxMjAgMTQwIDExMCAxNDAgOTBDMTQwIDcwIDEyMCA2MCAxMDAgNjBaIiBmaWxsPSIjRDFENUq5Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iODUiIHI9IjUiIGZpbGw9IiM2QjcyODAiLz4KPHBhdGggZD0iTTEwMCA5NUMxMDUgOTUgMTEwIDkwIDExMCA4NUgxMTVDMTE1IDkyIDEwOCAxMDAgMTAwIDEwMEM5MiAxMDAgODUgOTIgODUgODVIOTBDOTAgOTAgOTUgOTUgMTAwIDk1WiIgZmlsbD0iIzZCNzI4MCIvPgo8L3N2Zz4=';
                        }}
                      />
                    ) : (
                      <div className="text-center">
                        <Fish className="h-24 w-24 text-blue-300 mx-auto mb-4" />
                        <p className="text-muted-foreground">No image available</p>
                      </div>
                    )}
                    
                    {/* Verification Badge */}
                    {lure.isVerified && (
                      <div className="absolute top-4 left-4">
                        <Tooltip>
                          <TooltipTrigger>
                            <Badge className="bg-green-600 text-white gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Verified
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            This lure has been verified by our experts
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    )}

                    {/* View Counter */}
                    <div className="absolute bottom-4 right-4 bg-black/20 backdrop-blur-sm rounded-lg px-2 py-1 text-white text-xs flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {lure.viewCount || 0}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Lure Details */}
              <div className="space-y-6">
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <motion.h1 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-2"
                      >
                        {lure.name}
                      </motion.h1>
                      {lure.brand && (
                        <motion.p 
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.1 }}
                          className="text-lg text-muted-foreground mb-2"
                        >
                          by {lure.brand}
                        </motion.p>
                      )}
                      
                      {/* Type Badge */}
                      {lure.type && (
                        <motion.div
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 }}
                        >
                          <Badge variant="outline" className="text-sm capitalize">
                            {lure.type.replace('_', ' ')}
                          </Badge>
                        </motion.div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex gap-2"
                    >
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="icon"
                            onClick={() => setIsFavorited(!isFavorited)}
                          >
                            <Heart className={`h-4 w-4 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`} />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                        </TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="outline" size="icon">
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Share this lure</TooltipContent>
                      </Tooltip>
                    </motion.div>
                  </div>

                  {/* Rating */}
                  {lure.averageRating && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="flex items-center gap-3 mb-4"
                    >
                      <div className="flex items-center gap-1">
                        {renderStars(Math.round(lure.averageRating))}
                      </div>
                      <span className="font-semibold">{lure.averageRating.toFixed(1)}</span>
                      <span className="text-muted-foreground">
                        ({lure.reviewCount || 0} review{(lure.reviewCount || 0) !== 1 ? 's' : ''})
                      </span>
                    </motion.div>
                  )}

                  {/* Description */}
                  {lure.description && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                      className="mb-6"
                    >
                      <p className="text-muted-foreground leading-relaxed">
                        {lure.description}
                      </p>
                    </motion.div>
                  )}

                  {/* Quick Stats */}
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="grid grid-cols-2 gap-4"
                  >
                    {lure.weight && (
                      <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <Weight className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-xs text-muted-foreground">Weight</p>
                          <p className="font-medium">{lure.weight} oz</p>
                        </div>
                      </div>
                    )}
                    
                    {lure.length && (
                      <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <Ruler className="h-4 w-4 text-green-600" />
                        <div>
                          <p className="text-xs text-muted-foreground">Length</p>
                          <p className="font-medium">{lure.length} in</p>
                        </div>
                      </div>
                    )}
                    
                    {lure.colors && (
                      <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <Palette className="h-4 w-4 text-purple-600" />
                        <div>
                          <p className="text-xs text-muted-foreground">Color</p>
                          <p className="font-medium">{lure.colors}</p>
                        </div>
                      </div>
                    )}
                    
                    {lure.type && (
                      <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <Fish className="h-4 w-4 text-orange-600" />
                        <div>
                          <p className="text-xs text-muted-foreground">Type</p>
                          <p className="font-medium capitalize">{lure.type.replace('_', ' ')}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </div>
              </div>
            </motion.div>

            {/* Detailed Information Tabs */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
                <TabsList className="grid w-full grid-cols-4 mb-8">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="specifications">Specs</TabsTrigger>
                  <TabsTrigger value="usage">Usage Tips</TabsTrigger>
                  <TabsTrigger value="reviews">Reviews</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Fishing Conditions */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Waves className="h-5 w-5 text-blue-600" />
                          Best Conditions
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {lure.bestSeasons && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-1">Seasons</p>
                            <p>{formatSpecValue(lure.bestSeasons)}</p>
                          </div>
                        )}
                        {lure.waterType && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-1">Water Type</p>
                            <p>{formatSpecValue(lure.waterType)}</p>
                          </div>
                        )}
                        {lure.depthRange && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-1">Depth Range</p>
                            <p>{formatSpecValue(lure.depthRange)}</p>
                          </div>
                        )}
                        {lure.bestConditions && (
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-1">Conditions</p>
                            <p>{formatSpecValue(lure.bestConditions)}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Target Species */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Target className="h-5 w-5 text-green-600" />
                          Target Species
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>{formatSpecValue(lure.targetSpecies)}</p>
                        {lure.effectivenessRating && (
                          <div className="mt-4">
                            <p className="text-sm font-medium text-muted-foreground mb-2">Effectiveness</p>
                            <div className="flex items-center gap-2">
                              <Progress value={parseFloat(lure.effectivenessRating) * 20} className="flex-1" />
                              <span className="text-sm font-medium">{lure.effectivenessRating}/5</span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="specifications" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Technical Specifications</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Weight:</span>
                            <span className="font-medium">{formatSpecValue(lure.weight)} oz</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Length:</span>
                            <span className="font-medium">{formatSpecValue(lure.length)} in</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Colors:</span>
                            <span className="font-medium">{formatSpecValue(lure.colors)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Type:</span>
                            <span className="font-medium capitalize">{formatSpecValue(lure.type?.replace('_', ' '))}</span>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Brand:</span>
                            <span className="font-medium">{formatSpecValue(lure.brand)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Model:</span>
                            <span className="font-medium">{formatSpecValue(lure.model)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Water Type:</span>
                            <span className="font-medium">{formatSpecValue(lure.waterType)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Depth Range:</span>
                            <span className="font-medium">{formatSpecValue(lure.depthRange)}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="usage" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Info className="h-5 w-5 text-blue-600" />
                        Usage Tips & Techniques
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {lure.retrievalTips ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                          <p>{lure.retrievalTips}</p>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Fish className="h-12 w-12 mx-auto mb-4 opacity-30" />
                          <p>No usage tips available yet.</p>
                          <p className="text-sm">Check back later for expert techniques and tips.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="reviews" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-purple-600" />
                        User Reviews
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8 text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
                        <p>No reviews yet.</p>
                        <p className="text-sm">Be the first to review this lure!</p>
                        <Button className="mt-4">Write a Review</Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </motion.div>

            {/* Back to Lures Button */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-12 text-center"
            >
              <Link href="/lures">
                <Button variant="outline" size="lg" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  Back to All Lures
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}