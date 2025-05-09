import React, { useState } from 'react';
import { useLureAdmin } from '@/hooks/use-lure-admin';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';
import { useToast } from '@/hooks/use-toast';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Code,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatDistanceToNow } from 'date-fns';
import type { LureSource } from '@shared/schema';

// Source form schema
const sourceFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  url: z.string().url('Must be a valid URL'),
  logoUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  description: z.string().optional(),
  apiKey: z.string().optional(),
  apiEndpoint: z.string().optional(),
  affiliation: z.boolean().default(false),
  affiliateCode: z.string().optional(),
  scrapingFrequencyHours: z.number().int().min(1).default(12),
  parseInstructions: z.record(z.any()).optional(),
});

type SourceFormValues = z.infer<typeof sourceFormSchema>;

export default function LureSourcesPage() {
  const { user, isLoading: userLoading } = useUser();
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const { 
    sources, 
    sourcesLoading, 
    createSource, 
    updateSource, 
    deleteSource, 
    getScrapingLogs, 
    triggerScraping
  } = useLureAdmin();

  // State for the active tab
  const [activeTab, setActiveTab] = useState('sources');
  
  // State for the source form dialog
  const [isSourceDialogOpen, setIsSourceDialogOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<LureSource | null>(null);
  const [isManualScrapeInProgress, setIsManualScrapeInProgress] = useState<Record<number, boolean>>({});

  // Logs pagination
  const [logsPage, setLogsPage] = useState(1);
  const { data: logsData, isLoading: logsLoading } = getScrapingLogs(logsPage);

  // Form setup
  const form = useForm<SourceFormValues>({
    resolver: zodResolver(sourceFormSchema),
    defaultValues: {
      name: '',
      url: '',
      logoUrl: '',
      description: '',
      apiKey: '',
      apiEndpoint: '',
      affiliation: false,
      affiliateCode: '',
      scrapingFrequencyHours: 12,
      parseInstructions: {},
    },
  });

  // Reset form when editing source changes
  React.useEffect(() => {
    if (editingSource) {
      form.reset({
        name: editingSource.name,
        url: editingSource.url,
        logoUrl: editingSource.logoUrl || '',
        description: editingSource.description || '',
        apiKey: editingSource.apiKey || '',
        apiEndpoint: editingSource.apiEndpoint || '',
        affiliation: editingSource.affiliation || false,
        affiliateCode: editingSource.affiliateCode || '',
        scrapingFrequencyHours: editingSource.scrapingFrequencyHours || 12,
        parseInstructions: editingSource.parseInstructions || {},
      });
    } else {
      form.reset({
        name: '',
        url: '',
        logoUrl: '',
        description: '',
        apiKey: '',
        apiEndpoint: '',
        affiliation: false,
        affiliateCode: '',
        scrapingFrequencyHours: 12,
        parseInstructions: {},
      });
    }
  }, [editingSource, form]);

  // Check if user is admin
  if (userLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[300px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  if (!user?.isAdmin) {
    navigate('/');
    return null;
  }

  // Handle form submission
  const onSubmit = async (values: SourceFormValues) => {
    try {
      if (editingSource) {
        // Update existing source
        await updateSource({ id: editingSource.id, ...values });
        toast({
          title: 'Source Updated',
          description: `${values.name} has been updated successfully.`,
          variant: 'success',
        });
      } else {
        // Create new source
        await createSource(values);
        toast({
          title: 'Source Created',
          description: `${values.name} has been added successfully.`,
          variant: 'success',
        });
      }
      
      setIsSourceDialogOpen(false);
      setEditingSource(null);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save source',
        variant: 'destructive',
      });
    }
  };

  // Handle delete source
  const handleDeleteSource = async (source: LureSource) => {
    try {
      await deleteSource(source.id);
      toast({
        title: 'Source Deleted',
        description: `${source.name} has been removed successfully.`,
        variant: 'success',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete source',
        variant: 'destructive',
      });
    }
  };

  // Handle manual scraping
  const handleManualScrape = async (sourceId: number) => {
    try {
      setIsManualScrapeInProgress(prev => ({ ...prev, [sourceId]: true }));
      await triggerScraping(sourceId);
      // Switch to logs tab to show progress
      setActiveTab('logs');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to start scraping',
        variant: 'destructive',
      });
    } finally {
      setIsManualScrapeInProgress(prev => ({ ...prev, [sourceId]: false }));
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Price Tracking Sources</h1>
            <p className="text-muted-foreground">
              Manage sources for lure price tracking and see scraping logs
            </p>
          </div>
          <Button onClick={() => {
            setEditingSource(null);
            setIsSourceDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Source
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="sources">Sources</TabsTrigger>
            <TabsTrigger value="logs">Scraping Logs</TabsTrigger>
          </TabsList>
          
          <TabsContent value="sources" className="space-y-6">
            {sourcesLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-[60px] w-full" />
                <Skeleton className="h-[60px] w-full" />
                <Skeleton className="h-[60px] w-full" />
              </div>
            ) : sources && sources.length > 0 ? (
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>URL</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Scraped</TableHead>
                        <TableHead>Frequency</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sources.map((source) => (
                        <TableRow key={source.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-md overflow-hidden bg-muted flex-shrink-0">
                                {source.logoUrl ? (
                                  <img 
                                    src={source.logoUrl} 
                                    alt={source.name} 
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center">
                                    <span className="text-sm">{source.name[0]}</span>
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="font-medium">{source.name}</div>
                                {source.description && (
                                  <div className="text-xs text-muted-foreground truncate max-w-[250px]">
                                    {source.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <a 
                              href={source.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              {source.url.replace(/^https?:\/\//, '').split('/')[0]}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </TableCell>
                          <TableCell>
                            {source.isActive ? (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                Inactive
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {source.lastScrapedAt ? (
                              <span className="text-muted-foreground">
                                {formatDistanceToNow(new Date(source.lastScrapedAt), { addSuffix: true })}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Never</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span>{source.scrapingFrequencyHours || 12} hours</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setEditingSource(source);
                                  setIsSourceDialogOpen(true);
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => handleManualScrape(source.id)}
                                disabled={isManualScrapeInProgress[source.id]}
                              >
                                {isManualScrapeInProgress[source.id] ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="h-4 w-4" />
                                )}
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="outline" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => updateSource({ 
                                      id: source.id, 
                                      isActive: !source.isActive 
                                    })}
                                  >
                                    {source.isActive ? (
                                      <>
                                        <EyeOff className="h-4 w-4 mr-2" />
                                        Deactivate
                                      </>
                                    ) : (
                                      <>
                                        <Eye className="h-4 w-4 mr-2" />
                                        Activate
                                      </>
                                    )}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    className="text-destructive"
                                    onClick={() => {
                                      if (confirm(`Are you sure you want to delete ${source.name}?`)) {
                                        handleDeleteSource(source);
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6 flex flex-col items-center justify-center text-center">
                  <Database className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">No Sources Added</h3>
                  <p className="text-muted-foreground max-w-md mt-2 mb-4">
                    Add sources to track lure prices from different retailers. Sources determine where
                    the system will look for prices during automated scraping.
                  </p>
                  <Button onClick={() => {
                    setEditingSource(null);
                    setIsSourceDialogOpen(true);
                  }}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Source
                  </Button>
                </CardContent>
              </Card>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>How It Works</CardTitle>
                  <CardDescription>
                    Understanding the price tracking system
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-semibold">Automated Scraping</h3>
                    <p className="text-sm text-muted-foreground">
                      The system automatically scrapes prices from all active sources based on their configured frequency. 
                      You can also trigger a manual scrape for any source.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold">Web vs. API Sources</h3>
                    <p className="text-sm text-muted-foreground">
                      Sources can be scraped either via web scraping (default) or through API integration if the source
                      provides an API endpoint and key.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold">Price Alerts</h3>
                    <p className="text-sm text-muted-foreground">
                      When prices drop below a user's target price, the system automatically sends notifications through
                      their preferred channels (email, SMS, or push).
                    </p>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Scraping Stats</CardTitle>
                  <CardDescription>
                    Overview of price tracking activity
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-primary/10 rounded-lg p-4">
                      <div className="text-sm text-muted-foreground">Active Sources</div>
                      <div className="text-2xl font-bold mt-1">
                        {sources?.filter(s => s.isActive).length || 0}
                      </div>
                    </div>
                    <div className="bg-muted rounded-lg p-4">
                      <div className="text-sm text-muted-foreground">Total Sources</div>
                      <div className="text-2xl font-bold mt-1">
                        {sources?.length || 0}
                      </div>
                    </div>
                    <div className="bg-muted rounded-lg p-4">
                      <div className="text-sm text-muted-foreground">Scraping Jobs</div>
                      <div className="text-2xl font-bold mt-1">
                        {logsData?.pagination?.totalItems || '...'}
                      </div>
                    </div>
                    <div className="bg-muted rounded-lg p-4">
                      <div className="text-sm text-muted-foreground">Success Rate</div>
                      <div className="text-2xl font-bold mt-1">
                        {logsData?.logs ? (
                          `${Math.round(
                            (logsData.logs.filter(log => log.status === 'completed').length / 
                            logsData.logs.length) * 100
                          )}%`
                        ) : '...'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="logs" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Scraping Logs</CardTitle>
                <CardDescription>
                  History of price scraping activities
                </CardDescription>
              </CardHeader>
              <CardContent>
                {logsLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-[40px] w-full" />
                    <Skeleton className="h-[40px] w-full" />
                    <Skeleton className="h-[40px] w-full" />
                  </div>
                ) : logsData?.logs && logsData.logs.length > 0 ? (
                  <div className="space-y-6">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Source</TableHead>
                          <TableHead>Started</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Items Processed</TableHead>
                          <TableHead>Prices Updated</TableHead>
                          <TableHead>Duration</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logsData.logs.map((log) => {
                          const duration = log.endTime ? 
                            new Date(log.endTime).getTime() - new Date(log.startTime).getTime() : 
                            null;
                            
                          return (
                            <TableRow key={log.id}>
                              <TableCell>
                                <div className="font-medium">{log.sourceName}</div>
                              </TableCell>
                              <TableCell>
                                <span className="text-sm">
                                  {formatDistanceToNow(new Date(log.startTime), { addSuffix: true })}
                                </span>
                              </TableCell>
                              <TableCell>
                                {log.status === 'completed' ? (
                                  <Badge className="bg-green-50 text-green-700 border-green-200">
                                    Completed
                                  </Badge>
                                ) : log.status === 'failed' ? (
                                  <Badge className="bg-red-50 text-red-700 border-red-200">
                                    Failed
                                  </Badge>
                                ) : (
                                  <Badge className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                    In Progress
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                <span>{log.luresScraped}</span>
                              </TableCell>
                              <TableCell>
                                <span>{log.pricesUpdated}</span>
                              </TableCell>
                              <TableCell>
                                {duration ? (
                                  <span>{Math.round(duration / 1000)}s</span>
                                ) : (
                                  <span className="text-muted-foreground">In progress</span>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                    
                    {/* Pagination */}
                    {logsData.pagination && logsData.pagination.totalPages > 1 && (
                      <div className="flex justify-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLogsPage(Math.max(1, logsPage - 1))}
                          disabled={logsPage === 1}
                        >
                          Previous
                        </Button>
                        <div className="flex items-center mx-4">
                          <span className="text-sm text-muted-foreground">
                            Page {logsPage} of {logsData.pagination.totalPages}
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLogsPage(Math.min(logsData.pagination.totalPages, logsPage + 1))}
                          disabled={logsPage === logsData.pagination.totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12 space-y-4">
                    <Database className="h-12 w-12 text-muted-foreground mx-auto" />
                    <div>
                      <h3 className="text-lg font-medium">No Scraping Logs</h3>
                      <p className="text-muted-foreground mt-1">
                        No price scraping activities have been recorded yet
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Source Form Dialog */}
      <Dialog open={isSourceDialogOpen} onOpenChange={setIsSourceDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingSource ? 'Edit Source' : 'Add New Source'}</DialogTitle>
            <DialogDescription>
              {editingSource 
                ? `Update details for ${editingSource.name}` 
                : 'Add a new source for tracking lure prices'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Bass Pro Shops" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://www.basspro.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logo URL (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/logo.png" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="scrapingFrequencyHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Scraping Frequency (Hours)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Brief description of the source"
                        rows={2}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="affiliation">
                  <AccordionTrigger>Affiliate Settings</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      <FormField
                        control={form.control}
                        name="affiliation"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                            <div className="space-y-0.5">
                              <FormLabel>Enable Affiliation</FormLabel>
                              <FormDescription>
                                Use affiliate links when displaying products from this source
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="affiliateCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Affiliate Code/Parameter</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="ref=ourcasts" 
                                {...field} 
                                disabled={!form.watch('affiliation')}
                              />
                            </FormControl>
                            <FormDescription>
                              Code to append to URLs for affiliate tracking
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="api">
                  <AccordionTrigger>API Integration (Optional)</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      <div className="rounded-md bg-muted p-4">
                        <div className="flex">
                          <AlertCircle className="h-5 w-5 text-blue-500 mr-2" />
                          <div className="space-y-2">
                            <p className="text-sm font-medium">
                              If the source provides an API, fill in these details.
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Otherwise, web scraping will be used to collect price data.
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <FormField
                        control={form.control}
                        name="apiEndpoint"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>API Endpoint</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="https://api.example.com/products?query={name}" 
                                {...field} 
                              />
                            </FormControl>
                            <FormDescription>
                              Use {'{name}'}, {'{brand}'}, and {'{category}'} as placeholders
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="apiKey"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>API Key</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Your API key" 
                                type="password"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="scraping">
                  <AccordionTrigger>Scraping Instructions (Advanced)</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      <div className="rounded-md bg-muted p-4">
                        <div className="flex">
                          <Code className="h-5 w-5 text-blue-500 mr-2" />
                          <div className="space-y-2">
                            <p className="text-sm font-medium">
                              Custom scraping instructions for extracting price data.
                            </p>
                            <p className="text-sm text-muted-foreground">
                              For advanced users. These settings help the system locate price information on web pages.
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="priceSelector">CSS Selector for Price</Label>
                          <Input 
                            id="priceSelector" 
                            placeholder=".product-price, .price, .amount"
                            value={form.watch('parseInstructions')?.priceSelector || ''}
                            onChange={(e) => {
                              const current = form.watch('parseInstructions') || {};
                              form.setValue('parseInstructions', {
                                ...current,
                                priceSelector: e.target.value
                              });
                            }}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            CSS selector to find price elements on the page
                          </p>
                        </div>
                        
                        <div>
                          <Label htmlFor="urlSelector">CSS Selector for URL</Label>
                          <Input 
                            id="urlSelector" 
                            placeholder=".product-link, .item a, .title a"
                            value={form.watch('parseInstructions')?.urlSelector || ''}
                            onChange={(e) => {
                              const current = form.watch('parseInstructions') || {};
                              form.setValue('parseInstructions', {
                                ...current,
                                urlSelector: e.target.value
                              });
                            }}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            CSS selector to find product URL elements
                          </p>
                        </div>
                        
                        <div>
                          <Label htmlFor="inStockSelector">CSS Selector for Stock Status</Label>
                          <Input 
                            id="inStockSelector" 
                            placeholder=".stock-status, .availability, .inventory"
                            value={form.watch('parseInstructions')?.inStockSelector || ''}
                            onChange={(e) => {
                              const current = form.watch('parseInstructions') || {};
                              form.setValue('parseInstructions', {
                                ...current,
                                inStockSelector: e.target.value
                              });
                            }}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            CSS selector to determine if product is in stock (optional)
                          </p>
                        </div>
                        
                        <div>
                          <Label htmlFor="apiPaths">API Response Paths</Label>
                          <div className="space-y-2">
                            <Input 
                              id="pricePath" 
                              placeholder="Price path (e.g., data.products[0].price)"
                              value={form.watch('parseInstructions')?.pricePath || ''}
                              onChange={(e) => {
                                const current = form.watch('parseInstructions') || {};
                                form.setValue('parseInstructions', {
                                  ...current,
                                  pricePath: e.target.value
                                });
                              }}
                            />
                            <Input 
                              id="urlPath" 
                              placeholder="URL path (e.g., data.products[0].url)"
                              value={form.watch('parseInstructions')?.urlPath || ''}
                              onChange={(e) => {
                                const current = form.watch('parseInstructions') || {};
                                form.setValue('parseInstructions', {
                                  ...current,
                                  urlPath: e.target.value
                                });
                              }}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            JSON paths for extracting data from API responses
                          </p>
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsSourceDialogOpen(false);
                    setEditingSource(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingSource ? 'Update Source' : 'Add Source'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}