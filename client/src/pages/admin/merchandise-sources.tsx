import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Loader2, Plus, Trash, Edit, Check, X, RefreshCw, ExternalLink } from 'lucide-react';
import { useMerchandiseSources, type MerchandiseSource, type CreateMerchandiseSourceData, type UpdateMerchandiseSourceData, type TestScrapeParams } from '@/hooks/use-merchandise-sources';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function MerchandiseSourcesPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [activeSource, setActiveSource] = useState<MerchandiseSource | null>(null);
  const [testSearchTerm, setTestSearchTerm] = useState('');
  const [testResult, setTestResult] = useState<any>(null);

  // Form state
  const [formData, setFormData] = useState<CreateMerchandiseSourceData>({
    name: '',
    url: '',
    logoUrl: '',
    description: '',
    isActive: true,
    apiKey: '',
    apiEndpoint: '',
    affiliation: false,
    affiliateCode: '',
    parseInstructions: {
      priceSelector: '',
      urlSelector: '',
      inStockSelector: ''
    },
    scrapingFrequencyHours: 12
  });

  const [formTab, setFormTab] = useState('general');

  // Custom direct fetch state
  const [directSources, setDirectSources] = useState<MerchandiseSource[]>([]);
  const [directIsLoading, setDirectIsLoading] = useState(true);
  const [directError, setDirectError] = useState<Error | null>(null);

  // Direct fetch function for merchandise sources
  React.useEffect(() => {
    async function fetchMerchandiseSources() {
      try {
        setDirectIsLoading(true);
        
        // Get JWT token directly from localStorage
        const token = localStorage.getItem('auth_token');
        
        console.log('Fetching merchandise sources with token:', !!token);
        
        // Make direct fetch request with auth headers
        const response = await fetch('/api/admin/merchandise-sources', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
          },
          credentials: 'include',
        });
        
        // Log response for debugging
        console.log('Admin API response status:', response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('Failed to fetch merchandise sources:', errorText);
          setDirectError(new Error(`Failed to fetch merchandise sources: ${response.status} ${response.statusText}`));
          setDirectSources([]);
          toast({
            title: 'Error loading merchandise sources',
            description: `Status: ${response.status} ${response.statusText}. Please try refreshing the page.`,
            variant: 'destructive',
          });
        } else {
          const data = await response.json();
          console.log('Merchandise sources loaded:', data.length);
          setDirectSources(data);
          setDirectError(null);
        }
      } catch (error) {
        console.error('Error fetching merchandise sources:', error);
        setDirectError(error instanceof Error ? error : new Error('Unknown error'));
        toast({
          title: 'Error loading merchandise sources',
          description: error instanceof Error ? error.message : 'Unknown error',
          variant: 'destructive',
        });
      } finally {
        // Ensure loading state is set to false regardless of outcome
        setDirectIsLoading(false);
      }
    }
    
    fetchMerchandiseSources();
  }, [toast]);
  
  // Direct operation states
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  
  // Direct API operations
  const createSource = async (data: CreateMerchandiseSourceData) => {
    try {
      setIsCreating(true);
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch('/api/admin/merchandise-sources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create source: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      // Refresh sources after successful creation
      const result = await response.json();
      setDirectSources(prev => [...prev, result]);
      return result;
    } catch (error) {
      console.error('Error creating source:', error);
      toast({
        title: 'Error creating source',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsCreating(false);
    }
  };
  
  const updateSource = async (data: UpdateMerchandiseSourceData) => {
    try {
      setIsUpdating(true);
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/admin/merchandise-sources/${data.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update source: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      // Update the sources list with the updated item
      const result = await response.json();
      setDirectSources(prev => prev.map(s => s.id === data.id ? result : s));
      return result;
    } catch (error) {
      console.error('Error updating source:', error);
      toast({
        title: 'Error updating source',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };
  
  const deleteSource = async (id: number) => {
    try {
      setIsDeleting(true);
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/admin/merchandise-sources/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete source: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      // Remove the deleted item from the sources list
      setDirectSources(prev => prev.filter(s => s.id !== id));
      return { success: true };
    } catch (error) {
      console.error('Error deleting source:', error);
      toast({
        title: 'Error deleting source',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsDeleting(false);
    }
  };
  
  const testScrape = async (params: TestScrapeParams) => {
    try {
      setIsTesting(true);
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/admin/merchandise-sources/test-scrape`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
        body: JSON.stringify(params),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to test scraping: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error testing scrape:', error);
      toast({
        title: 'Error testing scraper',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      
      // Return a structured error response
      return {
        success: false,
        price: null,
        url: null,
        inStock: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    } finally {
      setIsTesting(false);
    }
  };
  
  // For backward compatibility - we don't use this anymore
  const { 
    sources: hookSources, 
  } = useMerchandiseSources();
  
  // Use direct fetch results if available
  const sources = directSources;
  const isLoading = directIsLoading;
  const error = directError;

  // Filter sources based on search term
  const filteredSources = sources?.filter(source => 
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    source.url.toLowerCase().includes(search.toLowerCase())
  ) || [];

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }));
  };

  // Handle switch toggle changes
  const handleSwitchChange = (name: string, checked: boolean) => {
    setFormData(prevData => ({
      ...prevData,
      [name]: checked
    }));
  };

  // Handle parse instructions changes
  const handleParseInstructionChange = (field: string, value: string) => {
    setFormData(prevData => ({
      ...prevData,
      parseInstructions: {
        ...prevData.parseInstructions!,
        [field]: value
      }
    }));
  };

  // Open create dialog
  const openCreateDialog = () => {
    setFormData({
      name: '',
      url: '',
      logoUrl: '',
      description: '',
      isActive: true,
      apiKey: '',
      apiEndpoint: '',
      affiliation: false,
      affiliateCode: '',
      parseInstructions: {
        priceSelector: '',
        urlSelector: '',
        inStockSelector: ''
      },
      scrapingFrequencyHours: 12
    });
    setFormTab('general');
    setIsCreateDialogOpen(true);
  };

  // Open edit dialog
  const openEditDialog = (source: MerchandiseSource) => {
    setActiveSource(source);
    setFormData({
      name: source.name,
      url: source.url,
      logoUrl: source.logoUrl || '',
      description: source.description || '',
      isActive: source.isActive,
      apiKey: source.apiKey || '',
      apiEndpoint: source.apiEndpoint || '',
      affiliation: source.affiliation,
      affiliateCode: source.affiliateCode || '',
      parseInstructions: source.parseInstructions || {
        priceSelector: '',
        urlSelector: '',
        inStockSelector: ''
      },
      scrapingFrequencyHours: source.scrapingFrequencyHours
    });
    setFormTab('general');
    setIsEditDialogOpen(true);
  };

  // Open delete dialog
  const openDeleteDialog = (source: MerchandiseSource) => {
    setActiveSource(source);
    setIsDeleteDialogOpen(true);
  };

  // Open test dialog
  const openTestDialog = (source: MerchandiseSource) => {
    setActiveSource(source);
    setTestSearchTerm('');
    setTestResult(null);
    setIsTestDialogOpen(true);
  };

  // Handle create form submission
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSource(formData);
    setIsCreateDialogOpen(false);
  };

  // Handle edit form submission
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeSource) {
      const updateData: UpdateMerchandiseSourceData = {
        ...formData,
        id: activeSource.id
      };
      updateSource(updateData);
      setIsEditDialogOpen(false);
    }
  };

  // Handle delete confirmation
  const handleDeleteConfirm = () => {
    if (activeSource) {
      deleteSource(activeSource.id);
      setIsDeleteDialogOpen(false);
    }
  };

  // Handle test submission
  const handleTestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeSource && testSearchTerm) {
      const testParams: TestScrapeParams = {
        sourceId: activeSource.id,
        searchTerm: testSearchTerm
      };

      testScrape(testParams, {
        onSuccess: (data) => {
          setTestResult(data);
        },
        onError: (error) => {
          toast({
            title: 'Test Failed',
            description: `Error testing source: ${error.message}`,
            variant: 'destructive'
          });
        }
      });
    }
  };

  return (
    <AdminLayout>
      <Helmet>
        <title>Merchandise Sources Admin | OurCasts</title>
      </Helmet>

      <div className="container mx-auto p-4 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Merchandise Sources</h1>
          <div className="flex items-center gap-4">
            <Input
              placeholder="Search sources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add Source
            </Button>
          </div>
        </div>

        {isLoading ? (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  ) : error ? (
    <div className="bg-destructive/10 p-4 rounded-md text-destructive">
      {error instanceof Error ? error.message : 'Failed to load merchandise sources'}
    </div>
  ) : !sources ? (
    <div className="bg-destructive/10 p-4 rounded-md text-destructive">
      No data received from server
    </div>
          
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSources.length === 0 ? (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                No merchandise sources found. Add a new source to get started.
              </div>
            ) : (
              filteredSources.map((source) => (
                <Card key={source.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center">
                          {source.name}
                          {!source.isActive && (
                            <Badge variant="outline" className="ml-2 bg-muted">Inactive</Badge>
                          )}
                        </CardTitle>
                        <CardDescription className="truncate">{source.url}</CardDescription>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(source)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(source)}>
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="space-y-2 text-sm">
                      {source.logoUrl && (
                        <div className="h-12 flex items-center">
                          <img 
                            src={source.logoUrl} 
                            alt={source.name} 
                            className="max-h-12 max-w-full object-contain"
                          />
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <span className="font-medium">Type:</span>
                        <span>{source.apiEndpoint ? 'API' : 'Web Scraping'}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="font-medium">Scraping Frequency:</span>
                        <span>{source.scrapingFrequencyHours} hours</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="font-medium">Affiliation:</span>
                        <span>{source.affiliation ? 'Yes' : 'No'}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="font-medium">Last Scraped:</span>
                        <span>
                          {source.lastScrapedAt 
                            ? format(new Date(source.lastScrapedAt), 'MMM d, yyyy h:mm a')
                            : 'Never'
                          }
                        </span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full"
                      onClick={() => openTestDialog(source)}
                    >
                      <RefreshCw className="mr-2 h-3 w-3" />
                      Test Source
                    </Button>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Merchandise Source</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit}>
            <Tabs value={formTab} onValueChange={setFormTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="api">API Settings</TabsTrigger>
                <TabsTrigger value="scraping">Scraping Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="url">Website URL *</Label>
                    <Input
                      id="url"
                      name="url"
                      value={formData.url}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="logoUrl">Logo URL</Label>
                  <Input
                    id="logoUrl"
                    name="logoUrl"
                    value={formData.logoUrl || ''}
                    onChange={handleInputChange}
                    placeholder="https://example.com/logo.png"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description || ''}
                    onChange={handleInputChange}
                    rows={3}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isActive"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => handleSwitchChange('isActive', checked)}
                  />
                  <Label htmlFor="isActive">Active</Label>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="scrapingFrequencyHours">Scraping Frequency (hours)</Label>
                  <Input
                    id="scrapingFrequencyHours"
                    name="scrapingFrequencyHours"
                    type="number"
                    value={formData.scrapingFrequencyHours}
                    onChange={handleInputChange}
                    min={1}
                    max={168}
                  />
                </div>
              </TabsContent>

              <TabsContent value="api" className="space-y-4 pt-4">
                <div className="p-4 bg-muted rounded-md mb-4">
                  <h3 className="font-medium mb-2">API Integration</h3>
                  <p className="text-sm text-muted-foreground">
                    If this source provides a direct API for price data, configure the connection details here.
                    Leave blank to use web scraping instead.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apiEndpoint">API Endpoint</Label>
                  <Input
                    id="apiEndpoint"
                    name="apiEndpoint"
                    value={formData.apiEndpoint || ''}
                    onChange={handleInputChange}
                    placeholder="https://api.example.com/products?search={searchTerm}"
                  />
                  <p className="text-xs text-muted-foreground">
                    Use {'{searchTerm}'} as a placeholder for the search query
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apiKey">API Key</Label>
                  <Input
                    id="apiKey"
                    name="apiKey"
                    value={formData.apiKey || ''}
                    onChange={handleInputChange}
                    type="password"
                  />
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="affiliation"
                      checked={formData.affiliation}
                      onCheckedChange={(checked) => handleSwitchChange('affiliation', checked)}
                    />
                    <Label htmlFor="affiliation">Enable Affiliate Marketing</Label>
                  </div>

                  {formData.affiliation && (
                    <div className="space-y-2 mt-4">
                      <Label htmlFor="affiliateCode">Affiliate Code</Label>
                      <Input
                        id="affiliateCode"
                        name="affiliateCode"
                        value={formData.affiliateCode || ''}
                        onChange={handleInputChange}
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="scraping" className="space-y-4 pt-4">
                <div className="p-4 bg-muted rounded-md mb-4">
                  <h3 className="font-medium mb-2">Web Scraping Configuration</h3>
                  <p className="text-sm text-muted-foreground">
                    Configure CSS selectors to extract price and product information from the website.
                    These fields are only used if no API endpoint is provided.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priceSelector">Price Selector</Label>
                  <Input
                    id="priceSelector"
                    value={formData.parseInstructions?.priceSelector || ''}
                    onChange={(e) => handleParseInstructionChange('priceSelector', e.target.value)}
                    placeholder=".product-price"
                  />
                  <p className="text-xs text-muted-foreground">
                    CSS selector that targets the price element
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="urlSelector">Product URL Selector</Label>
                  <Input
                    id="urlSelector"
                    value={formData.parseInstructions?.urlSelector || ''}
                    onChange={(e) => handleParseInstructionChange('urlSelector', e.target.value)}
                    placeholder=".product-link a"
                  />
                  <p className="text-xs text-muted-foreground">
                    CSS selector that targets the product link element
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="inStockSelector">In-Stock Selector</Label>
                  <Input
                    id="inStockSelector"
                    value={formData.parseInstructions?.inStockSelector || ''}
                    onChange={(e) => handleParseInstructionChange('inStockSelector', e.target.value)}
                    placeholder=".in-stock-badge"
                  />
                  <p className="text-xs text-muted-foreground">
                    CSS selector that appears when the product is in stock
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Source
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Merchandise Source</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleEditSubmit}>
            <Tabs value={formTab} onValueChange={setFormTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="api">API Settings</TabsTrigger>
                <TabsTrigger value="scraping">Scraping Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">Name *</Label>
                    <Input
                      id="edit-name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-url">Website URL *</Label>
                    <Input
                      id="edit-url"
                      name="url"
                      value={formData.url}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-logoUrl">Logo URL</Label>
                  <Input
                    id="edit-logoUrl"
                    name="logoUrl"
                    value={formData.logoUrl || ''}
                    onChange={handleInputChange}
                    placeholder="https://example.com/logo.png"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    name="description"
                    value={formData.description || ''}
                    onChange={handleInputChange}
                    rows={3}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="edit-isActive"
                    checked={formData.isActive}
                    onCheckedChange={(checked) => handleSwitchChange('isActive', checked)}
                  />
                  <Label htmlFor="edit-isActive">Active</Label>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-scrapingFrequencyHours">Scraping Frequency (hours)</Label>
                  <Input
                    id="edit-scrapingFrequencyHours"
                    name="scrapingFrequencyHours"
                    type="number"
                    value={formData.scrapingFrequencyHours}
                    onChange={handleInputChange}
                    min={1}
                    max={168}
                  />
                </div>
              </TabsContent>

              <TabsContent value="api" className="space-y-4 pt-4">
                <div className="p-4 bg-muted rounded-md mb-4">
                  <h3 className="font-medium mb-2">API Integration</h3>
                  <p className="text-sm text-muted-foreground">
                    If this source provides a direct API for price data, configure the connection details here.
                    Leave blank to use web scraping instead.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-apiEndpoint">API Endpoint</Label>
                  <Input
                    id="edit-apiEndpoint"
                    name="apiEndpoint"
                    value={formData.apiEndpoint || ''}
                    onChange={handleInputChange}
                    placeholder="https://api.example.com/products?search={searchTerm}"
                  />
                  <p className="text-xs text-muted-foreground">
                    Use {'{searchTerm}'} as a placeholder for the search query
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-apiKey">API Key</Label>
                  <Input
                    id="edit-apiKey"
                    name="apiKey"
                    value={formData.apiKey || ''}
                    onChange={handleInputChange}
                    type="password"
                  />
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-affiliation"
                      checked={formData.affiliation}
                      onCheckedChange={(checked) => handleSwitchChange('affiliation', checked)}
                    />
                    <Label htmlFor="edit-affiliation">Enable Affiliate Marketing</Label>
                  </div>

                  {formData.affiliation && (
                    <div className="space-y-2 mt-4">
                      <Label htmlFor="edit-affiliateCode">Affiliate Code</Label>
                      <Input
                        id="edit-affiliateCode"
                        name="affiliateCode"
                        value={formData.affiliateCode || ''}
                        onChange={handleInputChange}
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="scraping" className="space-y-4 pt-4">
                <div className="p-4 bg-muted rounded-md mb-4">
                  <h3 className="font-medium mb-2">Web Scraping Configuration</h3>
                  <p className="text-sm text-muted-foreground">
                    Configure CSS selectors to extract price and product information from the website.
                    These fields are only used if no API endpoint is provided.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-priceSelector">Price Selector</Label>
                  <Input
                    id="edit-priceSelector"
                    value={formData.parseInstructions?.priceSelector || ''}
                    onChange={(e) => handleParseInstructionChange('priceSelector', e.target.value)}
                    placeholder=".product-price"
                  />
                  <p className="text-xs text-muted-foreground">
                    CSS selector that targets the price element
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-urlSelector">Product URL Selector</Label>
                  <Input
                    id="edit-urlSelector"
                    value={formData.parseInstructions?.urlSelector || ''}
                    onChange={(e) => handleParseInstructionChange('urlSelector', e.target.value)}
                    placeholder=".product-link a"
                  />
                  <p className="text-xs text-muted-foreground">
                    CSS selector that targets the product link element
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-inStockSelector">In-Stock Selector</Label>
                  <Input
                    id="edit-inStockSelector"
                    value={formData.parseInstructions?.inStockSelector || ''}
                    onChange={(e) => handleParseInstructionChange('inStockSelector', e.target.value)}
                    placeholder=".in-stock-badge"
                  />
                  <p className="text-xs text-muted-foreground">
                    CSS selector that appears when the product is in stock
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Merchandise Source</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <p className="mb-2">
              Are you sure you want to delete <strong>{activeSource?.name}</strong>?
            </p>
            <p className="text-sm text-muted-foreground">
              This action cannot be undone. All price history data for this source will also be removed.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Scraping Dialog */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Test Merchandise Source</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleTestSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="searchTerm">Search Term</Label>
                <Input
                  id="searchTerm"
                  value={testSearchTerm}
                  onChange={(e) => setTestSearchTerm(e.target.value)}
                  placeholder="Enter a product name to search"
                  required
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={isTesting || !testSearchTerm}>
                  {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Test Source
                </Button>
              </div>

              {testResult && (
                <div className={`mt-4 p-4 rounded-md ${
                  testResult.success ? 'bg-success/10' : 'bg-destructive/10'
                }`}>
                  <h3 className="font-semibold flex items-center mb-2">
                    {testResult.success ? (
                      <>
                        <Check className="h-4 w-4 mr-2 text-success" />
                        <span className="text-success">Success</span>
                      </>
                    ) : (
                      <>
                        <X className="h-4 w-4 mr-2 text-destructive" />
                        <span className="text-destructive">Failed</span>
                      </>
                    )}
                  </h3>

                  <p className="text-sm mb-4">{testResult.message}</p>

                  {testResult.success && (
                    <div className="space-y-2 text-sm">
                      {testResult.price && (
                        <div className="flex justify-between">
                          <span className="font-medium">Price:</span>
                          <span>${testResult.price}</span>
                        </div>
                      )}

                      <div className="flex justify-between">
                        <span className="font-medium">In Stock:</span>
                        <span>{testResult.inStock ? 'Yes' : 'No'}</span>
                      </div>

                      {testResult.url && (
                        <div className="flex justify-between items-center">
                          <span className="font-medium">Product URL:</span>
                          <a 
                            href={testResult.url} 
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary underline flex items-center"
                          >
                            View 
                            <ExternalLink className="h-3 w-3 ml-1" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsTestDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}