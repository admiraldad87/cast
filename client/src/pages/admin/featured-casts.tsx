import React, { useState, useEffect } from 'react';
import { 
  useAdminFeaturedCasts, 
  useAllCastsForFeaturing, 
  useUpdateFeaturedCasts, 
  useAdminPromotionSettings,
  useUpdatePromotionSettings,
  FeaturedCast 
} from '@/hooks/use-featured-casts';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { FeaturedCastsPagination } from '@/components/ui/pagination';
import { useToast } from '@/hooks/use-toast';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import { queryClient } from '@/lib/queryClient';
import { Link, useLocation } from 'wouter';
import { useUser } from '@/hooks/use-user';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';

export default function AdminFeaturedCastsPage() {
  const { data: featuredCasts, isLoading: isLoadingFeatured } = useAdminFeaturedCasts();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTabMode, setSelectedTabMode] = useState<'regular' | 'settings'>('regular');
  const [selectedTab, setSelectedTab] = useState<'current' | 'manage'>('current');
  const [draftFeaturedCasts, setDraftFeaturedCasts] = useState<FeaturedCast[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const updateFeaturedCasts = useUpdateFeaturedCasts();
  const { data: promotionSettings, isLoading: isLoadingSettings } = useAdminPromotionSettings();
  const updateSettings = useUpdatePromotionSettings();
  const { toast } = useToast();
  const { user } = useUser();
  const [, navigate] = useLocation();
  
  // Promotion settings form state
  const [formSettings, setFormSettings] = useState({
    hours24Price: 700,
    hours48Price: 1200,
    hours72Price: 1900,
    isActive: true,
    maxFeaturedCasts: 5,
    maxUserFeaturedCasts: 2
  });

  // Search 0.5 seconds after user stops typing
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timerId);
  }, [searchTerm]);

  const { 
    data: allCastsData, 
    isLoading: isLoadingAll 
  } = useAllCastsForFeaturing(currentPage, 50, debouncedSearchTerm);

  // Initialize draft featured casts when data loads
  useEffect(() => {
    if (featuredCasts && !draftFeaturedCasts.length) {
      setDraftFeaturedCasts([...featuredCasts]);
    }
  }, [featuredCasts]);
  
  // Initialize promotion settings form when data loads
  useEffect(() => {
    if (promotionSettings) {
      setFormSettings({
        hours24Price: promotionSettings.hours24Price,
        hours48Price: promotionSettings.hours48Price,
        hours72Price: promotionSettings.hours72Price,
        isActive: promotionSettings.isActive,
        maxFeaturedCasts: promotionSettings.maxFeaturedCasts,
        maxUserFeaturedCasts: promotionSettings.maxUserFeaturedCasts
      });
    }
  }, [promotionSettings]);

  // Redirect if not admin
  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate('/');
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page.",
        variant: "destructive"
      });
    }
  }, [user, navigate, toast]);

  // Handle drag and drop
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    const items = Array.from(draftFeaturedCasts);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    setDraftFeaturedCasts(items);
    setHasUnsavedChanges(true);
  };

  // Handle adding a cast to featured
  const handleAddToFeatured = (castId: number) => {
    // Check if it's already in the draft
    const exists = draftFeaturedCasts.some(fc => fc.castId === castId);
    if (exists) {
      toast({
        title: "Already Featured",
        description: "This cast is already in the featured list.",
        variant: "default"
      });
      return;
    }

    // Get the cast details from allCastsData
    const cast = allCastsData?.casts.find(c => c.id === castId);
    if (!cast) return;

    // Create a new featured cast object
    const newFeaturedCast: FeaturedCast = {
      id: Date.now(), // Temporary ID
      castId: castId,
      position: draftFeaturedCasts.length + 1,
      cast: {
        id: cast.id,
        title: cast.title,
        url: cast.url,
        thumbnailUrl: cast.thumbnailUrl,
        description: cast.description,
        createdAt: cast.createdAt,
        creator: cast.creator,
        category: cast.category,
        owner: cast.owner
      }
    };

    setDraftFeaturedCasts([...draftFeaturedCasts, newFeaturedCast]);
    setHasUnsavedChanges(true);
    
    // Update the isFeatured status in the casts list UI immediately
    if (allCastsData) {
      const updatedCasts = allCastsData.casts.map(c => 
        c.id === castId ? { ...c, isFeatured: true } : c
      );
      
      // Create a new object to trigger re-render
      const updatedAllCastsData = {
        ...allCastsData,
        casts: updatedCasts
      };
      
      // Update react-query cache with our modified data
      queryClient.setQueryData(
        ['/api/admin/featured-casts/all-casts', currentPage, 50, debouncedSearchTerm], 
        updatedAllCastsData
      );
    }
  };

  // Handle removing a cast from featured
  const handleRemoveFromFeatured = (castId: number) => {
    setDraftFeaturedCasts(draftFeaturedCasts.filter(fc => fc.castId !== castId));
    setHasUnsavedChanges(true);
    
    // Update the isFeatured status in the casts list UI immediately
    if (allCastsData) {
      const updatedCasts = allCastsData.casts.map(c => 
        c.id === castId ? { ...c, isFeatured: false } : c
      );
      
      // Create a new object to trigger re-render
      const updatedAllCastsData = {
        ...allCastsData,
        casts: updatedCasts
      };
      
      // Update react-query cache with our modified data
      queryClient.setQueryData(
        ['/api/admin/featured-casts/all-casts', currentPage, 50, debouncedSearchTerm], 
        updatedAllCastsData
      );
    }
  };

  // Handle saving changes
  const handleSaveChanges = async () => {
    try {
      // Format data for the API
      const dataToSave = draftFeaturedCasts.map((fc, index) => ({
        castId: fc.castId,
        position: index + 1
      }));

      // Save to the server
      await updateFeaturedCasts(dataToSave);
      
      // Update local state
      setHasUnsavedChanges(false);
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/admin/featured-casts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/featured-casts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/featured-casts/all-casts'] });
      
      toast({
        title: "Changes Saved",
        description: "Your featured casts have been updated successfully.",
        variant: "default"
      });
    } catch (error) {
      console.error('Error saving featured casts:', error);
      toast({
        title: "Error",
        description: "There was a problem saving your changes. Please try again.",
        variant: "destructive"
      });
    }
  };

  if (!user) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spinner size="lg" />
      </div>
    );
  }

  if (user && !user.isAdmin) {
    return null; // Will redirect due to useEffect
  }

  // Handler for saving promotion settings
  const handleSavePromotionSettings = async () => {
    try {
      await updateSettings.mutateAsync(formSettings);
      toast({
        title: "Settings Updated",
        description: "Promotion settings have been updated successfully.",
        variant: "default"
      });
    } catch (error) {
      console.error('Error updating promotion settings:', error);
      toast({
        title: "Error",
        description: "There was a problem saving the promotion settings.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-row justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Manage Featured Casts</h1>
        <div className="flex gap-4">
          <Button 
            variant="outline" 
            onClick={() => setSelectedTabMode(selectedTabMode === 'regular' ? 'settings' : 'regular')}
          >
            {selectedTabMode === 'regular' ? 'Promotion Settings' : 'Featured Casts'}
          </Button>
          <Button asChild variant="outline">
            <Link href="/featured-casts">View Public Page</Link>
          </Button>
        </div>
      </div>

      {selectedTabMode === 'regular' ? (
        <>
          <div className="flex border-b mb-8">
            <button
              className={`pb-4 px-6 ${selectedTab === 'current' ? 'border-b-2 border-primary font-semibold' : 'text-gray-500'}`}
              onClick={() => setSelectedTab('current')}
            >
              Current Featured
            </button>
            <button
              className={`pb-4 px-6 ${selectedTab === 'manage' ? 'border-b-2 border-primary font-semibold' : 'text-gray-500'}`}
              onClick={() => setSelectedTab('manage')}
            >
              Add New
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Featured Cast Promotion Settings</h2>
            <p className="text-gray-600 mb-6">
              Configure settings for user-paid featured cast promotions using Bass Coins.
            </p>
          </div>
          
          {isLoadingSettings ? (
            <div className="flex justify-center items-center h-48">
              <Spinner size="lg" />
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Pricing Configuration</CardTitle>
                  <CardDescription>
                    Set pricing tiers for featuring casts with Bass Coins
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="hours24Price">24 Hours Price (Bass Coins)</Label>
                    <Input
                      id="hours24Price"
                      type="number"
                      value={formSettings.hours24Price}
                      onChange={(e) => setFormSettings({
                        ...formSettings,
                        hours24Price: parseInt(e.target.value) || 0
                      })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="hours48Price">48 Hours Price (Bass Coins)</Label>
                    <Input
                      id="hours48Price"
                      type="number"
                      value={formSettings.hours48Price}
                      onChange={(e) => setFormSettings({
                        ...formSettings,
                        hours48Price: parseInt(e.target.value) || 0
                      })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="hours72Price">72 Hours Price (Bass Coins)</Label>
                    <Input
                      id="hours72Price"
                      type="number"
                      value={formSettings.hours72Price}
                      onChange={(e) => setFormSettings({
                        ...formSettings,
                        hours72Price: parseInt(e.target.value) || 0
                      })}
                    />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>System Configuration</CardTitle>
                  <CardDescription>
                    Control feature availability and limits
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="isActive">Enable Promotion Feature</Label>
                    <Switch
                      id="isActive"
                      checked={formSettings.isActive}
                      onCheckedChange={(checked) => setFormSettings({
                        ...formSettings,
                        isActive: checked
                      })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="maxFeaturedCasts">Maximum Featured Casts</Label>
                    <Input
                      id="maxFeaturedCasts"
                      type="number"
                      value={formSettings.maxFeaturedCasts}
                      onChange={(e) => setFormSettings({
                        ...formSettings,
                        maxFeaturedCasts: parseInt(e.target.value) || 0
                      })}
                    />
                    <p className="text-sm text-gray-500">Maximum number of casts that can be featured at the same time</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="maxUserFeaturedCasts">Maximum Per User</Label>
                    <Input
                      id="maxUserFeaturedCasts"
                      type="number"
                      value={formSettings.maxUserFeaturedCasts}
                      onChange={(e) => setFormSettings({
                        ...formSettings,
                        maxUserFeaturedCasts: parseInt(e.target.value) || 0
                      })}
                    />
                    <p className="text-sm text-gray-500">Maximum number of casts a single user can feature at the same time</p>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="w-full" 
                    onClick={handleSavePromotionSettings}
                    disabled={updateSettings.isPending}
                  >
                    {updateSettings.isPending ? (
                      <>
                        <Spinner className="mr-2 h-4 w-4" /> 
                        Saving...
                      </>
                    ) : "Save Settings"}
                  </Button>
                </CardFooter>
              </Card>
              
              {promotionSettings && (
                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle>Current Status</CardTitle>
                    <CardDescription>
                      Information about the current promotion system status
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm font-medium text-gray-500">Featured Casts</p>
                        <p className="text-2xl font-bold">{promotionSettings.currentPaidCount} / {formSettings.maxFeaturedCasts}</p>
                      </div>
                      
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm font-medium text-gray-500">Status</p>
                        <p className="text-2xl font-bold">{formSettings.isActive ? 'Active' : 'Disabled'}</p>
                      </div>
                      
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm font-medium text-gray-500">Last Updated</p>
                        <p className="text-2xl font-bold">{promotionSettings?.updatedAt ? 
                          new Date(promotionSettings.updatedAt).toLocaleDateString() : 'Never'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </>
      )}

      {selectedTab === 'current' ? (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <h2 className="text-xl font-semibold">Current Featured Casts</h2>
            {hasUnsavedChanges && (
              <Button onClick={handleSaveChanges}>Save Changes</Button>
            )}
          </div>

          {isLoadingFeatured ? (
            <div className="flex justify-center items-center h-96">
              <Spinner size="lg" />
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
                            className="border rounded-lg p-4 bg-white shadow-sm"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="bg-gray-100 w-8 h-8 flex items-center justify-center rounded-full">
                                  {index + 1}
                                </div>
                                {featured.cast.thumbnailUrl && (
                                  <img 
                                    src={featured.cast.thumbnailUrl} 
                                    alt={featured.cast.title}
                                    className="w-12 h-12 object-cover rounded-md" 
                                  />
                                )}
                                <div>
                                  <h3 className="font-medium">{featured.cast.title}</h3>
                                  <p className="text-sm text-gray-500">
                                    {featured.cast.creator?.creator_channel_name || featured.cast.owner?.username}
                                  </p>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleRemoveFromFeatured(featured.castId)}
                              >
                                Remove
                              </Button>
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
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-4">Search All Casts</h2>
            <Input
              placeholder="Search by title, creator, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
          </div>

          {isLoadingAll ? (
            <div className="flex justify-center items-center h-96">
              <Spinner size="lg" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 my-6">
                {allCastsData?.casts.map((cast) => (
                  <Card key={cast.id} className="overflow-hidden">
                    <div className="relative">
                      {cast.thumbnailUrl ? (
                        <img 
                          src={cast.thumbnailUrl} 
                          alt={cast.title}
                          className="w-full h-48 object-cover" 
                        />
                      ) : (
                        <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                          <span className="text-gray-500">No Thumbnail</span>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-1 truncate">{cast.title}</h3>
                      <p className="text-sm text-gray-500 mb-4">
                        {cast.creator?.creator_channel_name || cast.owner?.username}
                        {cast.category && ` • ${cast.category.name}`}
                      </p>
                      <div className="flex justify-end">
                        <Button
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
                <FeaturedCastsPagination
                  currentPage={currentPage}
                  totalPages={allCastsData.pagination.totalPages}
                  onPageChange={setCurrentPage}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}