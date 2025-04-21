import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StarRating } from '@/components/ui/star-rating';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/query-client';
import { useAuth } from '@/hooks/use-auth';

export function LuresPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  // Fetch lure categories
  const { data: categories, isLoading: loadingCategories } = useQuery({
    queryKey: ['/api/lures/categories'],
  });

  // Fetch lures with filters
  const { data: luresData, isLoading: loadingLures } = useQuery({
    queryKey: ['/api/lures', { search, category, page: currentPage }],
    enabled: true,
  });

  const lures = luresData?.lures || [];
  const pagination = luresData?.pagination || { totalPages: 1, currentPage: 1 };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleFavorite = async (lureId: number) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to favorite lures",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/lures/${lureId}/favorite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['/api/lures'] });
        queryClient.invalidateQueries({ queryKey: ['/api/lures/user/favorites'] });
        
        toast({
          title: data.isFavorite ? "Added to Favorites" : "Removed from Favorites",
          description: data.isFavorite ? "Lure has been added to your favorites" : "Lure has been removed from your favorites",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update favorite status",
        variant: "destructive",
      });
    }
  };

  // Render loading skeleton while data is loading
  if (loadingLures && !lures.length) {
    return (
      <div className="container mx-auto py-8">
        <Helmet>
          <title>Lure Catalog - BassHub</title>
        </Helmet>
        <h1 className="text-3xl font-bold mb-6">Lure Catalog</h1>
        
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <Skeleton className="h-10 w-full md:w-1/3" />
          <Skeleton className="h-10 w-full md:w-1/3" />
          <Skeleton className="h-10 w-full md:w-1/3" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, index) => (
            <Card key={index}>
              <CardHeader>
                <Skeleton className="h-4 w-2/3" />
              </CardHeader>
              <CardContent className="p-4">
                <Skeleton className="h-40 w-full mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
              <CardFooter className="flex justify-between">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-20" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Helmet>
        <title>Lure Catalog - BassHub</title>
      </Helmet>
      
      <div className="flex flex-col md:flex-row justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Lure Catalog</h1>
        {user?.isAdmin && (
          <Button variant="default" className="mt-4 md:mt-0" onClick={() => window.location.href = '/admin/lures/new'}>
            Add New Lure
          </Button>
        )}
      </div>
      
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="w-full md:w-1/3">
          <Input
            placeholder="Search lures..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full"
          />
        </div>
        
        <div className="w-full md:w-1/3">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Categories</SelectItem>
              {categories?.map((cat: any) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="w-full md:w-1/3">
          <Select defaultValue="newest">
            <SelectTrigger>
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="rating">Highest Rated</SelectItem>
              <SelectItem value="popular">Most Popular</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {lures.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-xl font-medium">No lures found</h3>
          <p className="text-muted-foreground mt-2">Try adjusting your search or filters</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {lures.map((lure: any) => (
              <Card key={lure.id} className="overflow-hidden flex flex-col h-full">
                <div className="relative aspect-square overflow-hidden">
                  {lure.featuredImage ? (
                    <img 
                      src={lure.featuredImage} 
                      alt={lure.name} 
                      className="w-full h-full object-cover transition-transform hover:scale-105"
                    />
                  ) : (
                    <div className="bg-muted w-full h-full flex items-center justify-center">
                      <p className="text-muted-foreground">No image</p>
                    </div>
                  )}
                </div>
                
                <CardHeader className="p-4 pb-0">
                  <CardTitle className="text-lg line-clamp-1">{lure.name}</CardTitle>
                  <div className="text-sm text-muted-foreground">
                    {lure.categoryName || 'Uncategorized'}
                  </div>
                </CardHeader>
                
                <CardContent className="p-4 flex-grow">
                  <div className="flex items-center mb-2">
                    <StarRating rating={lure.averageRating || 0} />
                    <span className="text-sm text-muted-foreground ml-2">
                      ({lure.reviewCount || 0} reviews)
                    </span>
                  </div>
                  <p className="text-sm line-clamp-2">{lure.description}</p>
                </CardContent>
                
                <CardFooter className="p-4 pt-0 flex justify-between">
                  <Button variant="outline" onClick={() => window.location.href = `/lures/${lure.id}`}>
                    View Details
                  </Button>
                  <Button 
                    variant={lure.isFavorite ? "default" : "outline"}
                    onClick={() => handleFavorite(lure.id)}
                    className="w-10 p-0"
                  >
                    {lure.isFavorite ? (
                      <span className="text-red-500">♥</span>
                    ) : (
                      <span>♡</span>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
          
          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center mt-8">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                
                {[...Array(pagination.totalPages)].map((_, index) => {
                  const page = index + 1;
                  // Show limited page buttons to avoid cluttering
                  if (
                    page === 1 ||
                    page === pagination.totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <Button
                        key={page}
                        variant={page === currentPage ? "default" : "outline"}
                        onClick={() => handlePageChange(page)}
                      >
                        {page}
                      </Button>
                    );
                  } else if (
                    page === currentPage - 2 ||
                    page === currentPage + 2
                  ) {
                    return <Button key={page} variant="outline" disabled>...</Button>;
                  }
                  return null;
                })}
                
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === pagination.totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default LuresPage;