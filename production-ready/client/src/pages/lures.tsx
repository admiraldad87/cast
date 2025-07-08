import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/ui/star-rating';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown, 
  ChevronUp,
  SlidersHorizontal,
  DollarSign,
  Tag,
  Percent
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

// Define interfaces for the components
interface PriceData {
  id: number;
  price: string;
  sourceName: string;
  sourceLogo?: string;
  sourceUrl?: string;
  inStock: boolean;
  lastChecked?: string;
}

interface Lure {
  id: number;
  name: string;
  slug: string;
  description?: string;
  categoryId?: number;
  categoryName?: string;
  brandId?: number;
  brandName?: string;
  manufacturer?: string;
  price?: string;
  featuredImage?: string;
  averageRating?: number;
  reviewCount?: number;
  viewCount?: number;
  createdAt?: string;
  hasPriceData?: boolean;
  prices?: PriceData[];
  currentLowestPrice?: {
    price: string;
    sourceName: string;
    sourceLogo?: string;
  };
}

// Helper function to calculate the minimum price from price tracking data
const calculateMinPrice = (lure: any): number => {
  if (!lure?.prices || lure.prices.length === 0) {
    return lure.price ? parseFloat(lure.price) : 0;
  }
  
  const minPriceObj = lure.prices.reduce((min: any, current: any) => {
    return Number(current.price) < Number(min.price) ? current : min;
  }, lure.prices[0]);
  
  return parseFloat(minPriceObj.price);
};

// Helper function to calculate savings percentage
const calculateSavingsPercentage = (lure: any): number => {
  if (!lure?.prices || lure.prices.length <= 1 || !lure.currentLowestPrice) return 0;
  
  const lowestPrice = parseFloat(lure.currentLowestPrice.price);
  const prices = lure.prices.map((p: any) => parseFloat(p.price));
  const avgPrice = prices.reduce((sum: number, price: number) => sum + price, 0) / prices.length;
  
  if (avgPrice <= 0) return 0;
  return Math.round(((avgPrice - lowestPrice) / avgPrice) * 100);
};

// Format price helper function
const formatPrice = (price: number | string): string => {
  return `$${parseFloat(price.toString()).toFixed(2)}`;
};

