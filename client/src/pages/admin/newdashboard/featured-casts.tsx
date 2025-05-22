import React from 'react';
import { Helmet } from 'react-helmet-async';
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';
import { 
  useAdminFeaturedCasts, 
  useAllCastsForFeaturing, 
  useUpdateFeaturedCasts, 
  useAdminPromotionSettings,
  useUpdatePromotionSettings,
  FeaturedCast 
} from '@/hooks/use-featured-casts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { FeaturedCastsPagination } from '@/components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import { queryClient } from '@/lib/queryClient';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';

/**
 * Featured Casts Management Page for the new admin dashboard
 * Allows admins to manage featured casts with drag-and-drop reordering
 */
const FeaturedCastsPage: React.FC = () => {
  const [selectedTab, setSelectedTab] = React.useState('current');
  const [draftFeaturedCasts, setDraftFeaturedCasts] = React.useState<FeaturedCast[]>([]);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [searchTerm, setSearchTerm] = React.useState('');
  const { toast } = useToast();

  // Get all featured casts
  const { data: featuredCastsData, isLoading: isLoadingFeatured } = useAdminFeaturedCasts();
  
  // Get all casts that can be featured
  const { data: allCastsData, isLoading: isLoadingAllCasts } = useAllCastsForFeaturing({
    page: currentPage,
    search: searchTerm
  });

  // Get promotion settings
  const { data: promotionSettings, isLoading: isLoadingSettings } = useAdminPromotionSettings();
  
  // Mutations for updating
  const updateFeaturedCastsMutation = useUpdateFeaturedCasts();
  const updatePromotionSettingsMutation = useUpdatePromotionSettings();

  // Set initial draft state from fetched data
  React.useEffect(() => {
    if (featuredCastsData) {
      setDraftFeaturedCasts(featuredCastsData);
    }
  }, [featuredCastsData]);

  // Handle drag end for reordering
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    const items = Array.from(draftFeaturedCasts);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    // Update positions
    const updatedItems = items.map((item, index) => ({
      ...item,
      position: index + 1
    }));
    
    setDraftFeaturedCasts(updatedItems);
  };

  // Save featured casts order
  const handleSaveOrder = () => {
    updateFeaturedCastsMutation.mutate(
      draftFeaturedCasts.map((item, index) => ({
        id: item.id,
        position: index + 1
      })),
      {
        onSuccess: () => {
          toast({
            title: "Success",
            description: "Featured casts order has been updated",
          });
          queryClient.invalidateQueries({ queryKey: ['/api/admin/featured-casts'] });
          queryClient.invalidateQueries({ queryKey: ['/api/featured-casts'] });
        },
        onError: (error: any) => {
          toast({
            title: "Error",
            description: error.message || "Failed to update featured casts order",
            variant: "destructive",
          });
        }
      }
    );
  };

  // Add a cast to featured
  const handleAddToFeatured = (castId: number) => {
    const newPosition = draftFeaturedCasts.length + 1;
    
    updateFeaturedCastsMutation.mutate(
      [...draftFeaturedCasts.map((item, index) => ({
        id: item.id,
        position: index + 1
      })), {
        id: 0, // Ignored for new items
        castId,
        position: newPosition
      }],
      {
        onSuccess: (data) => {
          toast({
            title: "Success",
            description: "Cast has been added to featured",
          });
          setDraftFeaturedCasts(data);
          queryClient.invalidateQueries({ queryKey: ['/api/admin/featured-casts'] });
          queryClient.invalidateQueries({ queryKey: ['/api/featured-casts'] });
          queryClient.invalidateQueries({ queryKey: ['/api/admin/casts-for-featuring'] });
        },
        onError: (error: any) => {
          toast({
            title: "Error",
            description: error.message || "Failed to add cast to featured",
            variant: "destructive",
          });
        }
      }
    );
  };

  // Remove a cast from featured
  const handleRemoveFromFeatured = (castId: number) => {
    const featuredCast = draftFeaturedCasts.find(f => f.cast.id === castId);
    if (!featuredCast) return;
    
    const updatedList = draftFeaturedCasts
      .filter(f => f.id !== featuredCast.id)
      .map((item, index) => ({
        id: item.id,
        position: index + 1
      }));
    
    updateFeaturedCastsMutation.mutate(
      updatedList,
      {
        onSuccess: (data) => {
          toast({
            title: "Success",
            description: "Cast has been removed from featured",
          });
          setDraftFeaturedCasts(data);
          queryClient.invalidateQueries({ queryKey: ['/api/admin/featured-casts'] });
          queryClient.invalidateQueries({ queryKey: ['/api/featured-casts'] });
          queryClient.invalidateQueries({ queryKey: ['/api/admin/casts-for-featuring'] });
        },
        onError: (error: any) => {
          toast({
            title: "Error",
            description: error.message || "Failed to remove cast from featured",
            variant: "destructive",
          });
        }
      }
    );
  };

  // Update promotion settings
  const handleToggleAutoPromote = (checked: boolean) => {
    if (!promotionSettings) return;
    
    updatePromotionSettingsMutation.mutate(
      {
        ...promotionSettings,
        autoPromoteEnabled: checked
      },
      {
        onSuccess: () => {
          toast({
            title: "Success",
            description: `Auto-promotion ${checked ? 'enabled' : 'disabled'}`,
          });
          queryClient.invalidateQueries({ queryKey: ['/api/admin/promotion-settings'] });
        },
        onError: (error: any) => {
          toast({
            title: "Error",
            description: error.message || "Failed to update promotion settings",
            variant: "destructive",
          });
        }
      }
    );
  };

  // Handle search for casts
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page on new search
  };

  return (
    <NewDashboard>
      <Helmet>
        <title>Featured Casts | Admin</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex flex-col gap-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Featured Casts</h1>
              <p className="text-muted-foreground">
                Manage which casts are featured on the homepage
              </p>
            </div>
          </div>
          
          {/* Featured Casts Management Tabs */}
          <AdminPageLoader
            isLoading={false}
            loadingMessage="Loading featured casts data..."
          >
            <Card>
              <CardHeader>
                <Tabs defaultValue={selectedTab} onValueChange={setSelectedTab}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="current">Current Featured</TabsTrigger>
                    <TabsTrigger value="manage">Add New</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="current" className="mt-6">
                    <div className="flex justify-between items-center mb-4">
                      <CardTitle>Currently Featured Casts</CardTitle>
                      {draftFeaturedCasts.length > 0 && (
                        <Button onClick={handleSaveOrder} disabled={updateFeaturedCastsMutation.isPending}>
                          {updateFeaturedCastsMutation.isPending ? "Saving..." : "Save Order"}
                        </Button>
                      )}
                    </div>
                    <CardDescription className="mb-4">
                      Drag and drop to reorder. Changes won't be applied until you save.
                    </CardDescription>
                    
                    {isLoadingFeatured ? (
                      <div className="flex justify-center items-center h-96">
                        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                      </div>
                    ) : draftFeaturedCasts.length === 0 ? (
                      <div className="p-6 text-center border rounded-lg">
                        <p className="mb-4">No featured casts. Add some from the "Add New" tab.</p>
                        <Button onClick={() => setSelectedTab('manage')}>Add Featured Casts</Button>
                      </div>
                    ) : (
                      <DragDropContext onDragEnd={handleDragEnd}>
                        <Droppable droppableId="featured-casts">
                          {(provided) => (
                            <div
                              {...provided.droppableProps}
                              ref={provided.innerRef}
                              className="space-y-4"
                            >
                              {draftFeaturedCasts.map((featured, index) => (
                                <Draggable key={featured.id} draggableId={featured.id.toString()} index={index}>
                                  {(provided) => (
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      {...provided.dragHandleProps}
                                      className="border rounded-lg p-4 bg-white shadow-sm hover:bg-gray-50 cursor-move"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                          <div className="bg-gray-100 rounded-md w-16 h-16 flex-shrink-0 overflow-hidden">
                                            {featured.cast.thumbnailUrl && (
                                              <img 
                                                src={featured.cast.thumbnailUrl} 
                                                alt={featured.cast.title} 
                                                className="w-full h-full object-cover"
                                              />
                                            )}
                                          </div>
                                          <div>
                                            <h3 className="font-medium">{featured.cast.title}</h3>
                                            <p className="text-sm text-muted-foreground line-clamp-1">
                                              {featured.cast.description}
                                            </p>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <Button 
                                            variant="destructive" 
                                            size="sm"
                                            onClick={() => handleRemoveFromFeatured(featured.cast.id)}
                                          >
                                            Remove
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </Draggable>
                              ))}
                              {provided.placeholder}
                            </div>
                          )}
                        </Droppable>
                      </DragDropContext>
                    )}
                  </TabsContent>
                  
                  <TabsContent value="manage" className="mt-6">
                    <div className="mb-6">
                      <CardTitle className="mb-4">Add Casts to Featured</CardTitle>
                      
                      <div className="mb-6">
                        <form onSubmit={handleSearch} className="flex gap-2">
                          <Input
                            className="max-w-sm"
                            placeholder="Search casts by title..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                          <Button type="submit">Search</Button>
                        </form>
                      </div>
                      
                      {isLoadingSettings ? (
                        <div className="h-12 flex items-center">
                          <div className="animate-spin h-5 w-5 border-2 border-primary rounded-full border-t-transparent mr-2" />
                          <span>Loading settings...</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-4 p-4 bg-muted rounded-lg mb-6">
                          <div className="flex-1">
                            <Label htmlFor="auto-promote" className="font-medium">Automatic Promotion</Label>
                            <p className="text-sm text-muted-foreground">
                              When enabled, new popular casts will automatically be added to featured
                            </p>
                          </div>
                          <Switch
                            id="auto-promote"
                            checked={promotionSettings?.autoPromoteEnabled || false}
                            onCheckedChange={handleToggleAutoPromote}
                            disabled={updatePromotionSettingsMutation.isPending}
                          />
                        </div>
                      )}
                    </div>
                    
                    {isLoadingAllCasts ? (
                      <div className="flex justify-center items-center h-96">
                        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                      </div>
                    ) : !allCastsData?.casts.length ? (
                      <div className="p-6 text-center border rounded-lg">
                        <p>No casts found matching your search criteria.</p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {allCastsData.casts.map((cast) => (
                            <Card key={cast.id} className="overflow-hidden">
                              <div className="h-40 bg-gray-100 relative">
                                {cast.thumbnailUrl ? (
                                  <img
                                    src={cast.thumbnailUrl}
                                    alt={cast.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="flex items-center justify-center h-full text-muted-foreground">
                                    No thumbnail
                                  </div>
                                )}
                              </div>
                              <CardContent className="p-4">
                                <h3 className="font-medium truncate">{cast.title}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                                  {cast.description}
                                </p>
                                <div className="flex justify-between items-center">
                                  <span className="text-sm text-muted-foreground">
                                    Views: {cast.viewCount || 0}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant={cast.isFeatured ? "outline" : "default"}
                                    onClick={() => cast.isFeatured 
                                      ? handleRemoveFromFeatured(cast.id)
                                      : handleAddToFeatured(cast.id)
                                    }
                                  >
                                    {cast.isFeatured ? "Remove" : "Add to Featured"}
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                        
                        {allCastsData && allCastsData.pagination.totalPages > 1 && (
                          <div className="mt-6">
                            <FeaturedCastsPagination
                              currentPage={currentPage}
                              totalPages={allCastsData.pagination.totalPages}
                              onPageChange={setCurrentPage}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </TabsContent>
                </Tabs>
              </CardHeader>
            </Card>
          </AdminPageLoader>
        </div>
      </div>
    </NewDashboard>
  );
};

export default FeaturedCastsPage;