import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, DollarSign, TrendingDown, TrendingUp, Search, Filter } from "lucide-react";
import { Link } from "wouter";

interface Lure {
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
  priceChange: number | null;
}

export default function LuresPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedSpeciesTarget, setSelectedSpeciesTarget] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("name");

  const { data: lures, isLoading } = useQuery({
    queryKey: ['/api/lures', { search: searchTerm, type: selectedType, speciesTarget: selectedSpeciesTarget, sort: sortBy }],
    enabled: true
  });

  const filteredLures = lures || [];

  const formatPrice = (price: number | null) => {
    if (!price) return "Price N/A";
    return `$${Number(price).toFixed(2)}`;
  };

  const formatRating = (rating: number | string | null) => {
    if (!rating) return "No ratings";
    const numRating = typeof rating === 'string' ? parseFloat(rating) : rating;
    if (isNaN(numRating)) return "No ratings";
    return numRating.toFixed(1);
  };

  const getPriceChangeColor = (change: number | null) => {
    if (!change) return "text-gray-500";
    return change > 0 ? "text-red-500" : "text-green-500";
  };

  const getPriceChangeIcon = (change: number | null) => {
    if (!change) return null;
    return change > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Fishing Lure Encyclopedia</h1>
        <p className="text-lg text-gray-600">
          Discover the perfect lures for your next fishing adventure. Compare prices, read reviews, and track your favorites.
        </p>
      </div>

      {/* Search and Filter Bar */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Search lures by name, brand, or model..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline" className="md:w-auto">
            <Filter className="w-4 h-4 mr-2" />
            Advanced Filters
          </Button>
        </div>

        <div className="flex flex-wrap gap-4">
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Lure Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="spinnerbait">Spinnerbait</SelectItem>
              <SelectItem value="crankbait">Crankbait</SelectItem>
              <SelectItem value="jig">Jig</SelectItem>
              <SelectItem value="soft_plastic">Soft Plastic</SelectItem>
              <SelectItem value="topwater">Topwater</SelectItem>
              <SelectItem value="swimbait">Swimbait</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedSpeciesTarget} onValueChange={setSelectedSpeciesTarget}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Species Target" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Species</SelectItem>
              <SelectItem value="bass">Bass</SelectItem>
              <SelectItem value="trout">Trout</SelectItem>
              <SelectItem value="catfish">Catfish</SelectItem>
              <SelectItem value="panfish">Panfish</SelectItem>
              <SelectItem value="walleye">Walleye</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="price_low">Price: Low to High</SelectItem>
              <SelectItem value="price_high">Price: High to Low</SelectItem>
              <SelectItem value="rating">Highest Rated</SelectItem>
              <SelectItem value="newest">Newest First</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results Summary */}
      <div className="mb-6">
        <p className="text-gray-600">
          {isLoading ? "Loading..." : `${filteredLures.length} lures found`}
        </p>
      </div>

      {/* Lures Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-lg"></div>
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredLures.map((lure: Lure) => {
            // Create clean SEO-friendly URL with species, brand and name (no ID)
            const createSeoUrl = (lure: any) => {
              const species = (lure.species_target || 'bass').toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/--+/g, '-');
              const brand = (lure.brand || '').toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/--+/g, '-');
              const name = (lure.name || '').toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/--+/g, '-');
              return `/lure/${species}/${brand}/${name}`;
            };
            
            return (
            <Link key={lure.id} href={createSeoUrl(lure)}>
              <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200 h-full">
                <div className="aspect-square relative overflow-hidden rounded-t-lg">
                  {lure.image_url ? (
                    <img
                      src={lure.image_url}
                      alt={lure.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-100 to-green-100 flex items-center justify-center">
                      <span className="text-gray-500 text-sm">No Image</span>
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="capitalize">
                      {lure.brand || 'Fishing Lure'}
                    </Badge>
                  </div>
                </div>

                <CardHeader className="pb-2">
                  <CardTitle className="text-lg line-clamp-2">{lure.name}</CardTitle>
                  <CardDescription className="flex items-center justify-between">
                    <span>{lure.brand} - {lure.model}</span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {/* Price Information */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      <span className="font-semibold text-lg">
                        {formatPrice(lure.current_price || lure.price)}
                      </span>
                    </div>
                    {lure.priceChange !== null && (
                      <div className={`flex items-center space-x-1 ${getPriceChangeColor(lure.priceChange)}`}>
                        {getPriceChangeIcon(lure.priceChange)}
                        <span className="text-sm font-medium">
                          {Math.abs(lure.priceChange).toFixed(2)}%
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Rating */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      <span className="text-sm">
                        {formatRating(lure.averageRating)} ({lure.reviewCount} reviews)
                      </span>
                    </div>
                  </div>

                  {/* Lure Details */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Water:</span>
                      <span className="capitalize">{lure.waterType}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Weight:</span>
                      <span>{lure.weight || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Season:</span>
                      <span className="capitalize">{lure.season}</span>
                    </div>
                  </div>

                  {lure.description && (
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {lure.description}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredLures.length === 0 && (
        <div className="text-center py-12">
          <div className="mb-4">
            <Search className="w-16 h-16 text-gray-300 mx-auto" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No lures found</h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your search criteria or browse all lures.
          </p>
          <Button onClick={() => {
            setSearchTerm("");
            setSelectedType("all");
            setSelectedSpeciesTarget("all");
          }}>
            Clear Filters
          </Button>
        </div>
      )}
    </div>
  );
}