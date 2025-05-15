import { useState, useEffect } from 'react';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { useToast } from '@/hooks/use-toast';
import { useSimpleLureAdmin } from '@/hooks/use-simple-lure-admin';
import AdminLayout from '@/components/layouts/AdminLayout';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
} from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Pencil, Trash2, Plus, Check, X } from 'lucide-react';

// Import the Select components
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Form schema
const sourceFormSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  url: z.string().url({ message: 'Please enter a valid URL.' }),
  description: z.string().optional(),
  logoUrl: z.string().url({ message: 'Please enter a valid logo URL.' }).optional().or(z.literal('')),
  isActive: z.boolean().default(true),
  affiliateCode: z.string().optional().or(z.literal('')),
  affiliation: z.boolean().default(false),
  scrapingFrequencyHours: z.coerce.number().min(1).default(12),
  parseInstructions: z.any().optional(),
  apiKey: z.string().optional().or(z.literal('')),
  apiEndpoint: z.string().optional().or(z.literal('')),
});

export default function SimpleLureSourcesPage() {
  const { sources, sourcesLoading, error, createSource, updateSource, deleteSource } = useSimpleLureAdmin();
  const { toast } = useToast();

  // Show error toast if there's an error
  useEffect(() => {
    if (error) {
      console.error('Error loading sources:', error);
      toast({
        title: 'Error Loading Sources',
        description: error.message || 'Failed to load lure sources',
        variant: 'destructive',
      });
    }
  }, [error, toast]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<any>(null);

  // Add debugging
  useEffect(() => {
    console.log('Sources data:', sources);
  }, [sources]);

  // Filter sources based on search term
  const filteredSources = Array.isArray(sources) 
    ? sources.filter((source: any) =>
        source.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        source.url?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (source.description && source.description.toLowerCase().includes(searchTerm.toLowerCase()))
      ) 
    : [];

  // Create form
  const createForm = useForm({
    resolver: zodResolver(sourceFormSchema),
    defaultValues: {
      name: '',
      url: '',
      description: '',
      logoUrl: '',
      isActive: true,
      affiliateCode: '',
      affiliation: false,
      scrapingFrequencyHours: 12,
      parseInstructions: {},
      apiKey: '',
      apiEndpoint: '',
    },
  });

  // Edit form
  const editForm = useForm({
    resolver: zodResolver(sourceFormSchema),
    defaultValues: {
      name: '',
      url: '',
      description: '',
      logoUrl: '',
      isActive: true,
      affiliateCode: '',
      affiliation: false,
      scrapingFrequencyHours: 12,
      parseInstructions: {},
      apiKey: '',
      apiEndpoint: '',
    },
  });

  // Table columns
  const columns = [
    {
      header: 'Name',
      accessorKey: 'name',
    },
    {
      header: 'URL',
      accessorKey: 'url',
      cell: ({ row }) => (
        <a 
          href={row.original.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-500 hover:underline"
        >
          {row.original.url}
        </a>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'isActive',
      cell: ({ row }) => (
        row.original.isActive ? 
          <Badge className="bg-green-500"><Check className="w-3 h-3 mr-1" />Active</Badge> : 
          <Badge variant="outline"><X className="w-3 h-3 mr-1" />Inactive</Badge>
      ),
    },
    {
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleEditClick(row.original)}
          >
            <Pencil className="w-4 h-4 mr-1" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => handleDeleteClick(row.original)}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  // Handlers
  const handleCreateSubmit = async (data) => {
    try {
      await createSource(data);
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({
        title: "Source created",
        description: "The new source has been created successfully.",
      });
    } catch (error) {
      console.error('Error creating source:', error);
      toast({
        title: "Error",
        description: "Failed to create source.",
        variant: "destructive",
      });
    }
  };

  const handleEditSubmit = async (data) => {
    try {
      if (!selectedSource) {
        toast({
          title: "Error",
          description: "No source selected for update.",
          variant: "destructive",
        });
        return;
      }
      
      await updateSource({ id: selectedSource.id, ...data });
      setIsEditDialogOpen(false);
      editForm.reset();
    } catch (error) {
      console.error('Error updating source:', error);
      toast({
        title: "Error",
        description: "Failed to update source.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      if (!selectedSource) {
        toast({
          title: "Error",
          description: "No source selected for deletion.",
          variant: "destructive",
        });
        return;
      }
      
      await deleteSource(selectedSource.id);
      setIsDeleteDialogOpen(false);
      setSelectedSource(null);
      toast({
        title: "Source deleted",
        description: "The source has been deleted successfully.",
      });
    } catch (error) {
      console.error('Error deleting source:', error);
      toast({
        title: "Error",
        description: "Failed to delete source.",
        variant: "destructive",
      });
    }
  };

  const handleCreateClick = () => {
    createForm.reset();
    setIsCreateDialogOpen(true);
  };

  const handleEditClick = (source) => {
    setSelectedSource(source);
    
    // Process parseInstructions if it's a string
    let parseInstructions = source.parseInstructions || {};
    if (typeof parseInstructions === 'string') {
      try {
        parseInstructions = JSON.parse(parseInstructions);
      } catch (e) {
        console.warn('Failed to parse parseInstructions JSON:', e);
        parseInstructions = {};
      }
    }
    
    // Reset form with all fields including the new ones
    editForm.reset({
      name: source.name,
      url: source.url,
      description: source.description || '',
      logoUrl: source.logoUrl || '',
      isActive: source.isActive,
      affiliateCode: source.affiliateCode || '',
      affiliation: source.affiliation || false,
      scrapingFrequencyHours: source.scrapingFrequencyHours || 12,
      parseInstructions: parseInstructions,
      apiKey: source.apiKey || '',
      apiEndpoint: source.apiEndpoint || '',
    });
    
    setIsEditDialogOpen(true);
  };

  const handleDeleteClick = (source) => {
    setSelectedSource(source);
    setIsDeleteDialogOpen(true);
  };

  return (
    <AdminLayout>
      <HelmetProvider>
        <Helmet>
          <title>Lure Sources Management | Admin</title>
        </Helmet>
      </HelmetProvider>

      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Lure Sources Management</h1>
          <Button onClick={handleCreateClick}>
            <Plus className="w-4 h-4 mr-2" />
            Add New Source
          </Button>
        </div>

        <div className="mb-4">
          <Input
            placeholder="Search sources..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </div>

        {sourcesLoading ? (
          <div className="text-center py-8">Loading sources...</div>
        ) : filteredSources.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No sources found. Add a new source to get started.</p>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredSources}
          />
        )}
      </div>

      {/* Create Source Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Lure Source</DialogTitle>
            <DialogDescription>
              Enter the details for the new lure price source.
            </DialogDescription>
          </DialogHeader>

          <Form {...createForm}>
            <form onSubmit={createForm.handleSubmit(handleCreateSubmit)} className="space-y-4">
              <FormField
                control={createForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Bass Pro Shops" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://www.basspro.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input placeholder="A fishing gear retailer" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="logoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Logo URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com/logo.png" {...field} />
                    </FormControl>
                    <FormDescription>
                      URL to the retailer's logo (upload to media library and use that URL)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createForm.control}
                name="affiliation"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Affiliate Program</FormLabel>
                      <FormDescription>
                        Check if this source has an affiliate program.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              {createForm.watch('affiliation') && (
                <FormField
                  control={createForm.control}
                  name="affiliateCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Affiliate Code/ID</FormLabel>
                      <FormControl>
                        <Input placeholder="Your affiliate code" {...field} />
                      </FormControl>
                      <FormDescription>
                        Code used to generate affiliate links (e.g. "tag=ourcasts-20" for Amazon)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              
              <div className="space-y-6">
                {/* Price Scraping Frequency */}
                <FormField
                  control={createForm.control}
                  name="scrapingFrequencyHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price Check Frequency</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        defaultValue={field.value?.toString() || "12"}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select how often to check prices" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="4">Every 4 hours</SelectItem>
                          <SelectItem value="6">Every 6 hours</SelectItem>
                          <SelectItem value="8">Every 8 hours</SelectItem>
                          <SelectItem value="12">Twice daily (12 hours)</SelectItem>
                          <SelectItem value="24">Once daily (24 hours)</SelectItem>
                          <SelectItem value="48">Every other day (48 hours)</SelectItem>
                          <SelectItem value="168">Weekly (168 hours)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        How frequently the system should check for price updates
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* API Configuration Section */}
                <div className="rounded-md border p-4 space-y-4">
                  <h3 className="text-lg font-medium">API Configuration</h3>
                  <p className="text-sm text-gray-500">
                    If this retailer provides an API for price data, configure it here.
                    Leave empty if you're using web scraping instead.
                  </p>
                  
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="apiEndpoint" className="block text-sm font-medium">
                        API Endpoint
                      </label>
                      <Input 
                        id="apiEndpoint" 
                        placeholder="https://api.retailer.com/products/search?query={name}"
                        onChange={(e) => {
                          createForm.setValue('apiEndpoint', e.target.value);
                        }}
                      />
                      <p className="text-xs text-gray-500">
                        URL template with placeholders: {"{name}"}, {"{brand}"}, {"{manufacturer}"}
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <label htmlFor="apiKey" className="block text-sm font-medium">
                        API Key
                      </label>
                      <Input 
                        id="apiKey" 
                        placeholder="YOUR_API_KEY_HERE"
                        type="password"
                        onChange={(e) => {
                          createForm.setValue('apiKey', e.target.value);
                        }}
                      />
                      <p className="text-xs text-gray-500">
                        Authentication key for API access (stored securely)
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="block text-sm font-medium">
                        API Response Paths
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        <Input 
                          placeholder="Price path (e.g. results[0].price.amount)"
                          onChange={(e) => {
                            const currentValue = createForm.getValues('parseInstructions') || {};
                            createForm.setValue('parseInstructions', {
                              ...currentValue,
                              pricePath: e.target.value
                            });
                          }}
                        />
                        <Input 
                          placeholder="URL path (e.g. results[0].productUrl)"
                          onChange={(e) => {
                            const currentValue = createForm.getValues('parseInstructions') || {};
                            createForm.setValue('parseInstructions', {
                              ...currentValue,
                              urlPath: e.target.value
                            });
                          }}
                        />
                        <Input 
                          placeholder="In-stock path (e.g. results[0].availability)"
                          onChange={(e) => {
                            const currentValue = createForm.getValues('parseInstructions') || {};
                            createForm.setValue('parseInstructions', {
                              ...currentValue,
                              inStockPath: e.target.value
                            });
                          }}
                        />
                      </div>
                      <p className="text-xs text-gray-500">
                        Dot notation paths to extract data from JSON response
                      </p>
                    </div>
                  </div>
                </div>
                
                {/* Web Scraping Configuration Section */}
                <div className="rounded-md border p-4 space-y-4">
                  <h3 className="text-lg font-medium">CSS Selectors for Web Scraping</h3>
                  <p className="text-sm text-gray-500">
                    Configure how prices are extracted from this retailer's website.
                    Use browser developer tools to find the right CSS selectors.
                  </p>
                  
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="priceSelector" className="block text-sm font-medium">
                        Price Selector
                      </label>
                      <Input 
                        id="priceSelector" 
                        placeholder=".price, .product-price, span[itemprop='price']"
                        onChange={(e) => {
                          const currentValue = createForm.getValues('parseInstructions') || {};
                          createForm.setValue('parseInstructions', {
                            ...currentValue,
                            priceSelector: e.target.value
                          });
                        }}
                      />
                      <p className="text-xs text-gray-500">
                        CSS selector for the price element (e.g. ".price-current", ".price")
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <label htmlFor="urlSelector" className="block text-sm font-medium">
                        URL Selector
                      </label>
                      <Input 
                        id="urlSelector" 
                        placeholder=".product a, .product-title a"
                        onChange={(e) => {
                          const currentValue = createForm.getValues('parseInstructions') || {};
                          createForm.setValue('parseInstructions', {
                            ...currentValue,
                            urlSelector: e.target.value
                          });
                        }}
                      />
                      <p className="text-xs text-gray-500">
                        CSS selector for the product link element (e.g. ".product-link", "a.item-link")
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <label htmlFor="inStockSelector" className="block text-sm font-medium">
                        In-Stock Selector
                      </label>
                      <Input 
                        id="inStockSelector" 
                        placeholder=".in-stock, .availability"
                        onChange={(e) => {
                          const currentValue = createForm.getValues('parseInstructions') || {};
                          createForm.setValue('parseInstructions', {
                            ...currentValue,
                            inStockSelector: e.target.value
                          });
                        }}
                      />
                      <p className="text-xs text-gray-500">
                        CSS selector for the in-stock status element (e.g. ".stock-status", ".availability")
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <FormField
                control={createForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Active</FormLabel>
                      <FormDescription>
                        Inactive sources won't be scraped for prices.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Create Source</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Source Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Lure Source</DialogTitle>
            <DialogDescription>
              Update the details for this lure price source.
            </DialogDescription>
          </DialogHeader>

          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="logoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Logo URL</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="affiliation"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Affiliate Program</FormLabel>
                      <FormDescription>
                        Check if this source has an affiliate program.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              {editForm.watch('affiliation') && (
                <FormField
                  control={editForm.control}
                  name="affiliateCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Affiliate Code/ID</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={editForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Active</FormLabel>
                      <FormDescription>
                        Inactive sources won't be scraped for prices.
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
              
              {/* API Configuration */}
              <div className="rounded-md border p-4 space-y-4">
                <h3 className="text-lg font-medium">API Configuration</h3>
                <p className="text-sm text-gray-500">
                  If this retailer provides an API for price retrieval, configure it here.
                  Leave empty to use web scraping instead.
                </p>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="apiEndpoint" className="block text-sm font-medium">
                      API Endpoint
                    </label>
                    <Input 
                      id="apiEndpoint" 
                      placeholder="https://api.retailer.com/products"
                      value={editForm.watch('apiEndpoint') || ''}
                      onChange={(e) => editForm.setValue('apiEndpoint', e.target.value)}
                    />
                    <p className="text-xs text-gray-500">
                      The URL endpoint to query for product prices
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="apiKey" className="block text-sm font-medium">
                      API Key
                    </label>
                    <Input 
                      id="apiKey" 
                      type="password"
                      placeholder="Your API key"
                      value={editForm.watch('apiKey') || ''}
                      onChange={(e) => editForm.setValue('apiKey', e.target.value)}
                    />
                    <p className="text-xs text-gray-500">
                      Authentication key required by the retailer's API
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Web Scraping Configuration */}
              <div className="rounded-md border p-4 space-y-4">
                <h3 className="text-lg font-medium">CSS Selectors for Web Scraping</h3>
                <p className="text-sm text-gray-500">
                  Configure how prices are extracted from this retailer's website.
                  Use browser developer tools to find the right CSS selectors.
                </p>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="edit-priceSelector" className="block text-sm font-medium">
                      Price Selector
                    </label>
                    <Input 
                      id="edit-priceSelector" 
                      placeholder=".price, .product-price, span[itemprop='price']"
                      value={editForm.watch('parseInstructions')?.priceSelector || ''}
                      onChange={(e) => {
                        const currentValue = editForm.getValues('parseInstructions') || {};
                        editForm.setValue('parseInstructions', {
                          ...currentValue,
                          priceSelector: e.target.value
                        });
                      }}
                    />
                    <p className="text-xs text-gray-500">
                      CSS selector for the price element (e.g. ".price-current", ".price")
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="edit-urlSelector" className="block text-sm font-medium">
                      URL Selector
                    </label>
                    <Input 
                      id="edit-urlSelector" 
                      placeholder=".product a, .product-title a"
                      value={editForm.watch('parseInstructions')?.urlSelector || ''}
                      onChange={(e) => {
                        const currentValue = editForm.getValues('parseInstructions') || {};
                        editForm.setValue('parseInstructions', {
                          ...currentValue,
                          urlSelector: e.target.value
                        });
                      }}
                    />
                    <p className="text-xs text-gray-500">
                      CSS selector for the product link element (e.g. ".product-link", "a.item-link")
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <label htmlFor="edit-inStockSelector" className="block text-sm font-medium">
                      In-Stock Selector
                    </label>
                    <Input 
                      id="edit-inStockSelector" 
                      placeholder=".in-stock, .availability"
                      value={editForm.watch('parseInstructions')?.inStockSelector || ''}
                      onChange={(e) => {
                        const currentValue = editForm.getValues('parseInstructions') || {};
                        editForm.setValue('parseInstructions', {
                          ...currentValue,
                          inStockSelector: e.target.value
                        });
                      }}
                    />
                    <p className="text-xs text-gray-500">
                      CSS selector for the in-stock status element (e.g. ".stock-status", ".availability")
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Price Scraping Frequency */}
              <FormField
                control={editForm.control}
                name="scrapingFrequencyHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price Check Frequency</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={field.value?.toString() || "12"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select how often to check prices" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="4">Every 4 hours</SelectItem>
                        <SelectItem value="6">Every 6 hours</SelectItem>
                        <SelectItem value="8">Every 8 hours</SelectItem>
                        <SelectItem value="12">Twice daily (12 hours)</SelectItem>
                        <SelectItem value="24">Once daily (24 hours)</SelectItem>
                        <SelectItem value="48">Every other day (48 hours)</SelectItem>
                        <SelectItem value="168">Weekly (168 hours)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      How frequently the system should check for price updates
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Update Source</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedSource?.name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteConfirm}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}