import React, { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription,
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ChevronLeft, Search, SlidersHorizontal, DollarSign, ChevronDown, ChevronUp, X, FileCheck } from "lucide-react";
import { Helmet } from "react-helmet";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// UI Components
const PriceTag = ({ price, isLowest }: { price: number, isLowest?: boolean }) => (
  <Badge 
    variant={isLowest ? "default" : "outline"} 
    className={cn(
      "text-sm font-medium whitespace-nowrap py-1 px-2 rounded-md",
      isLowest && "bg-green-500/90 hover:bg-green-500/80"
    )}
  >
    ${price.toFixed(2)}
  </Badge>
);

export default function LurePriceTrackerPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500]);
  const [showFilters, setShowFilters] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [hasPriceAlertsOnly, setHasPriceAlertsOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Fetch all lures with price data
  const {
    data: lures,
    isLoading: isLoadingLures,
  } = useQuery({
    queryKey: ['/api/lures/price-tracked'],
    queryFn: async () => {
      const res = await fetch('/api/lures/price-tracked');
      if (!res.ok) {
        throw new Error('Failed to fetch price-tracked lures');
      }
      return res.json();
    },
  });

  // Fetch all categories for filter
  const {
    data: categories,
    isLoading: isLoadingCategories,
  } = useQuery({
    queryKey: ['/api/lures/categories'],
    queryFn: async () => {
      const res = await fetch('/api/lures/categories');
      if (!res.ok) {
        throw new Error('Failed to fetch lure categories');
      }
      return res.json();
    },
  });

  // Fetch all brands for filter
  const {
    data: brands,
    isLoading: isLoadingBrands,
  } = useQuery({
    queryKey: ['/api/lures/brands'],
    queryFn: async () => {
      const res = await fetch('/api/lures/brands');
      if (!res.ok) {
        throw new Error('Failed to fetch lure brands');
      }
      return res.json();
    },
  });

  // Fetch user's price alerts
  const {
    data: userPriceAlerts,
    isLoading: isLoadingPriceAlerts,
  } = useQuery({
    queryKey: ['/api/lures/price-alerts'],
    queryFn: async () => {
      const res = await fetch('/api/lures/price-alerts');
      if (!res.ok) {
        return [];
      }
      return res.json();
    },
  });

  const alertedLureIds = useMemo(() => {
    if (!userPriceAlerts) return new Set<number>();
    return new Set((userPriceAlerts as any[]).map(alert => alert.lureId));
  }, [userPriceAlerts]);

  // Filter and sort lures
  const filteredLures = useMemo(() => {
    if (!lures) return [];

    return lures.filter((lure: any) => {
      // Search query filter
      if (
        searchQuery &&
        !lure.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !(lure.brand && lure.brand.toLowerCase().includes(searchQuery.toLowerCase())) &&
        !(lure.description && lure.description.toLowerCase().includes(searchQuery.toLowerCase()))
      ) {
        return false;
      }

      // Category filter
      if (selectedCategory !== "all" && lure.categoryId !== parseInt(selectedCategory)) {
        return false;
      }

      // Brand filter
      if (selectedBrand !== "all" && lure.brandId !== parseInt(selectedBrand)) {
        return false;
      }

      // Price range filter
      if (lure.lowestPrice < priceRange[0] || lure.lowestPrice > priceRange[1]) {
        return false;
      }

      // In stock filter
      if (inStockOnly && !lure.inStock) {
        return false;
      }

      // Has price alerts filter
      if (hasPriceAlertsOnly && !alertedLureIds.has(lure.id)) {
        return false;
      }

      return true;
    });
  }, [
    lures,
    searchQuery,
    selectedCategory,
    selectedBrand,
    priceRange,
    inStockOnly,
    hasPriceAlertsOnly,
    alertedLureIds
  ]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedBrand, priceRange, inStockOnly, hasPriceAlertsOnly]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredLures.length / itemsPerPage);
  const paginatedLures = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredLures.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLures, currentPage]);

  // Handlers
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
  };

  const handleBrandChange = (value: string) => {
    setSelectedBrand(value);
  };

  const handleMinPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const min = parseFloat(e.target.value) || 0;
    setPriceRange([min, priceRange[1]]);
  };

  const handleMaxPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const max = parseFloat(e.target.value) || 0;
    setPriceRange([priceRange[0], max]);
  };

  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedBrand("all");
    setPriceRange([0, 500]);
    setInStockOnly(false);
    setHasPriceAlertsOnly(false);
  };

  const handleLureClick = (lureId: number) => {
    navigate(`/lures/${lureId}`);
  };

  const goBack = () => {
    navigate('/lures');
  };

  return (
    <>
      <Helmet>
        <title>Lure Price Tracker | OurCasts</title>
        <meta
          name="description"
          content="Track fishing lure prices across multiple retailers, set price alerts, and find the best deals."
        />
      </Helmet>

      <div className="container max-w-6xl py-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Button
              variant="ghost"
              onClick={goBack}
              className="mr-2"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">Lure Price Tracker</h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleFilters}
            className="ml-4"
          >
            <SlidersHorizontal className="h-4 w-4 mr-2" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </Button>
        </div>

        <Card className="mb-6">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Find the Best Deals on Fishing Lures</CardTitle>
            </div>
            <CardDescription>
              Compare prices from multiple retailers and set alerts for when prices drop
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search lures by name, brand, or description..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={handleSearchChange}
                  />
                  {searchQuery && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-9 w-9"
                      onClick={handleClearSearch}
                    >
                      <X className="h-4 w-4" />
                      <span className="sr-only">Clear search</span>
                    </Button>
                  )}
                </div>
              </div>

              {showFilters && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                  <div>
                    <Label htmlFor="category" className="text-sm">Category</Label>
                    <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                      <SelectTrigger id="category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories && !isLoadingCategories && categories.map((category: any) => (
                          <SelectItem key={category.id} value={category.id.toString()}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="brand" className="text-sm">Brand</Label>
                    <Select value={selectedBrand} onValueChange={handleBrandChange}>
                      <SelectTrigger id="brand">
                        <SelectValue placeholder="Select brand" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Brands</SelectItem>
                        {brands && !isLoadingBrands && brands.map((brand: any) => (
                          <SelectItem key={brand.id} value={brand.id.toString()}>
                            {brand.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-sm" htmlFor="price-range">Price Range</Label>
                    <div className="flex items-center space-x-2">
                      <div className="relative">
                        <DollarSign className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="min-price"
                          type="number"
                          placeholder="Min"
                          className="pl-8 w-full"
                          value={priceRange[0] || ''}
                          onChange={handleMinPriceChange}
                        />
                      </div>
                      <span className="text-muted-foreground">to</span>
                      <div className="relative">
                        <DollarSign className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="max-price"
                          type="number"
                          placeholder="Max"
                          className="pl-8 w-full"
                          value={priceRange[1] || ''}
                          onChange={handleMaxPriceChange}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2 flex space-x-6 items-center">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="in-stock"
                        checked={inStockOnly}
                        onCheckedChange={(checked) => setInStockOnly(checked as boolean)}
                      />
                      <Label htmlFor="in-stock" className="text-sm">In Stock Only</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="has-alerts"
                        checked={hasPriceAlertsOnly}
                        onCheckedChange={(checked) => setHasPriceAlertsOnly(checked as boolean)}
                      />
                      <Label htmlFor="has-alerts" className="text-sm">My Price Alerts Only</Label>
                    </div>
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    <Button variant="outline" onClick={clearFilters} size="sm">
                      <X className="h-4 w-4 mr-2" />
                      Clear Filters
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        <div className="my-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-medium">
              Results{" "}
              <span className="text-muted-foreground text-sm">
                ({filteredLures.length} lures found)
              </span>
            </h2>
            {filteredLures.length > 0 && (
              <div className="flex items-center space-x-4">
                <Select defaultValue="lowest-price">
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lowest-price">Lowest Price</SelectItem>
                    <SelectItem value="highest-price">Highest Price</SelectItem>
                    <SelectItem value="biggest-discount">Biggest Discount</SelectItem>
                    <SelectItem value="most-recent">Most Recently Updated</SelectItem>
                    <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                    <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {isLoadingLures ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="overflow-hidden border">
                  <Skeleton className="h-48 w-full" />
                  <CardContent className="p-4">
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2 mb-4" />
                    <div className="flex justify-between items-center">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-6 w-24" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredLures.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedLures.map((lure: any) => (
                  <Card
                    key={lure.id}
                    className="overflow-hidden border cursor-pointer hover:shadow-md transition-shadow duration-200"
                    onClick={() => handleLureClick(lure.id)}
                  >
                    <div className="relative h-48 bg-muted">
                      {lure.primaryImage ? (
                        <img
                          src={lure.primaryImage}
                          alt={lure.name}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          No image available
                        </div>
                      )}
                      {alertedLureIds.has(lure.id) && (
                        <Badge
                          className="absolute top-2 right-2 bg-amber-500/90 hover:bg-amber-500/80"
                          variant="default"
                        >
                          Price Alert Set
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold truncate text-lg">{lure.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2 truncate">
                        {lure.brand || "Unknown Brand"}
                      </p>
                      <div className="flex justify-between items-center mt-2">
                        <PriceTag price={lure.lowestPrice} isLowest={true} />
                        <div className="flex items-center">
                          <span className="text-sm text-muted-foreground mr-2">
                            {lure.sourcesCount || 0} sources
                          </span>
                          {lure.inStock ? (
                            <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800">
                              In Stock
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800">
                              Out of Stock
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center space-x-2 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    // Show 5 page buttons centered around current page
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
                      <Button
                        key={i}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        className="w-9"
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          ) : (
            <Card className="p-8 text-center">
              <div className="flex flex-col items-center justify-center">
                <FileCheck className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-xl font-medium mb-2">No lures match your search</h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your filters or search query to find what you're looking for.
                </p>
                <Button variant="outline" onClick={clearFilters}>
                  Clear All Filters
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* General Info Section */}
        <Card className="mt-10">
          <CardHeader>
            <CardTitle>About Lure Price Tracking</CardTitle>
            <CardDescription>
              How we help you find the best deals on fishing lures
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p>
                Our lure price tracking system monitors prices from multiple popular fishing retailers
                to help you find the best deals on your favorite lures. Price data is updated twice daily
                to ensure you're seeing the most accurate information.
              </p>
              <h3 className="text-base font-medium mt-4 mb-2">Features:</h3>
              <ul className="list-disc pl-5 space-y-1">
                <li>Compare prices across multiple retailers in one place</li>
                <li>Set price alerts to be notified when prices drop below your target</li>
                <li>View price history to identify trends and the best time to buy</li>
                <li>Track inventory status to know when items are in stock</li>
                <li>Get email, SMS, or push notifications when your alerts are triggered</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}