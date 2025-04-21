import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { StarRating } from '@/components/ui/star-rating';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';

export function LuresPage() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Fetch all lures and categories
  const { data, isLoading: isLoadingLures } = useQuery({ 
    queryKey: ['/api/lures'] 
  });
  
  const lures = data?.lures || [];
  
  const { data: categoriesData } = useQuery({ 
    queryKey: ['/api/lures/categories'] 
  });
  
  const categories = categoriesData || [];

  // Filter lures based on search and category
  const filteredLures = lures.filter((lure: any) => {
    const matchesSearch = lure.name.toLowerCase().includes(search.toLowerCase()) || 
                         (lure.description || '').toLowerCase().includes(search.toLowerCase());
    
    const matchesCategory = !categoryFilter || categoryFilter === "all" || lure.categoryId === parseInt(categoryFilter);
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="container mx-auto py-8 px-4">
      <Helmet>
        <title>Fishing Lure Catalog</title>
      </Helmet>
      
      <div className="flex flex-col md:flex-row justify-between items-start gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Fishing Lure Catalog</h1>
          <p className="text-muted-foreground">Browse our collection of fishing lures, read reviews, and find your next favorite.</p>
        </div>
        
        <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Search lures..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
          <Select 
            value={categoryFilter} 
            onValueChange={setCategoryFilter}
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category: any) => (
                <SelectItem key={category.id} value={category.id.toString()}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {isLoadingLures ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <div className="aspect-square relative bg-muted">
                <Skeleton className="h-full w-full" />
              </div>
              <CardHeader className="p-4">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/4" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
              <CardFooter className="p-4 pt-0 flex justify-between">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-8 w-1/4" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : filteredLures.length === 0 ? (
        <div className="text-center py-20">
          <h3 className="text-xl font-medium mb-2">No lures found</h3>
          <p className="text-muted-foreground">
            Try adjusting your search or filter to find what you're looking for.
          </p>
          {(search || categoryFilter) && (
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredLures.map((lure: any) => (
            <Card key={lure.id} className="overflow-hidden flex flex-col h-full">
              <div className="aspect-square relative bg-muted">
                {lure.featuredImage ? (
                  <img 
                    src={lure.featuredImage} 
                    alt={lure.name}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    No image available
                  </div>
                )}
                {lure.featured && (
                  <Badge variant="secondary" className="absolute top-2 right-2">
                    Featured
                  </Badge>
                )}
              </div>
              
              <CardHeader className="p-4 pb-0">
                <CardTitle className="text-xl line-clamp-1">{lure.name}</CardTitle>
                <div className="flex items-center gap-1 mt-1">
                  <StarRating rating={lure.averageRating || 0} />
                  <span className="text-sm text-muted-foreground">
                    ({lure.reviewCount || 0})
                  </span>
                </div>
              </CardHeader>
              
              <CardContent className="p-4 py-2 flex-grow">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {lure.description}
                </p>
                
                <div className="mt-3 space-y-1">
                  {lure.categoryName && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Category:</span> {lure.categoryName}
                    </div>
                  )}
                  {lure.manufacturer && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Brand:</span> {lure.manufacturer}
                    </div>
                  )}
                </div>
              </CardContent>
              
              <CardFooter className="p-4 pt-0 flex justify-between items-center">
                {lure.price ? (
                  <div className="font-semibold">${lure.price.toFixed(2)}</div>
                ) : (
                  <div className="text-muted-foreground text-sm">Price not available</div>
                )}
                <Link href={`/lures/${lure.id}`}>
                  <Button size="sm">
                    View Details
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default LuresPage;