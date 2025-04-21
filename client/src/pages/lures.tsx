import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { StarRating } from '@/components/ui/star-rating';
import { Link } from 'wouter';
import { FiSearch, FiSliders } from 'react-icons/fi';

export default function LuresPage() {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  
  // Fetch lures
  const { data, isLoading } = useQuery({
    queryKey: [`/api/lures`],
  });

  // Fetch categories for filter
  const { data: categories } = useQuery({
    queryKey: [`/api/lures/categories`],
  });
  
  // Filter lures based on search and category
  const filteredLures = data?.lures?.filter((lure: any) => {
    const searchMatch = search === '' || 
      lure.name.toLowerCase().includes(search.toLowerCase()) || 
      lure.description?.toLowerCase().includes(search.toLowerCase()) ||
      lure.manufacturer?.toLowerCase().includes(search.toLowerCase());
      
    const categoryMatch = categoryFilter === '' || 
      lure.categoryId?.toString() === categoryFilter;
      
    return searchMatch && categoryMatch;
  });

  return (
    <div className="container mx-auto py-8 px-4">
      <Helmet>
        <title>Lure Catalog - Find the Perfect Fishing Lures</title>
      </Helmet>
      
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Fishing Lure Catalog</h1>
          <p className="text-muted-foreground mt-2">
            Browse our collection of fishing lures to find the perfect match for your next fishing trip
          </p>
        </div>
        
        <Button 
          variant="outline"
          size="sm"
          className="w-full md:w-auto"
          onClick={() => setIsFilterOpen(!isFilterOpen)}
        >
          <FiSliders className="h-4 w-4 mr-2" />
          Filter Options
        </Button>
      </div>
      
      <div className={`mb-6 grid gap-4 ${isFilterOpen ? 'block' : 'hidden'}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Input
              placeholder="Search lures..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-10"
            />
            <FiSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
          </div>
          
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Categories</SelectItem>
              {categories?.map((category: any) => (
                <SelectItem key={category.id} value={category.id.toString()}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button 
            variant="secondary"
            onClick={() => {
              setSearch('');
              setCategoryFilter('');
            }}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Card key={i} className="overflow-hidden">
              <div className="aspect-square bg-muted animate-pulse" />
              <CardContent className="p-4">
                <div className="h-6 bg-muted animate-pulse rounded mb-2" />
                <div className="h-4 bg-muted animate-pulse rounded w-3/4 mb-4" />
                <div className="h-5 bg-muted animate-pulse rounded w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredLures?.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredLures.map((lure: any) => (
            <Link href={`/lures/${lure.id}`} key={lure.id}>
              <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow">
                <div className="aspect-square bg-muted flex items-center justify-center relative">
                  {lure.featuredImage ? (
                    <img
                      src={lure.featuredImage}
                      alt={lure.name}
                      className="object-contain w-full h-full p-4"
                    />
                  ) : (
                    <div className="text-muted-foreground text-sm">No image available</div>
                  )}
                  
                  {lure.featured && (
                    <Badge variant="secondary" className="absolute top-2 right-2">
                      Featured
                    </Badge>
                  )}
                </div>
                
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg truncate mb-1">{lure.name}</h3>
                  <p className="text-muted-foreground text-sm mb-2 truncate">
                    {lure.manufacturer || lure.brandName || 'Unknown manufacturer'}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <StarRating rating={lure.averageRating || 0} />
                      <span className="text-xs text-muted-foreground ml-1">
                        ({lure.reviewCount || 0})
                      </span>
                    </div>
                    
                    {lure.price && (
                      <span className="font-semibold">${lure.price.toFixed(2)}</span>
                    )}
                  </div>
                  
                  {lure.categoryName && (
                    <Badge variant="outline" className="mt-2">
                      {lure.categoryName}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <h3 className="text-lg font-medium mb-2">No lures found</h3>
          <p className="text-muted-foreground mb-4">
            Try adjusting your search criteria or browse all lures
          </p>
          <Button 
            variant="outline"
            onClick={() => {
              setSearch('');
              setCategoryFilter('');
            }}
          >
            Show All Lures
          </Button>
        </div>
      )}
      
      {data?.pagination && data?.lures?.length > 0 && (
        <div className="mt-8 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {filteredLures?.length} of {data.pagination.totalItems} lures
          </div>
        </div>
      )}
    </div>
  );
}