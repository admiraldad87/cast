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
  Plus,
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

// Clean SVG fallback image
const fallbackSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
  <svg width="200" height="200" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="200" height="200" fill="#F3F4F6"/>
    <path d="M100 60C80 60 60 70 60 90C60 110 80 120 100 120C120 120 140 110 140 90C140 70 120 60 100 60Z" fill="#D1D5D9"/>
    <circle cx="90" cy="85" r="5" fill="#6B7280"/>
    <path d="M100 95C105 95 110 90 110 85H115C115 92 108 100 100 100C92 100 85 92 85 85H90C90 90 95 95 100 95Z" fill="#6B7280"/>
  </svg>
`);

// High-quality lure image URLs
const spinnerbaitImage = '/attached_assets/generated_images/Fishing_spinnerbait_lure_394aa2e1.png';
const crankbaitImage = '/attached_assets/generated_images/Red_white_crankbait_lure_46c9ec95.png';
const spoonImage = '/attached_assets/generated_images/Silver_spoon_fishing_lure_c5361d62.png';
const softPlasticImage = '/attached_assets/generated_images/Soft_plastic_worm_bait_68e63c0a.png';
const topwaterImage = '/attached_assets/generated_images/Topwater_frog_fishing_lure_ee90ba5c.png';

// Function to get high-quality image based on lure type
const getHighQualityLureImage = (lure: any): string => {
  const lureType = (lure.categoryName || lure.type || '').toLowerCase();
  const lureName = (lure.name || '').toLowerCase();
  
  // Match based on lure type/category
  if (lureType.includes('spinnerbait') || lureName.includes('spinnerbait')) {
    return spinnerbaitImage;
  }
  if (lureType.includes('crankbait') || lureName.includes('crankbait')) {
    return crankbaitImage;
  }
  if (lureType.includes('spoon') || lureName.includes('spoon')) {
    return spoonImage;
  }
  if (lureType.includes('topwater') || lureType.includes('frog') || lureName.includes('frog') || lureName.includes('topwater')) {
    return topwaterImage;
  }
  if (lureType.includes('soft') || lureType.includes('plastic') || lureType.includes('worm') || 
      lureName.includes('worm') || lureName.includes('plastic')) {
    return softPlasticImage;
  }
  
  // Default fallback based on brand or name keywords
  if (lureName.includes('strike king') || lureName.includes('rapala')) {
    return crankbaitImage;
  }
  if (lureName.includes('zoom') || lureName.includes('berkley')) {
    return softPlasticImage;
  }
  
  // Default to spinnerbait as it's the most recognizable fishing lure
  return spinnerbaitImage;
};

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
  // Legacy properties for compatibility
  slug?: string;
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

// Animated counter hook
const useAnimatedCounter = (target: number, duration: number = 2000) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const endTime = startTime + duration;

    const animate = () => {
      const now = Date.now();
      const progress = Math.min((now - startTime) / duration, 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentCount = Math.floor(easeOutQuart * target);
      
      setCount(currentCount);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    animate();
  }, [target, duration]);

  return count;
};

export default function LuresPage() {
  // State for filtering and sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [brandFilter, setBrandFilter] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [sortBy, setSortBy] = useState('best-deal');
  const [showFilters, setShowFilters] = useState(false);
  const [trackingFilter, setTrackingFilter] = useState<string | null>(null);
  const [selectedView, setSelectedView] = useState<'grid' | 'list'>('grid');
  const [allLoadedLures, setAllLoadedLures] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreLures, setHasMoreLures] = useState(true);
  
  // Animated counter for lure count (start animation after 500ms)
  const animatedCount = useAnimatedCounter(564, 2000);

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

  // Fetch lures data with pagination
  const { data: lures, isLoading } = useQuery<Lure[]>({
    queryKey: ['/api/lures', { limit: 12 }],
  });

  // Initialize loaded lures when first data arrives
  useEffect(() => {
    if (lures && allLoadedLures.length === 0) {
      setAllLoadedLures(lures);
      setHasMoreLures(lures.length >= 12);
    }
  }, [lures, allLoadedLures.length]);

  // Handle loading more lures
  const handleLoadMore = async () => {
    setIsLoadingMore(true);
    
    try {
      const response = await fetch(`/api/lures?page=${currentPage + 1}&limit=12`);
      const newLures = await response.json();
      
      if (newLures && newLures.length > 0) {
        setAllLoadedLures(prev => [...prev, ...newLures]);
        setCurrentPage(prev => prev + 1);
        setHasMoreLures(newLures.length >= 12);
      } else {
        setHasMoreLures(false);
      }
    } catch (error) {
      console.error('Error loading more lures:', error);
      setHasMoreLures(false);
    }
    
    // Small delay for smooth UX
    setTimeout(() => setIsLoadingMore(false), 800);
  };

  // Fetch categories for filter
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['/api/lures/categories'],
  });
  
  // Fetch brands for filter
  const { data: brands = [] } = useQuery<Brand[]>({
    queryKey: ['/api/lure-brands'],
  });

  // Filter and sort the lures using accumulated loaded lures
  const filteredLures = allLoadedLures.length > 0
    ? allLoadedLures.filter((lure) => {
        // Search filter
        const matchesSearch = searchQuery
          ? lure.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (lure.description && lure.description.toLowerCase().includes(searchQuery.toLowerCase()))
          : true;

        // Category filter (match by type name)
        const matchesCategory = categoryFilter 
          ? lure.type?.toLowerCase() === categories?.find(c => c.id.toString() === categoryFilter)?.name.toLowerCase()
          : true;
          
        // Brand filter (match by brand name)
        const matchesBrand = brandFilter
          ? lure.brand?.toLowerCase() === brands?.find(b => b.id.toString() === brandFilter)?.name.toLowerCase()
          : true;

        // Price filter (skip for now since we don't have price in basic data)
        const matchesPrice = true;

        return matchesSearch && matchesCategory && matchesBrand && matchesPrice;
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
    setBrandFilter(null);
    setPriceRange([0, 200]);
    setSortBy('best-deal');
    setTrackingFilter(null);
  };

  return (
    <TooltipProvider>
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        <Helmet>
          <title>Community Tackle Box - Lure Collection & Price Tracking | OurCasts</title>
          <meta name="description" content="Explore our community's comprehensive tackle box with 500+ detailed lure specifications, real-time price tracking, and expert fishing tips. Find the perfect lure for every fishing situation." />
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
                Community Tackle Box
              </h1>
              <p className="text-blue-100 text-lg max-w-2xl">
                Explore our community's comprehensive tackle box with 500+ detailed fishing specs, retrieval tips, and real-time price tracking. 
                Find the perfect lure for every fishing situation.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2 bg-white/20 backdrop-blur-sm rounded-xl p-6">
              <div className="text-3xl font-bold">{animatedCount}+</div>
              <div className="text-blue-100">Lures and counting</div>
            </div>
          </div>
        </motion.div>

        {/* Quick Stats Bar */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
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
          
          <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600 text-white rounded-lg">
                <Tag className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Price Tracked</p>
                <p className="font-semibold">{lures?.filter(l => l.hasPriceData).length || 0} Lures</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-600 text-white rounded-lg">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">In Stock</p>
                <p className="font-semibold">{lures?.filter(l => l.prices?.some(p => p.inStock)).length || 0} Available</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200 dark:border-orange-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-600 text-white rounded-lg">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Popular</p>
                <p className="font-semibold">{categories?.length || 0} Categories</p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Controls Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div className="flex gap-2 flex-wrap">
            {/* Sort dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Sort: {sortBy === 'best-deal' ? 'Best Deals' : sortBy === 'popular' ? 'Most Popular' : sortBy === 'rating' ? 'Highest Rated' : sortBy === 'price-asc' ? 'Price ↑' : sortBy === 'price-desc' ? 'Price ↓' : sortBy === 'newest' ? 'Newest' : 'A-Z'}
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
                    Highest Rated
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="price-asc">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Price: Low to High
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="price-desc">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Price: High to Low
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="newest">
                    <Eye className="h-4 w-4 mr-2" />
                    Newest First
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="alphabetical">
                    <SlidersHorizontal className="h-4 w-4 mr-2" />
                    Alphabetical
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

          {(searchQuery || categoryFilter || brandFilter || priceRange[0] > 0 || priceRange[1] < 200) && (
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
          ) : selectedView === 'grid' ? (
            <motion.div 
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {sortedLures.map((lure: any, index: number) => (
                <motion.div
                  key={lure.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.4 }}
                >
                  <Link href={`/lures/${lure.id}`}>
                    <Card className="overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-200 h-full bg-white/80 backdrop-blur-sm border-0 shadow-sm hover:scale-105">
                    <div className="aspect-square bg-gradient-to-br from-blue-50/60 to-orange-50/60 flex items-center justify-center p-4 relative">
                      <img
                        src={lure.imageUrl || lure.featuredImage || getHighQualityLureImage(lure)}
                        alt={lure.name}
                        className="object-contain max-h-full max-w-full drop-shadow-lg"
                        onError={(e) => {
                          // Use clean SVG fallback on error
                          e.currentTarget.src = fallbackSvg;
                        }}
                      />
                      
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
                </motion.div>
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
                <Link href={`/lures/${lure.id}`} key={lure.id}>
                  <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow">
                    <div className="flex flex-col sm:flex-row">
                      <div className="aspect-square sm:aspect-auto sm:w-48 sm:h-48 bg-gradient-to-br from-blue-50/60 to-orange-50/60 flex items-center justify-center p-4 relative">
                        <img
                          src={lure.imageUrl || lure.featuredImage || getHighQualityLureImage(lure)}
                          alt={lure.name}
                          className="object-contain max-h-full max-w-full drop-shadow-lg"
                          onError={(e) => {
                            // Use clean SVG fallback on error
                            e.currentTarget.src = fallbackSvg;
                          }}
                        />
                        
                        {/* Price tracking badges */}
                        {lure.hasPriceData && (
                          <div className="absolute top-2 right-2 flex flex-col gap-1">
                            {lure.currentLowestPrice && calculateSavingsPercentage(lure) >= 10 && (
                              <Badge className="bg-green-600 text-white hover:bg-green-700">
                                {calculateSavingsPercentage(lure)}% OFF
                              </Badge>
                            )}
                            
                            {lure.prices && lure.prices.some((p: PriceData) => p.inStock) && (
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

          {/* Load More Section - Mobile-First UX Pattern */}
          {hasMoreLures && sortedLures.length >= 12 && (
            <motion.div 
              className="flex flex-col items-center py-12 space-y-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              {/* Progress indicator */}
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-2">
                  You've viewed <span className="font-semibold">{sortedLures.length}</span> out of <span className="font-semibold">{animatedCount}+</span> lures
                </p>
                <div className="w-full max-w-md mx-auto bg-muted rounded-full h-2 mb-4">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-orange-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((sortedLures.length / 564) * 100, 100)}%` }}
                  />
                </div>
              </div>

              {/* Load More Button */}
              <Button
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="min-h-[48px] px-8 bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600 text-white border-0 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
                size="lg"
              >
                {isLoadingMore ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                    Loading More Lures...
                  </>
                ) : (
                  <>
                    <Plus className="h-5 w-5 mr-2" />
                    Load More Lures (12 more)
                  </>
                )}
              </Button>

              {/* Browse tip */}
              <p className="text-xs text-muted-foreground text-center max-w-md">
                Discover more fishing lures from top brands with real-time price tracking and community reviews
              </p>
            </motion.div>
          )}
        </>
      )}
      </div>
    </TooltipProvider>
  );
}