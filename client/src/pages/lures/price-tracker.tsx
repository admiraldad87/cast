import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { useLures } from '@/hooks/use-unified-lures';
import { Link } from 'wouter';
import { Loader2, Search, FilterIcon, Bell, DollarSign, TrendingDown, TrendingUp, Percent, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

const PriceTrackerPage = () => {
  // States for filtering and pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('price-low');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [withDealsOnly, setWithDealsOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 16;
  
  // State for bulk price alert
  const [bulkAlertOpen, setBulkAlertOpen] = useState(false);
  const [selectedLures, setSelectedLures] = useState<number[]>([]);
  const [discountPercentage, setDiscountPercentage] = useState(10);
  const [emailAlert, setEmailAlert] = useState(true);
  const [smsAlert, setSmsAlert] = useState(false);
  const [pushAlert, setPushAlert] = useState(true);
  
  // Get lures data
  const {
    lures,
    categories,
    brands,
    isLoadingLures,
    isLoadingCategories,
    isLoadingBrands,
    isLureFavorited,
    hasLurePriceAlert,
    setPriceAlert,
  } = useLures();
  
  // Filter lures
  const filteredLures = lures.filter(lure => {
    // Skip lures without price data if we're in price tracker mode
    if (!lure.hasPriceData) return false;
    
    // Apply search filter
    if (searchQuery && !lure.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    
    // Apply category filter
    if (selectedCategory !== 'all' && lure.categoryId !== parseInt(selectedCategory)) {
      return false;
    }
    
    // Apply brand filter
    if (selectedBrand !== 'all' && lure.brandId !== parseInt(selectedBrand)) {
      return false;
    }
    
    // Apply in-stock filter
    if (inStockOnly && (!lure.prices || !lure.prices.some(price => price.inStock))) {
      return false;
    }
    
    // Apply deals filter
    if (withDealsOnly && (!lure.lowestPriceEver || !lure.currentLowestPrice || 
        parseFloat(lure.currentLowestPrice.price) >= parseFloat(lure.currentLowestPrice.lowestPriceEver || '0'))) {
      return false;
    }
    
    return true;
  });
  
  // Sort lures
  const sortedLures = [...filteredLures].sort((a, b) => {
    switch (sortBy) {
      case 'price-low':
        return (a.currentLowestPrice?.price ? parseFloat(a.currentLowestPrice.price) : Infinity) - 
               (b.currentLowestPrice?.price ? parseFloat(b.currentLowestPrice.price) : Infinity);
      case 'price-high':
        return (b.currentLowestPrice?.price ? parseFloat(b.currentLowestPrice.price) : 0) - 
               (a.currentLowestPrice?.price ? parseFloat(a.currentLowestPrice.price) : 0);
      case 'discount':
        const aDiscount = a.currentLowestPrice?.lowestPriceEver && a.currentLowestPrice?.price ? 
          (parseFloat(a.currentLowestPrice.lowestPriceEver) - parseFloat(a.currentLowestPrice.price)) / 
          parseFloat(a.currentLowestPrice.lowestPriceEver) : 0;
        const bDiscount = b.currentLowestPrice?.lowestPriceEver && b.currentLowestPrice?.price ? 
          (parseFloat(b.currentLowestPrice.lowestPriceEver) - parseFloat(b.currentLowestPrice.price)) / 
          parseFloat(b.currentLowestPrice.lowestPriceEver) : 0;
        return bDiscount - aDiscount;
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      default:
        return 0;
    }
  });
  
  // Paginate lures
  const totalPages = Math.ceil(sortedLures.length / pageSize);
  const currentLures = sortedLures.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  
  // Handle select all lures for bulk alert
  const handleSelectAllLures = () => {
    if (selectedLures.length === currentLures.length) {
      setSelectedLures([]);
    } else {
      setSelectedLures(currentLures.map(lure => lure.id));
    }
  };
  
  // Handle select individual lure for bulk alert
  const handleSelectLure = (lureId: number) => {
    if (selectedLures.includes(lureId)) {
      setSelectedLures(selectedLures.filter(id => id !== lureId));
    } else {
      setSelectedLures([...selectedLures, lureId]);
    }
  };
  
  // Handle set bulk price alerts
  const handleSetBulkAlerts = () => {
    selectedLures.forEach(lureId => {
      const lure = lures.find(l => l.id === lureId);
      if (lure?.currentLowestPrice) {
        const currentPrice = parseFloat(lure.currentLowestPrice.price);
        const targetPrice = currentPrice * (1 - (discountPercentage / 100));
        
        setPriceAlert.mutate({
          lureId,
          targetPrice,
          emailAlert,
          smsAlert,
          pushAlert,
          anySource: true,
        });
      }
    });
    
    setBulkAlertOpen(false);
    setSelectedLures([]);
  };
  
  // Format price for display
  const formatPrice = (price: string | null) => {
    if (!price) return 'N/A';
    return `$${parseFloat(price).toFixed(2)}`;
  };
  
  // Calculate percent savings
  const calculateSavings = (currentPrice: string | null, originalPrice: string | null) => {
    if (!currentPrice || !originalPrice) return null;
    const current = parseFloat(currentPrice);
    const original = parseFloat(originalPrice);
    if (original <= 0) return null;
    
    const savingsPercent = ((original - current) / original) * 100;
    return savingsPercent > 0 ? savingsPercent.toFixed(0) : null;
  };
  
  // Loading state
  if (isLoadingLures || isLoadingCategories || isLoadingBrands) {
    return (
      <div className="container py-12">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">Loading lures and price data...</p>
        </div>
      </div>
    );
  }
  
  return (
    <>
      <Helmet>
        <title>Price Tracker | OurCasts Lures</title>
        <meta name="description" content="Track lure prices from multiple retailers, get alerts for price drops, and find the best deals." />
      </Helmet>
      
      <div className="container py-8">
        <div className="flex flex-col space-y-4 md:flex-row md:justify-between md:items-center md:space-y-0 mb-8">
          <div>
            <h1 className="text-3xl font-bold">Lure Price Tracker</h1>
            <p className="text-muted-foreground mt-1">
              Track prices for your favorite lures across multiple retailers
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            {selectedLures.length > 0 && (
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => setBulkAlertOpen(true)}
              >
                <Bell className="h-4 w-4" />
                Set Alerts ({selectedLures.length})
              </Button>
            )}
            
            <Button asChild>
              <Link href="/lures" className="gap-2">
                View All Lures
              </Link>
            </Button>
          </div>
        </div>
        
        {/* Filters */}
        <div className="bg-card rounded-lg p-4 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="search" className="mb-2 block">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search lures..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="category" className="mb-2 block">Category</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="brand" className="mb-2 block">Brand</Label>
              <Select value={selectedBrand} onValueChange={setSelectedBrand}>
                <SelectTrigger id="brand">
                  <SelectValue placeholder="All brands" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All brands</SelectItem>
                  {brands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id.toString()}>
                      {brand.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="sortBy" className="mb-2 block">Sort by</Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger id="sortBy">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="discount">Biggest Discount</SelectItem>
                  <SelectItem value="name-asc">Name: A to Z</SelectItem>
                  <SelectItem value="name-desc">Name: Z to A</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 mt-4">
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="inStock" 
                checked={inStockOnly}
                onCheckedChange={(checked) => setInStockOnly(checked as boolean)}
              />
              <Label htmlFor="inStock">In stock only</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="withDeals" 
                checked={withDealsOnly}
                onCheckedChange={(checked) => setWithDealsOnly(checked as boolean)}
              />
              <Label htmlFor="withDeals">Deals only</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="selectAll" 
                checked={selectedLures.length === currentLures.length && currentLures.length > 0}
                onCheckedChange={handleSelectAllLures}
              />
              <Label htmlFor="selectAll">Select all on this page</Label>
            </div>
          </div>
        </div>
        
        {/* Results count */}
        <div className="mb-6">
          <p className="text-sm text-muted-foreground">
            Showing {currentLures.length} of {filteredLures.length} lures
            {selectedLures.length > 0 && ` (${selectedLures.length} selected)`}
          </p>
        </div>
        
        {/* Lures grid */}
        {currentLures.length === 0 ? (
          <div className="flex flex-col items-center justify-center bg-card rounded-lg p-12 text-center">
            <FilterIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-bold mb-2">No matching lures found</h2>
            <p className="text-muted-foreground mb-4">
              Try adjusting your filters or search term to see more results.
            </p>
            <Button onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedBrand('all');
              setInStockOnly(false);
              setWithDealsOnly(false);
            }}>
              Clear all filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {currentLures.map((lure) => (
              <Card key={lure.id} className="overflow-hidden h-full flex flex-col">
                <div className="relative">
                  <div className="aspect-square bg-muted relative overflow-hidden">
                    {lure.featuredImage ? (
                      <img 
                        src={lure.featuredImage} 
                        alt={lure.name} 
                        className="w-full h-full object-cover transition-transform hover:scale-105 duration-300"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Info className="h-12 w-12 text-muted-foreground" />
                      </div>
                    )}
                    
                    {/* Price badge */}
                    {lure.currentLowestPrice && (
                      <div className="absolute bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm p-3">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-1.5">
                            <span className="text-lg font-bold">
                              {formatPrice(lure.currentLowestPrice.price)}
                            </span>
                            
                            {lure.currentLowestPrice.lowestPriceEver && 
                              calculateSavings(lure.currentLowestPrice.price, lure.currentLowestPrice.lowestPriceEver) && (
                              <Badge className="bg-green-600 text-xs">
                                {calculateSavings(lure.currentLowestPrice.price, lure.currentLowestPrice.lowestPriceEver)}% off
                              </Badge>
                            )}
                          </div>
                          
                          {/* Selection checkbox */}
                          <Checkbox 
                            checked={selectedLures.includes(lure.id)}
                            onCheckedChange={() => handleSelectLure(lure.id)}
                            className="h-5 w-5"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <CardContent className="flex flex-col flex-grow p-4">
                  <Link href={`/lures/${lure.slug}`} className="hover:underline">
                    <h3 className="font-semibold text-lg mb-1 line-clamp-1">{lure.name}</h3>
                  </Link>
                  
                  {(lure.brandName || lure.categoryName) && (
                    <div className="text-sm text-muted-foreground mb-3 line-clamp-1">
                      {lure.brandName && <span>{lure.brandName}</span>}
                      {lure.brandName && lure.categoryName && <span> • </span>}
                      {lure.categoryName && <span>{lure.categoryName}</span>}
                    </div>
                  )}
                  
                  {/* Price details */}
                  {lure.currentLowestPrice && (
                    <div className="mt-auto">
                      <div className="flex items-center text-sm text-muted-foreground mb-1">
                        {lure.currentLowestPrice.inStock ? (
                          <Badge variant="outline" className="text-green-600 border-green-600 text-xs">
                            In Stock
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-red-600 border-red-600 text-xs">
                            Out of Stock
                          </Badge>
                        )}
                        
                        {lure.prices && lure.prices.length > 1 && (
                          <span className="ml-auto">
                            {lure.prices.length} retailers
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={lure.currentLowestPrice.sourceLogo || ''} alt={lure.currentLowestPrice.sourceName} />
                            <AvatarFallback>{lure.currentLowestPrice.sourceName.substring(0, 1)}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs truncate max-w-[120px]">{lure.currentLowestPrice.sourceName}</span>
                        </div>
                        
                        <div className="flex gap-1">
                          {hasLurePriceAlert(lure.id) ? (
                            <Badge variant="outline" className="text-xs flex items-center gap-1">
                              <Bell className="h-3 w-3" />
                              Alert Set
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                      
                      {lure.lowestPriceEver !== null && lure.highestPriceEver !== null && (
                        <div className="flex items-center justify-between text-xs mt-3">
                          <span className="flex items-center text-green-600">
                            <TrendingDown className="h-3 w-3 mr-1" />
                            ${lure.lowestPriceEver}
                          </span>
                          <span className="text-muted-foreground">Price Range</span>
                          <span className="flex items-center text-red-600">
                            <TrendingUp className="h-3 w-3 mr-1" />
                            ${lure.highestPriceEver}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  href="#" 
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(Math.max(1, currentPage - 1));
                  }}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
              
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                
                return (
                  <PaginationItem key={i}>
                    <PaginationLink 
                      href="#" 
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage(pageNum);
                      }}
                      isActive={currentPage === pageNum}
                    >
                      {pageNum}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}
              
              <PaginationItem>
                <PaginationNext 
                  href="#" 
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(Math.min(totalPages, currentPage + 1));
                  }}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
      
      {/* Bulk Price Alert Dialog */}
      <Dialog open={bulkAlertOpen} onOpenChange={setBulkAlertOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Price Alerts for Multiple Lures</DialogTitle>
            <DialogDescription>
              Set price alerts for {selectedLures.length} selected lures. We'll notify you when prices drop below your target.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="discountPercentage">Target Discount Percentage</Label>
              <div className="flex items-center space-x-4">
                <div className="relative flex-1">
                  <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="discountPercentage"
                    type="number"
                    min="1"
                    max="90"
                    className="pl-9"
                    value={discountPercentage}
                    onChange={(e) => setDiscountPercentage(parseInt(e.target.value))}
                  />
                </div>
                
                <ToggleGroup type="single" value={discountPercentage.toString()} onValueChange={(value) => setDiscountPercentage(parseInt(value))}>
                  <ToggleGroupItem value="5">5%</ToggleGroupItem>
                  <ToggleGroupItem value="10">10%</ToggleGroupItem>
                  <ToggleGroupItem value="25">25%</ToggleGroupItem>
                  <ToggleGroupItem value="50">50%</ToggleGroupItem>
                </ToggleGroup>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                We'll alert you when prices drop {discountPercentage}% below current prices
              </p>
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
            <Button variant="outline" onClick={() => setBulkAlertOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSetBulkAlerts}>
              Set {selectedLures.length} Alerts
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PriceTrackerPage;