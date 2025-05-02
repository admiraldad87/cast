import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { ChevronLeft, Save, Eye, Settings, Plus, Trash } from 'lucide-react';
import AdminLayout from '@/components/layouts/AdminLayout';
import { BlockSelector } from '@/components/cms/BlockSelector';
import { BlockControls } from '@/components/cms/BlockControls';
import { BlockRenderer } from '@/components/cms/BlockRenderer';
import { BlockType, ContentBlock, PageData, PagePermissions } from '@/components/cms/types';
import { apiRequest, queryClient } from '@/lib/queryClient';

const pageFormSchema = z.object({
  title: z.string().min(1, { message: 'Title is required' }),
  slug: z.string().min(1, { message: 'Slug is required' })
    .regex(/^[a-z0-9-]+$/, { 
      message: 'Slug can only contain lowercase letters, numbers, and hyphens' 
    }),
  description: z.string().optional(),
  isActive: z.boolean().default(false),
  permissions: z.object({
    adminAccess: z.boolean().default(false),
    creatorAccess: z.boolean().default(false),
    userAccess: z.boolean().default(false),
    guestAccess: z.boolean().default(true),
  }),
  metadata: z.object({
    seo: z.object({
      title: z.string().optional(),
      description: z.string().optional(),
      ogImage: z.string().optional(),
      keywords: z.string().optional(),
    }),
    publishDate: z.string().optional(),
    expiryDate: z.string().optional(),
  }).optional(),
});

type PageFormValues = z.infer<typeof pageFormSchema>;

