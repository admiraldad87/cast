import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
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
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, Save } from 'lucide-react';
import AdminLayout from '@/components/layouts/AdminLayout';
import BlockEditor from '@/components/cms/BlockEditor';
import { ContentBlock } from '@/components/cms/types';
import { apiRequest, queryClient } from '@/lib/queryClient';

// Define schema for page form
const pageFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  slug: z.string().min(1, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
    .refine(value => !value.startsWith('-') && !value.endsWith('-'), {
      message: 'Slug cannot start or end with a hyphen',
    }),
  description: z.string().optional(),
  isActive: z.boolean().default(false),
  adminAccess: z.boolean().default(true),
  creatorAccess: z.boolean().default(false),
  userAccess: z.boolean().default(false),
  guestAccess: z.boolean().default(false),
});

type PageFormValues = z.infer<typeof pageFormSchema>;

export default function NewPageAdmin() {
  const [, setLocation] = useLocation();
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);
  
  // Setup form
  const form = useForm<PageFormValues>({
    resolver: zodResolver(pageFormSchema),
    defaultValues: {
      title: '',
      slug: '',
      description: '',
      isActive: false,
      adminAccess: true,
      creatorAccess: false,
      userAccess: false,
      guestAccess: false,
    },
  });

  // Generate slug from title
  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')  // Remove special characters
      .replace(/[\s_-]+/g, '-')   // Replace spaces and underscore with hyphen
      .replace(/^-+|-+$/g, '');   // Remove leading/trailing hyphen
  };

  // Update slug when title changes
  React.useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === 'title') {
        const title = value.title as string;
        // Only auto-generate the slug if the user hasn't manually edited it
        if (!form.getValues('slug')) {
          form.setValue('slug', generateSlug(title));
        }
      }
    });
    
    return () => subscription.unsubscribe();
  }, [form]);

  // Create page mutation
  const createPageMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/cms', data);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create page');
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Page created',
        description: 'The page has been created successfully.',
      });
      
      // Invalidate queries related to CMS
      queryClient.invalidateQueries({ queryKey: ['/api/cms'] });
      
      // Redirect to pages list
      setLocation('/admin/pages');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create page. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Form submit handler
  const onSubmit = (data: PageFormValues) => {
    if (blocks.length === 0) {
      toast({
        title: 'No content',
        description: 'Please add at least one content block to your page.',
        variant: 'destructive',
      });
      return;
    }
    
    const pageData = {
      ...data,
      pageBlocks: blocks,
      permissions: {
        adminAccess: data.adminAccess,
        creatorAccess: data.creatorAccess,
        userAccess: data.userAccess,
        guestAccess: data.guestAccess,
      },
    };
    
    // Remove the individual permission fields from the root object
    delete pageData.adminAccess;
    delete pageData.creatorAccess;
    delete pageData.userAccess;
    delete pageData.guestAccess;
    
    createPageMutation.mutate(pageData);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setLocation('/admin/pages')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Pages
          </Button>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Page</CardTitle>
                  <CardDescription>
                    Create a new page for your website with custom content blocks.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="content" className="w-full">
                    <TabsList className="mb-6">
                      <TabsTrigger value="content">Content</TabsTrigger>
                      <TabsTrigger value="settings">Settings</TabsTrigger>
                    </TabsList>
                    
                    {/* Content Tab */}
                    <TabsContent value="content" className="space-y-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="title"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Page Title</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter page title" {...field} />
                              </FormControl>
                              <FormDescription>
                                The title of your page as it will appear to users.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="slug"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Page Slug</FormLabel>
                              <FormControl>
                                <Input placeholder="enter-page-slug" {...field} />
                              </FormControl>
                              <FormDescription>
                                The URL-friendly version of the page title.
                              </FormDescription>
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
                                placeholder="Enter a brief description of this page" 
                                {...field} 
                                rows={3}
                              />
                            </FormControl>
                            <FormDescription>
                              A short description for SEO and admin reference.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <Separator />
                      
                      <div>
                        <h3 className="font-medium mb-4">Page Content</h3>
                        <BlockEditor 
                          value={blocks} 
                          onChange={setBlocks} 
                        />
                      </div>
                    </TabsContent>
                    
                    {/* Settings Tab */}
                    <TabsContent value="settings" className="space-y-6">
                      <div>
                        <h3 className="font-medium mb-4">Page Visibility</h3>
                        <FormField
                          control={form.control}
                          name="isActive"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">
                                  Page Active
                                </FormLabel>
                                <FormDescription>
                                  Set whether this page is active and publicly accessible.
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
                      </div>
                      
                      <div>
                        <h3 className="font-medium mb-4">Access Permissions</h3>
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="adminAccess"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">
                                    Admin Access
                                  </FormLabel>
                                  <FormDescription>
                                    Administrators can access this page.
                                  </FormDescription>
                                </div>
                                <FormControl>
                                  <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    disabled={true} // Admins should always have access
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="creatorAccess"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">
                                    Creator Access
                                  </FormLabel>
                                  <FormDescription>
                                    Creators can access this page.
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
                            name="userAccess"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">
                                    User Access
                                  </FormLabel>
                                  <FormDescription>
                                    Registered users can access this page.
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
                            name="guestAccess"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                <div className="space-y-0.5">
                                  <FormLabel className="text-base">
                                    Public Access
                                  </FormLabel>
                                  <FormDescription>
                                    Everyone can access this page without logging in.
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
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setLocation('/admin/pages')}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createPageMutation.isPending}
                  >
                    {createPageMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Create Page
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </form>
        </Form>
      </div>
    </AdminLayout>
  );
}