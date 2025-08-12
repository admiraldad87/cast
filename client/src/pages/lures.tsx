import { useState, useEffect } from 'react';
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
  Percent,
  TrendingUp,
  Fish,
  ShoppingCart,
  Eye,
  Heart,
  Info,
  ExternalLink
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { motion } from 'framer-motion';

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
  const [brandFilter, setBrandFilter] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [sortBy, setSortBy] = useState('best-deal');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [alphabetFilter, setAlphabetFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [trackingFilter, setTrackingFilter] = useState<string | null>(null);
  const [selectedView, setSelectedView] = useState<'grid' | 'list'>('grid');

  // Define interfaces for API responses
  interface Brand {
    id: number;
    name: string;
  }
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
  
  // Fetch brands for filter
  const { data: brands = [] } = useQuery<Brand[]>({
    queryKey: ['/api/lure-brands'],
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
          
        // Brand filter
        const matchesBrand = brandFilter
          ? lure.manufacturer?.toLowerCase() === brands?.find(b => b.id.toString() === brandFilter)?.name.toLowerCase()
          : true;

        // Price filter
        const lurePrice = lure.price ? parseFloat(lure.price) : null;
        const matchesPrice = lurePrice 
          ? lurePrice >= priceRange[0] && lurePrice <= priceRange[1]
          : true;

        // Alphabet filter
        const matchesAlphabet = alphabetFilter
          ? lure.name.toLowerCase().startsWith(alphabetFilter.toLowerCase())
          : true;

        return matchesSearch && matchesCategory && matchesBrand && matchesPrice && matchesAlphabet;
      })
    : [];

  // Apply tracking filter
  const trackingFilteredLures = trackingFilter 
    ? filteredLures.filter((lure) => {
        const hasPriceData = lure.prices && lure.prices.length > 0;
        if (trackingFilter === 'tracked') {
          return hasPriceData;
        } else if (trackingFilter === 'deals') {
          return hasPriceData && calculateSavingsPercentage(lure) >= 10;
        } else if (trackingFilter === 'in-stock') {
          return hasPriceData && lure.prices && lure.prices.some((p) => p.inStock);
        }
        return true;
      })
    : filteredLures;

  // Sort the filtered lures
  const sortedLures = [...trackingFilteredLures].sort((a, b) => {
    let result = 0;
    
    switch (sortBy) {
      case 'price':
        result = (calculateMinPrice(a) || 0) - (calculateMinPrice(b) || 0);
        break;
      case 'rating':
        result = (a.averageRating || 0) - (b.averageRating || 0);
        break;
      case 'newest':
        result = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        break;
      case 'alphabetical':
        result = a.name.localeCompare(b.name);
        break;
      case 'best-deal':
        result = calculateSavingsPercentage(a) - calculateSavingsPercentage(b);
        break;
      case 'popular':
      default:
        result = (a.viewCount || 0) - (b.viewCount || 0);
        break;
    }
    
    // Apply sort order (asc/desc)
    return sortOrder === 'desc' ? -result : result;
  });

  // Reset filters
  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter(null);
    setBrandFilter(null);
    setPriceRange([0, 200]);
    setSortBy('best-deal');
    setSortOrder('asc');
    setAlphabetFilter(null);
    setTrackingFilter(null);
  };

  // Helper function to toggle sort order
  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  return (
    <TooltipProvider>
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        <Helmet>
          <title>Fishing Lure Catalog - Price Tracking & Expert Reviews | OurCasts</title>
          <meta name="description" content="Discover and compare fishing lures with real-time price tracking, expert reviews, and detailed specifications. Find the best deals on top brands like Strike King, Rapala, and Berkley." />
        </Helmet>

        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-8 mb-8 text-white"
        >
          <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
            <div>
              <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
                <Fish className="h-10 w-10" />
                Fishing Lure Encyclopedia
              </h1>
              <p className="text-blue-100 text-lg max-w-2xl">
                Track prices, compare retailers, and discover the perfect lures for your next catch. 
                Real-time price monitoring across multiple retailers.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2 bg-white/20 backdrop-blur-sm rounded-xl p-6">
              <div className="text-3xl font-bold">{lures?.lures?.length || 0}</div>
              <div className="text-blue-100">Lures Tracked</div>
            </div>
          </div>
        </motion.div>

        {/* Enhanced Stock Tracking Stats Bar */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800 cursor-help">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-600 text-white rounded-lg">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Best Deal</p>
                      <p className="font-semibold">Up to 45% OFF</p>
                    </div>
                  </div>
                </Card>
              </TooltipTrigger>
              <TooltipContent>
                <p>Highest discount found across all retailers</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800 cursor-help">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-600 text-white rounded-lg">
                      <Tag className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Price Tracked</p>
                      <p className="font-semibold">{lures?.lures?.filter(l => l.prices && l.prices.length > 0).length || 0} Lures</p>
                    </div>
                  </div>
                </Card>
              </TooltipTrigger>
              <TooltipContent>
                <p>Lures with real-time price monitoring from Bass Pro Shops, Cabela's, Dick's & Walmart</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800 cursor-help">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-600 text-white rounded-lg">
                      <ShoppingCart className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">In Stock</p>
                      <p className="font-semibold text-green-600">{lures?.lures?.filter(l => l.prices?.some(p => p.inStock)).length || 0} Available</p>
                    </div>
                  </div>
                </Card>
              </TooltipTrigger>
              <TooltipContent>
                <p>Currently available for purchase from tracked retailers</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Card className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200 dark:border-orange-800 cursor-help">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-600 text-white rounded-lg">
                      <Eye className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Categories</p>
                      <p className="font-semibold">{categories?.length || 0} Types</p>
                    </div>
                  </div>
                </Card>
              </TooltipTrigger>
              <TooltipContent>
                <p>Different lure categories available: crankbait, spinnerbait, jigs, soft plastics, etc.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </motion.div>

        {/* Enhanced Controls Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div className="flex gap-2 flex-wrap">
            {/* Enhanced Sort dropdown with asc/desc */}
            <div className="flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4" />
                    Sort: {sortBy === 'best-deal' ? 'Best Deals' : sortBy === 'popular' ? 'Most Popular' : sortBy === 'rating' ? 'Rating' : sortBy === 'price' ? 'Price' : sortBy === 'newest' ? 'Newest' : 'A-Z'}
                    <ChevronDown className="h-4 w-4 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuRadioGroup value={sortBy} onValueChange={setSortBy}>
                    <DropdownMenuRadioItem value="best-deal">
                      <Percent className="h-4 w-4 mr-2" />
                      Best Deals
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="popular">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Most Popular
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="rating">
                      <StarRating rating={5} className="h-4 w-4 mr-2" />
                      Rating
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="price">
                      <DollarSign className="h-4 w-4 mr-2" />
                      Price
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="newest">
                      <Eye className="h-4 w-4 mr-2" />
                      Date Added
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="alphabetical">
                      <SlidersHorizontal className="h-4 w-4 mr-2" />
                      Alphabetical
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              
              {/* Sort order toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSortOrder}
                className="px-2"
                title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
              >
                {sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </div>

            {/* Stock Tracking Filters */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Stock: {trackingFilter === 'tracked' ? 'Tracked' : trackingFilter === 'deals' ? 'Deals' : trackingFilter === 'in-stock' ? 'In Stock' : 'All'}
                  <ChevronDown className="h-4 w-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuRadioGroup value={trackingFilter || 'all'} onValueChange={(value) => setTrackingFilter(value === 'all' ? null : value)}>
                  <DropdownMenuRadioItem value="all">
                    <Eye className="h-4 w-4 mr-2" />
                    All Lures
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="tracked">
                    <Tag className="h-4 w-4 mr-2" />
                    Price Tracked
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="in-stock">
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    In Stock
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="deals">
                    <Percent className="h-4 w-4 mr-2" />
                    Best Deals (10%+ OFF)
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* View toggle */}
            <div className="flex items-center gap-1 border rounded-lg p-1">
              <Button
                variant={selectedView === 'grid' ? 'default' : 'ghost'}
                size="sm"
                className="h-8 px-3"
                onClick={() => setSelectedView('grid')}
              >
                <SlidersHorizontal className="h-4 w-4 rotate-90" />
              </Button>
              <Button
                variant={selectedView === 'list' ? 'default' : 'ghost'}
                size="sm"
                className="h-8 px-3"
                onClick={() => setSelectedView('list')}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
            </div>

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

          {brandFilter && (
            <Badge
              variant="outline"
              className="flex items-center gap-1"
            >
              {brands && brands.find(b => b.id.toString() === brandFilter)?.name}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 ml-1"
                onClick={() => setBrandFilter(null)}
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

          {alphabetFilter && (
            <Badge variant="outline" className="flex items-center gap-1">
              Letter: {alphabetFilter.toUpperCase()}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 ml-1"
                onClick={() => setAlphabetFilter(null)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}
          
          {trackingFilter && (
            <Badge variant="outline" className="flex items-center gap-1">
              {trackingFilter === 'tracked' ? 'Price Tracked' : trackingFilter === 'deals' ? 'Best Deals' : 'In Stock'}
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 p-0 ml-1"
                onClick={() => setTrackingFilter(null)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          )}

          {(searchQuery || categoryFilter || brandFilter || priceRange[0] > 0 || priceRange[1] < 200 || alphabetFilter || trackingFilter) && (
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

      {/* Enhanced desktop filter panel */}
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

            {/* Brand Filter */}
            <div>
              <h3 className="font-medium mb-3">Brand</h3>
              <Select value={brandFilter || ''} onValueChange={(value) => setBrandFilter(value || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Brands" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Brands</SelectItem>
                  {brands && brands.length > 0 && brands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id.toString()}>
                      {brand.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Stock Tracking Filters */}
            <div>
              <h3 className="font-medium mb-3">Stock & Pricing</h3>
              <Select value={trackingFilter || ''} onValueChange={(value) => setTrackingFilter(value || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Lures" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Lures</SelectItem>
                  <SelectItem value="tracked">Price Tracked</SelectItem>
                  <SelectItem value="in-stock">In Stock</SelectItem>
                  <SelectItem value="deals">Best Deals (10%+ OFF)</SelectItem>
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

      {/* Alphabetical Filter Bar */}
      {sortBy === 'alphabetical' && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-white dark:bg-gray-900 border rounded-lg p-4 mb-6"
        >
          <div className="flex items-center gap-2 mb-3">
            <SlidersHorizontal className="h-4 w-4" />
            <span className="font-medium">Filter by Letter:</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 26 }, (_, i) => {
              const letter = String.fromCharCode(65 + i); // A-Z
              const isActive = alphabetFilter === letter;
              return (
                <Button
                  key={letter}
                  variant={isActive ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 w-8 p-0 text-sm"
                  onClick={() => setAlphabetFilter(isActive ? null : letter)}
                >
                  {letter}
                </Button>
              );
            })}
            <Button
              variant="ghost"
              size="sm"
              className="ml-2 text-muted-foreground"
              onClick={() => setAlphabetFilter(null)}
            >
              Clear
            </Button>
          </div>
        </motion.div>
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
          ) : selectedView === 'grid' ? (
            <motion.div 
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {sortedLures.map((lure: any) => (
                <Link href={`/lures/${lure.slug}`} key={lure.id}>
                  <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow h-full">
                    <div className="aspect-square bg-muted flex items-center justify-center p-4 relative">
                      {lure.imageUrl || lure.featuredImage ? (
                        <img
                          src={lure.imageUrl || lure.featuredImage}
                          alt={lure.name}
                          className="object-contain max-h-full max-w-full"
                          onError={(e) => {
                            e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMDAgNjBDODAgNjAgNjAgNzAgNjAgOTBDNjAgMTEwIDgwIDEyMCAxMDAgMTIwQzEyMCAxMjAgMTQwIDExMCAxNDAgOTBDMTQwIDcwIDEyMCA2MCAxMDAgNjBaIiBmaWxsPSIjRDFENUQ5Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iODUiIHI9IjUiIGZpbGw9IiM2QjcyODAiLz4KPHBhdGggZD0iTTEwMCA5NUMxMDUgOTUgMTEwIDkwIDExMCA4NUgxMTVDMTE1IDkyIDEwOCAxMDAgMTAwIDEwMEM5MiAxMDAgODUgOTIgODUgODVIOTBDOTAgOTAgOTUgOTUgMTAwIDk1WiIgZmlsbD0iIzZCNzI4MCIvPgo8L3N2Zz4=';
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-muted-foreground">
                          <Fish className="h-12 w-12 mb-2 opacity-30" />
                          <span className="text-sm">No image</span>
                        </div>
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
            </motion.div>
          ) : (
            <motion.div 
              className="space-y-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {sortedLures.map((lure: any) => (
                <Link href={`/lures/${lure.slug}`} key={lure.id}>
                  <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow">
                    <div className="flex flex-col sm:flex-row">
                      <div className="aspect-square sm:aspect-auto sm:w-48 sm:h-48 bg-muted flex items-center justify-center p-4 relative">
                        {lure.imageUrl || lure.featuredImage ? (
                          <img
                            src={lure.imageUrl || lure.featuredImage}
                            alt={lure.name}
                            className="object-contain max-h-full max-w-full"
                            onError={(e) => {
                              e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMDAgNjBDODAgNjAgNjAgNzAgNjAgOTBDNjAgMTEwIDgwIDEyMCAxMDAgMTIwQzEyMCAxMjAgMTQwIDExMCAxNDAgOTBDMTQwIDcwIDEyMCA2MCAxMDAgNjBaIiBmaWxsPSIjRDFENUQ5Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iODUiIHI9IjUiIGZpbGw9IiM2QjcyODAiLz4KPHBhdGggZD0iTTEwMCA5NUMxMDUgOTUgMTEwIDkwIDExMCA4NUgxMTVDMTE1IDkyIDEwOCAxMDAgMTAwIDEwMEM5MiAxMDAgODUgOTIgODUgODVIOTBDOTAgOTAgOTUgOTUgMTAwIDk1WiIgZmlsbD0iIzZCNzI4MCIvPgo8L3N2Zz4=';
                            }}
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-muted-foreground">
                            <Fish className="h-12 w-12 mb-2 opacity-30" />
                            <span className="text-sm">No image</span>
                          </div>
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
                      </div>
                      
                      <CardContent className="flex-1 p-6">
                        <div className="flex flex-col h-full">
                          <div className="mb-4">
                            <h3 className="font-semibold text-xl mb-2">{lure.name}</h3>
                            
                            <div className="flex flex-wrap gap-2 mb-3">
                              {lure.categoryName && (
                                <Badge variant="outline">
                                  {lure.categoryName}
                                </Badge>
                              )}
                              
                              {lure.manufacturer && (
                                <Badge variant="secondary">
                                  {lure.manufacturer}
                                </Badge>
                              )}
                              
                              {lure.hasPriceData && (
                                <Badge variant="secondary">
                                  <Tag className="h-3 w-3 mr-1" /> Price Tracked
                                </Badge>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-1 mb-3">
                              <StarRating rating={lure.averageRating || 0} />
                              <span className="text-sm text-muted-foreground">
                                ({lure.reviewCount || 0} reviews)
                              </span>
                            </div>
                            
                            {lure.description && (
                              <p className="text-muted-foreground line-clamp-2">
                                {lure.description}
                              </p>
                            )}
                          </div>
                          
                          <div className="mt-auto">
                            {lure.hasPriceData && lure.currentLowestPrice ? (
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-2xl font-bold">
                                    {formatPrice(lure.currentLowestPrice.price)}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    at {lure.currentLowestPrice.sourceName}
                                  </p>
                                </div>
                                {lure.prices && lure.prices.length > 1 && (
                                  <Button variant="outline" size="sm">
                                    Compare {lure.prices.length} Prices
                                  </Button>
                                )}
                              </div>
                            ) : lure.price ? (
                              <p className="text-2xl font-bold">${parseFloat(lure.price).toFixed(2)}</p>
                            ) : (
                              <p className="text-muted-foreground">Price not available</p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </div>
                  </Card>
                </Link>
              ))}
            </motion.div>
          )}
        </>
      )}
      </div>
    </TooltipProvider>
  );
}