export default function LuresPage() {
  // State for filtering and sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [sortBy, setSortBy] = useState('best-deal');
  const [showFilters, setShowFilters] = useState(false);
  const [trackingFilter, setTrackingFilter] = useState<string | null>(null);

  // Define interfaces for API responses
  interface Category {
    id: number;
    name: string;
  }

  interface LuresResponse {
    lures: Lure[];
  }

  // Fetch lures data
  const { data, isLoading } = useQuery<LuresResponse>({
    queryKey: ['/api/lures'],
  });
  
  const lures = data || { lures: [] };

  // Fetch categories for filter
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['/api/lures/categories'],
  });

  // Filter and sort the lures
  const filteredLures = lures?.lures
    ? lures.lures.filter((lure) => {
        // Search filter
        const matchesSearch = searchQuery
          ? lure.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (lure.description && lure.description.toLowerCase().includes(searchQuery.toLowerCase()))
          : true;

        // Category filter
        const matchesCategory = categoryFilter 
          ? lure.categoryId === parseInt(categoryFilter) 
          : true;

        // Price filter
        const lurePrice = lure.price ? parseFloat(lure.price) : null;
        const matchesPrice = lurePrice 
          ? lurePrice >= priceRange[0] && lurePrice <= priceRange[1]
          : true;

        return matchesSearch && matchesCategory && matchesPrice;
      })
    : [];

  // Apply tracking filter
  const trackingFilteredLures = trackingFilter 
    ? filteredLures.filter((lure) => {
        if (trackingFilter === 'tracked') {
          return lure.hasPriceData === true;
        } else if (trackingFilter === 'deals') {
          return lure.hasPriceData && calculateSavingsPercentage(lure) >= 10;
        } else if (trackingFilter === 'in-stock') {
          return lure.hasPriceData && lure.prices && lure.prices.some((p) => p.inStock);
        }
        return true;
      })
    : filteredLures;

  // Sort the filtered lures
  const sortedLures = [...trackingFilteredLures].sort((a, b) => {
    switch (sortBy) {
      case 'price-asc':
        return (calculateMinPrice(a) || 0) - (calculateMinPrice(b) || 0);
      case 'price-desc':
        return (calculateMinPrice(b) || 0) - (calculateMinPrice(a) || 0);
      case 'rating':
        return (b.averageRating || 0) - (a.averageRating || 0);
      case 'newest':
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      case 'alphabetical':
        return a.name.localeCompare(b.name);
      case 'best-deal':
        return calculateSavingsPercentage(b) - calculateSavingsPercentage(a);
      case 'popular':
      default:
        return (b.viewCount || 0) - (a.viewCount || 0);
    }
  });

  // Reset filters
  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter(null);
    setPriceRange([0, 200]);
    setSortBy('best-deal');
    setTrackingFilter(null);
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <Helmet>
        <title>Fishing Lure Catalog</title>
        <meta name="description" content="Browse our collection of fishing lures" />
      </Helmet>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Fishing Lure Catalog</h1>
          <p className="text-muted-foreground mt-1">
            Find the perfect lure for your next fishing adventure
          </p>
        </div>

        <div className="flex gap-2">
          {/* Sort dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Sort
                <ChevronDown className="h-4 w-4 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuRadioGroup value={sortBy} onValueChange={setSortBy}>
                <DropdownMenuRadioItem value="best-deal">Best Deals</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="popular">Most Popular</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="rating">Highest Rated</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="price-asc">Price: Low to High</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="price-desc">Price: High to Low</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="newest">Newest First</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="alphabetical">Alphabetical</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Filter sidebar trigger (for mobile) */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="sm:hidden">
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-md">
              <SheetHeader>
                <SheetTitle>Filter Lures</SheetTitle>
                <SheetDescription>
                  Apply filters to find the perfect lure
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Categories */}
                <div>
                  <h3 className="font-medium mb-3">Lure Categories</h3>
                  <div className="space-y-2">
                    {categories && categories.length > 0 ? (
                      categories.map((category) => (
                        <div key={category.id} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`cat-${category.id}`} 
                            checked={categoryFilter === category.id.toString()}
                            onCheckedChange={(checked) => 
                              setCategoryFilter(checked ? category.id.toString() : null)
                            }
                          />
                          <label 
                            htmlFor={`cat-${category.id}`}
                            className="text-sm cursor-pointer"
                          >
                            {category.name}
                          </label>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-sm">Loading categories...</p>
                    )}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <h3 className="font-medium mb-3">Price Range</h3>
                  <div className="space-y-3">
                    <Slider
                      value={priceRange}
                      min={0}
                      max={200}
                      step={5}
                      onValueChange={(value) => setPriceRange(value as [number, number])}
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-sm">${priceRange[0]}</span>
                      <span className="text-sm">${priceRange[1]}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Action buttons */}
                <div className="flex justify-between pt-4">
                  <Button variant="outline" onClick={resetFilters}>
                    Reset All
                  </Button>
                  <SheetClose asChild>
                    <Button>Apply Filters</Button>
                  </SheetClose>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Search and filter bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        {/* Search input */}
        <div className="relative flex-grow">
          <Input
            placeholder="Search for lures..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1 h-8 w-8"
              onClick={() => setSearchQuery('')}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Desktop filters */}
        <div className="hidden sm:flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            className="flex items-center gap-1"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="h-4 w-4" />
            Filters
            {showFilters ? (
              <ChevronUp className="h-3 w-3 ml-1" />
            ) : (
              <ChevronDown className="h-3 w-3 ml-1" />
            )}
          </Button>

          {categoryFilter && (
            <Badge
              variant="outline"
              className="flex items-center gap-1"
            >
              {categories && categories.find(c => c.id.toString() === categoryFilter)?.name}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 ml-1"
                onClick={() => setCategoryFilter(null)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}

          {(priceRange[0] > 0 || priceRange[1] < 200) && (
            <Badge variant="outline" className="flex items-center gap-1">
              ${priceRange[0]} - ${priceRange[1]}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 ml-1"
                onClick={() => setPriceRange([0, 200])}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}

          {(searchQuery || categoryFilter || priceRange[0] > 0 || priceRange[1] < 200) && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={resetFilters}
            >
              Clear all
            </Button>
          )}
        </div>
      </div>

      {/* Advanced desktop filter panel */}
      {showFilters && (
        <div className="hidden sm:block bg-muted/30 rounded-lg p-6 mb-8 border">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Categories */}
            <div>
              <h3 className="font-medium mb-3">Lure Categories</h3>
              <Select value={categoryFilter || ''} onValueChange={(value) => setCategoryFilter(value || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {categories && categories.length > 0 && categories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Price Range */}
            <div>
              <h3 className="font-medium mb-3">Price Range</h3>
              <div className="space-y-3 px-2">
                <Slider
                  value={priceRange}
                  min={0}
                  max={200}
                  step={5}
                  onValueChange={(value) => setPriceRange(value as [number, number])}
                />
                <div className="flex items-center justify-between">
                  <span className="text-sm">${priceRange[0]}</span>
                  <span className="text-sm">${priceRange[1]}</span>
                </div>
              </div>
            </div>

            {/* Price Tracking Filter */}
            <div>
              <h3 className="font-medium mb-3">Price Tracking</h3>
              <Select value={trackingFilter || ''} onValueChange={(value) => setTrackingFilter(value || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Lures" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Lures</SelectItem>
                  <SelectItem value="tracked">Price Tracked</SelectItem>
                  <SelectItem value="deals">Best Deals (10%+ Off)</SelectItem>
                  <SelectItem value="in-stock">In Stock</SelectItem>
                </SelectContent>
              </Select>
              {trackingFilter && (
                <p className="text-xs text-muted-foreground mt-2">
                  {trackingFilter === 'tracked' ? 'Showing only lures with price tracking data' : 
                   trackingFilter === 'deals' ? 'Showing lures with at least 10% savings' : 
                   'Showing only lures currently in stock'}
                </p>
              )}
            </div>

            {/* Sort By */}
            <div>
              <h3 className="font-medium mb-3">Sort Results</h3>
              <Select value={sortBy} onValueChange={(value) => setSortBy(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="best-deal">Best Deals</SelectItem>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="alphabetical">Alphabetical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* Results count */}
      {/* Price tracking filter tabs */}
      <div className="flex flex-wrap gap-3 mb-6 border-b">
        <Button
          variant={trackingFilter === null ? "default" : "ghost"}
          size="sm"
          onClick={() => setTrackingFilter(null)}
          className="rounded-none rounded-t-md border-b-2 border-b-transparent data-[state=active]:border-b-primary"
          data-state={trackingFilter === null ? "active" : "inactive"}
        >
          All Lures
        </Button>
        <Button
          variant={trackingFilter === 'tracked' ? "default" : "ghost"}
          size="sm"
          onClick={() => setTrackingFilter('tracked')}
          className="rounded-none rounded-t-md border-b-2 border-b-transparent data-[state=active]:border-b-primary"
          data-state={trackingFilter === 'tracked' ? "active" : "inactive"}
        >
          <Tag className="h-4 w-4 mr-2" />
          Price Tracked
        </Button>
        <Button
          variant={trackingFilter === 'deals' ? "default" : "ghost"}
          size="sm"
          onClick={() => setTrackingFilter('deals')}
          className="rounded-none rounded-t-md border-b-2 border-b-transparent data-[state=active]:border-b-primary"
          data-state={trackingFilter === 'deals' ? "active" : "inactive"}
        >
          <Percent className="h-4 w-4 mr-2" />
          Best Deals
        </Button>
        <Button
          variant={trackingFilter === 'in-stock' ? "default" : "ghost"}
          size="sm"
          onClick={() => setTrackingFilter('in-stock')}
          className="rounded-none rounded-t-md border-b-2 border-b-transparent data-[state=active]:border-b-primary"
          data-state={trackingFilter === 'in-stock' ? "active" : "inactive"}
        >
          <DollarSign className="h-4 w-4 mr-2" />
          In Stock
        </Button>
      </div>

      {/* Results count */}
      <div className="flex justify-between items-center mb-6">
        <p className="text-muted-foreground">
          {sortedLures.length} {sortedLures.length === 1 ? 'result' : 'results'}
          {searchQuery && <span> for "{searchQuery}"</span>}
          {trackingFilter && (
            <span> with {trackingFilter === 'tracked' ? 'price tracking' : trackingFilter === 'deals' ? 'special deals' : 'in-stock availability'}</span>
          )}
        </p>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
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
      )}

      {/* Lures grid */}
      {!isLoading && (
        <>
          {sortedLures.length === 0 ? (
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold mb-2">No lures found</h2>
              <p className="text-muted-foreground mb-6">
                Try adjusting your filters or search terms
              </p>
              <Button onClick={resetFilters}>Clear Filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {sortedLures.map((lure: any) => (
                <Link href={`/lures/${lure.slug}`} key={lure.id}>
                  <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow h-full">
                    <div className="aspect-square bg-muted flex items-center justify-center p-4 relative">
                      {lure.featuredImage ? (
                        <img
                          src={lure.featuredImage}
                          alt={lure.name}
                          className="object-contain max-h-full max-w-full"
                        />
                      ) : (
                        <div className="text-muted-foreground text-sm">No image</div>
                      )}
                      
                      {/* Price tracking badges */}
                      {lure.hasPriceData && (
                        <div className="absolute top-2 right-2 flex flex-col gap-1">
                          {lure.currentLowestPrice && calculateSavingsPercentage(lure) >= 10 && (
                            <Badge className="bg-green-600 text-white hover:bg-green-700">
                              {calculateSavingsPercentage(lure)}% OFF
                            </Badge>
                          )}
                          
                          {lure.prices && lure.prices.some((p: any) => p.inStock) && (
                            <Badge variant="outline" className="bg-background">
                              In Stock
                            </Badge>
                          )}
                        </div>
                      )}
                      
                      {/* Best price source */}
                      {lure.hasPriceData && lure.currentLowestPrice && (
                        <div className="absolute bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm p-2">
                          <div className="flex items-center gap-2 text-sm">
                            {lure.currentLowestPrice.sourceLogo ? (
                              <Avatar className="h-5 w-5">
                                <AvatarImage src={lure.currentLowestPrice.sourceLogo} alt={lure.currentLowestPrice.sourceName} />
                                <AvatarFallback>{lure.currentLowestPrice.sourceName.substring(0, 1)}</AvatarFallback>
                              </Avatar>
                            ) : (
                              <Tag className="h-4 w-4" />
                            )}
                            <span className="line-clamp-1">
                              {formatPrice(lure.currentLowestPrice.price)} at {lure.currentLowestPrice.sourceName}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg truncate">{lure.name}</h3>

                      <div className="flex flex-wrap gap-2 mt-1 mb-2">
                        {lure.categoryName && (
                          <Badge variant="outline">
                            {lure.categoryName}
                          </Badge>
                        )}
                        
                        {lure.hasPriceData && (
                          <Badge variant="secondary">
                            <Tag className="h-3 w-3 mr-1" /> Price Tracked
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1 mb-2">
                        <StarRating rating={lure.averageRating || 0} />
                        <span className="text-xs text-muted-foreground">
                          ({lure.reviewCount || 0})
                        </span>
                      </div>

                      {lure.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {lure.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between">
                        {lure.manufacturer && (
                          <p className="text-xs text-muted-foreground truncate">
                            {lure.manufacturer}
                          </p>
                        )}

                        <div className="text-right">
                          {lure.hasPriceData ? (
                            <>
                              <p className="font-semibold">
                                {formatPrice(calculateMinPrice(lure))}
                              </p>
                              {lure.prices && lure.prices.length > 0 && (
                                <p className="text-xs text-muted-foreground">
                                  {lure.prices.length} source{lure.prices.length !== 1 ? 's' : ''}
                                </p>
                              )}
                            </>
                          ) : lure.price ? (
                            <p className="font-semibold">${parseFloat(lure.price).toFixed(2)}</p>
                          ) : null}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}