export default function NewPageAdmin() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('content');
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);
  
  // Initialize form
  const form = useForm<PageFormValues>({
    resolver: zodResolver(pageFormSchema),
    defaultValues: {
      title: '',
      slug: '',
      description: '',
      isActive: false,
      permissions: {
        adminAccess: false,
        creatorAccess: false,
        userAccess: false,
        guestAccess: true,
      },
      metadata: {
        seo: {
          title: '',
          description: '',
          ogImage: '',
          keywords: '',
        },
        publishDate: '',
        expiryDate: '',
      },
    },
  });
  
  // Create page mutation
  const createMutation = useMutation({
    mutationFn: async (data: PageData) => {
      const response = await apiRequest('POST', '/api/cms', data);
      if (!response.ok) {
        throw new Error('Failed to create page');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Page created',
        description: 'The page has been created successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/cms'] });
      setLocation('/admin/pages');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create page',
        variant: 'destructive',
      });
    },
  });
  
  // Create new block of a specific type
  const handleAddBlock = (type: BlockType) => {
    let newBlock: ContentBlock;
    
    switch (type) {
      case BlockType.HEADING:
        newBlock = {
          id: uuidv4(),
          type: BlockType.HEADING,
          content: 'New Heading',
          level: 2,
        };
        break;
      case BlockType.PARAGRAPH:
        newBlock = {
          id: uuidv4(),
          type: BlockType.PARAGRAPH,
          content: 'Enter your text here...',
        };
        break;
      case BlockType.IMAGE:
        newBlock = {
          id: uuidv4(),
          type: BlockType.IMAGE,
          url: 'https://placehold.co/600x400?text=Image',
          alt: 'Description of the image',
        };
        break;
      case BlockType.BUTTON:
        newBlock = {
          id: uuidv4(),
          type: BlockType.BUTTON,
          label: 'Click Me',
          url: '#',
          variant: 'default',
          size: 'default',
        };
        break;
      case BlockType.DIVIDER:
        newBlock = {
          id: uuidv4(),
          type: BlockType.DIVIDER,
        };
        break;
      case BlockType.LIST:
        newBlock = {
          id: uuidv4(),
          type: BlockType.LIST,
          items: ['Item 1', 'Item 2', 'Item 3'],
          listType: 'unordered',
        };
        break;
      case BlockType.COLUMNS:
        newBlock = {
          id: uuidv4(),
          type: BlockType.COLUMNS,
          columns: [
            [
              {
                id: uuidv4(),
                type: BlockType.PARAGRAPH,
                content: 'Column 1 content...',
              },
            ],
            [
              {
                id: uuidv4(),
                type: BlockType.PARAGRAPH,
                content: 'Column 2 content...',
              },
            ],
          ],
          gap: 'md',
        };
        break;
      case BlockType.CODE:
        newBlock = {
          id: uuidv4(),
          type: BlockType.CODE,
          code: '// Add your code here\nconsole.log("Hello World");',
          language: 'javascript',
          showLineNumbers: true,
        };
        break;
      case BlockType.QUOTE:
        newBlock = {
          id: uuidv4(),
          type: BlockType.QUOTE,
          quote: 'The greatest glory in living lies not in never falling, but in rising every time we fall.',
          citation: 'Nelson Mandela',
        };
        break;
      case BlockType.SPACER:
        newBlock = {
          id: uuidv4(),
          type: BlockType.SPACER,
          height: 48,
        };
        break;
      case BlockType.HTML:
        newBlock = {
          id: uuidv4(),
          type: BlockType.HTML,
          html: '<div style="padding: 20px; background: #f0f0f0; border-radius: 8px;"><p>Custom HTML content goes here...</p></div>',
        };
        break;
      case BlockType.EMBED:
        newBlock = {
          id: uuidv4(),
          type: BlockType.EMBED,
          embedCode: '<iframe width="560" height="315" src="https://www.youtube.com/embed/dQw4w9WgXcQ" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>',
          aspectRatio: '16/9',
        };
        break;
      default:
        return;
    }
    
    setBlocks([...blocks, newBlock]);
  };
  
  // Block manipulation functions
  const handleMoveBlockUp = (id: string) => {
    const index = blocks.findIndex(block => block.id === id);
    if (index <= 0) return;
    
    const newBlocks = [...blocks];
    [newBlocks[index - 1], newBlocks[index]] = [newBlocks[index], newBlocks[index - 1]];
    setBlocks(newBlocks);
  };
  
  const handleMoveBlockDown = (id: string) => {
    const index = blocks.findIndex(block => block.id === id);
    if (index === -1 || index >= blocks.length - 1) return;
    
    const newBlocks = [...blocks];
    [newBlocks[index], newBlocks[index + 1]] = [newBlocks[index + 1], newBlocks[index]];
    setBlocks(newBlocks);
  };
  
  const handleDeleteBlock = (id: string) => {
    setBlocks(blocks.filter(block => block.id !== id));
  };
  
  const handleDuplicateBlock = (id: string) => {
    const blockToDuplicate = blocks.find(block => block.id === id);
    if (!blockToDuplicate) return;
    
    // Create a deep copy and assign a new ID
    const duplicatedBlock = JSON.parse(JSON.stringify(blockToDuplicate));
    duplicatedBlock.id = uuidv4();
    
    // Insert after the original block
    const index = blocks.findIndex(block => block.id === id);
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, duplicatedBlock);
    setBlocks(newBlocks);
  };
  
  // Form submission
  const onSubmit = (data: PageFormValues) => {
    // Clean up form data
    const pageData: PageData = {
      ...data,
      blocks,
    };
    
    // Remove empty fields
    if (!pageData.description) delete pageData.description;
    if (!pageData.metadata?.seo?.title) delete pageData.metadata?.seo?.title;
    if (!pageData.metadata?.seo?.description) delete pageData.metadata?.seo?.description;
    if (!pageData.metadata?.seo?.ogImage) delete pageData.metadata?.seo?.ogImage;
    if (!pageData.metadata?.seo?.keywords) delete pageData.metadata?.seo?.keywords;
    if (!pageData.metadata?.publishDate) delete pageData.metadata?.publishDate;
    if (!pageData.metadata?.expiryDate) delete pageData.metadata?.expiryDate;
    
    createMutation.mutate(pageData);
  };
  
  // Generate slug from title
  const generateSlug = () => {
    const title = form.getValues('title');
    if (!title) return;
    
    const slug = title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-'); // Remove consecutive hyphens
    
    form.setValue('slug', slug, { shouldValidate: true });
  };
  
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/admin/pages')}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-3xl font-bold">Create New Page</h1>
          </div>
          <div className="flex space-x-2">
            <Button 
              variant="secondary" 
              onClick={() => {
                const slug = form.getValues('slug');
                if (slug) window.open(`/page/${slug}`, '_blank');
              }}
              disabled={!form.getValues('slug')}
            >
              <Eye className="mr-2 h-4 w-4" />
              Preview
            </Button>
            <Button 
              onClick={form.handleSubmit(onSubmit)}
              disabled={createMutation.isPending}
            >
              <Save className="mr-2 h-4 w-4" />
              {createMutation.isPending ? 'Saving...' : 'Save Page'}
            </Button>
          </div>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Main content column */}
              <div className="md:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Page Details</CardTitle>
                    <CardDescription>
                      Enter the basic information about your page.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter page title" 
                              {...field}
                              onBlur={() => {
                                if (!form.getValues('slug')) {
                                  generateSlug();
                                }
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex space-x-2">
                      <FormField
                        control={form.control}
                        name="slug"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel>Slug</FormLabel>
                            <div className="flex">
                              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
                                /page/
                              </span>
                              <FormControl>
                                <Input 
                                  className="rounded-l-none" 
                                  placeholder="page-slug" 
                                  {...field}
                                />
                              </FormControl>
                            </div>
                            <FormDescription>
                              The URL-friendly version of the title.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex items-end">
                        <Button 
                          type="button" 
                          variant="secondary" 
                          className="mb-6" 
                          onClick={generateSlug}
                        >
                          Generate
                        </Button>
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter a brief description of the page" 
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Optional. Will be used for SEO if no specific meta description is provided.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Page Content</CardTitle>
                      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-[400px]">
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger value="content">
                            <div className="flex items-center">
                              <Eye className="mr-2 h-4 w-4" />
                              Preview
                            </div>
                          </TabsTrigger>
                          <TabsTrigger value="settings">
                            <div className="flex items-center">
                              <Settings className="mr-2 h-4 w-4" />
                              Settings
                            </div>
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                    <CardDescription>
                      Build your page by adding and arranging content blocks.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <TabsContent value="content" className="mt-0">
                      <div className="space-y-6">
                        {blocks.length > 0 ? (
                          <div className="space-y-6">
                            {blocks.map((block, index) => (
                              <div key={block.id} className="relative group border rounded-md p-4">
                                <BlockControls
                                  block={block}
                                  index={index}
                                  isFirst={index === 0}
                                  isLast={index === blocks.length - 1}
                                  onMoveUp={handleMoveBlockUp}
                                  onMoveDown={handleMoveBlockDown}
                                  onDelete={handleDeleteBlock}
                                  onDuplicate={handleDuplicateBlock}
                                />
                                <BlockRenderer block={block} />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-12 border-2 border-dashed rounded-md">
                            <div className="mx-auto w-16 h-16 flex items-center justify-center rounded-full bg-muted">
                              <Plus className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <h3 className="mt-4 text-lg font-medium">No content blocks yet</h3>
                            <p className="mt-2 text-sm text-muted-foreground">
                              Get started by adding your first content block below.
                            </p>
                          </div>
                        )}
                        
                        <BlockSelector onSelect={handleAddBlock} />
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="settings" className="mt-0">
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-lg font-medium">Page Permissions</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Control who can access this page.
                          </p>
                          <div className="space-y-3">
                            <FormField
                              control={form.control}
                              name="permissions.adminAccess"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2">
                                  <FormControl>
                                    <Checkbox 
                                      checked={field.value} 
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div>
                                    <FormLabel className="font-normal">Administrators</FormLabel>
                                    <FormDescription className="text-xs">
                                      Site administrators
                                    </FormDescription>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="permissions.creatorAccess"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2">
                                  <FormControl>
                                    <Checkbox 
                                      checked={field.value} 
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div>
                                    <FormLabel className="font-normal">Creators</FormLabel>
                                    <FormDescription className="text-xs">
                                      Users with creator profiles
                                    </FormDescription>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="permissions.userAccess"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2">
                                  <FormControl>
                                    <Checkbox 
                                      checked={field.value} 
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div>
                                    <FormLabel className="font-normal">Registered Users</FormLabel>
                                    <FormDescription className="text-xs">
                                      Any registered and logged-in user
                                    </FormDescription>
                                  </div>
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="permissions.guestAccess"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2">
                                  <FormControl>
                                    <Checkbox 
                                      checked={field.value} 
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <div>
                                    <FormLabel className="font-normal">Public</FormLabel>
                                    <FormDescription className="text-xs">
                                      Anyone can access this page
                                    </FormDescription>
                                  </div>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                        
                        <Separator />
                        
                        <div>
                          <h3 className="text-lg font-medium">SEO Settings</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Customize how this page appears in search engines.
                          </p>
                          <div className="space-y-3">
                            <FormField
                              control={form.control}
                              name="metadata.seo.title"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Meta Title</FormLabel>
                                  <FormControl>
                                    <Input 
                                      placeholder="Enter meta title (defaults to page title)" 
                                      {...field}
                                      value={field.value || ''}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    The title that appears in search engine results.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="metadata.seo.description"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Meta Description</FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      placeholder="Enter meta description (defaults to page description)" 
                                      {...field}
                                      value={field.value || ''}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    A brief summary of the page content for search engines.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="metadata.seo.keywords"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Keywords</FormLabel>
                                  <FormControl>
                                    <Input 
                                      placeholder="Enter keywords, separated by commas" 
                                      {...field}
                                      value={field.value || ''}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Keywords related to this page content.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="metadata.seo.ogImage"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Social Media Image URL</FormLabel>
                                  <FormControl>
                                    <Input 
                                      placeholder="https://example.com/image.jpg" 
                                      {...field}
                                      value={field.value || ''}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Image to display when sharing this page on social media.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                        
                        <Separator />
                        
                        <div>
                          <h3 className="text-lg font-medium">Publishing Settings</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Configure when this page is available.
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="metadata.publishDate"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Publish Date</FormLabel>
                                  <FormControl>
                                    <Input 
                                      type="datetime-local" 
                                      {...field}
                                      value={field.value || ''}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    When this page should become visible.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="metadata.expiryDate"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Expiry Date</FormLabel>
                                  <FormControl>
                                    <Input 
                                      type="datetime-local" 
                                      {...field}
                                      value={field.value || ''}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    When this page should no longer be visible.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </CardContent>
                </Card>
              </div>
              
              {/* Sidebar */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Publishing</CardTitle>
                    <CardDescription>
                      Control the visibility of your page.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">
                              {field.value ? 'Published' : 'Draft'}
                            </FormLabel>
                            <FormDescription>
                              {field.value 
                                ? 'This page is visible to visitors.' 
                                : 'This page is only visible to administrators.'}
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
                  </CardContent>
                  <CardFooter>
                    <Button 
                      onClick={form.handleSubmit(onSubmit)} 
                      className="w-full"
                      disabled={createMutation.isPending}
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {createMutation.isPending ? 'Saving...' : 'Save Page'}
                    </Button>
                  </CardFooter>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Block Count</CardTitle>
                    <CardDescription>
                      Content breakdown
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Object.values(BlockType).map(type => {
                        const count = blocks.filter(block => block.type === type).length;
                        if (count === 0) return null;
                        
                        return (
                          <div key={type} className="flex justify-between items-center">
                            <span className="text-sm capitalize">{type}</span>
                            <span className="text-sm font-medium">{count}</span>
                          </div>
                        );
                      })}
                      
                      {blocks.length === 0 && (
                        <div className="text-sm text-muted-foreground text-center py-4">
                          No blocks added yet
                        </div>
                      )}
                      
                      {blocks.length > 0 && (
                        <div className="flex justify-between items-center pt-2 border-t mt-2">
                          <span className="text-sm font-medium">Total</span>
                          <span className="text-sm font-medium">{blocks.length}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
                
                {blocks.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Actions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        variant="destructive" 
                        className="w-full" 
                        onClick={() => {
                          if (window.confirm('Are you sure you want to clear all blocks? This cannot be undone.')) {
                            setBlocks([]);
                          }
                        }}
                      >
                        <Trash className="mr-2 h-4 w-4" />
                        Clear All Blocks
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </form>
        </Form>
      </div>
    </AdminLayout>
  );
}