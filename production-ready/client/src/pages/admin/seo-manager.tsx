import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import AdminLayout from '@/components/admin/layout';
import { PageTitle } from '@/components/layout/page-title';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Plus, Edit, Trash2, Save, Eye } from 'lucide-react';

// Create form validation schema
const formSchema = z.object({
  route: z.string().min(1, 'Route is required'),
  title: z.string().min(1, 'Title is required'),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().optional(),
  twitterTitle: z.string().optional(),
  twitterDescription: z.string().optional(),
  twitterImage: z.string().optional(),
  canonicalUrl: z.string().optional(),
  isActive: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

export default function SEOManager() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any>(null);
  const pageSize = 10;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch SEO settings data
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/seo', page],
    // Using the default queryFn
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const response = await fetch('/api/seo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to create SEO settings: ${response.statusText}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/seo'] });
      setIsCreating(false);
      toast({
        title: 'Success',
        description: 'SEO settings created successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create SEO settings',
        variant: 'destructive',
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (values: FormValues & { id: number }) => {
      const { id, ...formData } = values;
      
      // Log what we're sending for debugging
      console.log('Updating SEO settings with data:', formData);
      
      const response = await fetch(`/api/seo/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('SEO Update Error:', errorData);
        throw new Error(`Failed to update SEO settings: ${response.statusText}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/seo'] });
      setEditingItem(null);
      toast({
        title: 'Success',
        description: 'SEO settings updated successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update SEO settings',
        variant: 'destructive',
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/seo/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete SEO settings: ${response.statusText}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/seo'] });
      setDeleteDialogOpen(false);
      setItemToDelete(null);
      toast({
        title: 'Success',
        description: 'SEO settings deleted successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete SEO settings',
        variant: 'destructive',
      });
    },
  });

  // Form for creating/editing SEO settings
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: editingItem || {
      route: '',
      title: '',
      metaDescription: '',
      metaKeywords: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
      twitterTitle: '',
      twitterDescription: '',
      twitterImage: '',
      canonicalUrl: '',
      isActive: true,
    },
  });

  // Reset form when editing item changes
  React.useEffect(() => {
    if (editingItem) {
      form.reset(editingItem);
    } else {
      form.reset({
        route: '',
        title: '',
        metaDescription: '',
        metaKeywords: '',
        ogTitle: '',
        ogDescription: '',
        ogImage: '',
        twitterTitle: '',
        twitterDescription: '',
        twitterImage: '',
        canonicalUrl: '',
        isActive: true,
      });
    }
  }, [editingItem, form]);

  // Form submission handler
  const onSubmit = (values: FormValues) => {
    if (editingItem) {
      updateMutation.mutate({ ...values, id: editingItem.id });
    } else {
      createMutation.mutate(values);
    }
  };

  // Handle delete
  const handleDelete = (item: any) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  // Confirm delete
  const confirmDelete = () => {
    if (itemToDelete) {
      deleteMutation.mutate(itemToDelete.id);
    }
  };

  // Handle edit
  const handleEdit = (item: any) => {
    setEditingItem(item);
    setIsCreating(true);
  };

  // Calculate total pages
  const totalPages = data ? Math.ceil(data.length / pageSize) : 0;

  // Paginated data
  const paginatedData = data ? data.slice((page - 1) * pageSize, page * pageSize) : [];

  return (
    <AdminLayout>
      <PageTitle
        title="SEO Manager"
        description="Manage SEO settings for different pages"
      >
        <Button onClick={() => {
          setEditingItem(null);
          setIsCreating(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Add SEO Settings
        </Button>
      </PageTitle>

      {isLoading ? (
        <div className="flex justify-center items-center my-8">Loading...</div>
      ) : error ? (
        <div className="text-red-500">Error loading SEO settings</div>
      ) : (
        <>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Page SEO Settings</CardTitle>
              <CardDescription>
                Manage meta tags, titles, and other SEO settings for each page of your site
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Route</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center">
                        No SEO settings found. Create one to get started.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedData.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.route}</TableCell>
                        <TableCell>{item.title}</TableCell>
                        <TableCell>
                          <Switch
                            checked={item.isActive}
                            disabled
                          />
                        </TableCell>
                        <TableCell>
                          {new Date(item.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(item)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-500 hover:bg-red-50"
                              onClick={() => handleDelete(item)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="mt-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setPage(p => Math.max(1, p - 1))}
                          disabled={page === 1}
                        />
                      </PaginationItem>
                      {Array.from({ length: totalPages }).map((_, i) => (
                        <PaginationItem key={i}>
                          <PaginationLink
                            isActive={page === i + 1}
                            onClick={() => setPage(i + 1)}
                          >
                            {i + 1}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                          disabled={page === totalPages}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Create/Edit Form Dialog */}
          {isCreating && (
            <Dialog open={isCreating} onOpenChange={setIsCreating}>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? 'Edit SEO Settings' : 'Create SEO Settings'}
                  </DialogTitle>
                  <DialogDescription>
                    {editingItem
                      ? `Editing SEO settings for route: ${editingItem.route}`
                      : 'Add SEO settings for a new page route'}
                  </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="route"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Route Path*</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="/route/path"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Route path including leading slash (e.g., /creators)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Page Title*</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Page Title"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Title that appears in browser tab and search results
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="metaDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Meta Description</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Brief description of the page content"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Description that appears in search results (150-160 characters)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="metaKeywords"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Meta Keywords</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="keyword1, keyword2, keyword3"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Comma-separated keywords (less important these days)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="border-t pt-4">
                      <h3 className="text-lg font-medium mb-2">Open Graph Tags (Social Sharing)</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="ogTitle"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>OG Title</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Title for social sharing"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="ogDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>OG Description</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Description for social sharing"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="ogImage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>OG Image URL</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="https://example.com/image.jpg"
                                  {...field}
                                />
                              </FormControl>
                              <FormDescription>
                                Image URL for social sharing (1200×630 pixels recommended)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h3 className="text-lg font-medium mb-2">Twitter Card Tags</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="twitterTitle"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Twitter Title</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Title for Twitter card"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="twitterDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Twitter Description</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Description for Twitter card"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="twitterImage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Twitter Image URL</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="https://example.com/image.jpg"
                                  {...field}
                                />
                              </FormControl>
                              <FormDescription>
                                Image URL for Twitter sharing (1:1 aspect ratio for small, 2:1 for large cards)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h3 className="text-lg font-medium mb-2">Advanced Settings</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="canonicalUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Canonical URL</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="https://example.com/canonical-path"
                                  {...field}
                                />
                              </FormControl>
                              <FormDescription>
                                Preferred URL for this content (useful for duplicate content)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="isActive"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>Active</FormLabel>
                                <FormDescription>
                                  Enable or disable these SEO settings
                                </FormDescription>
                              </div>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsCreating(false)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit"
                        disabled={createMutation.isPending || updateMutation.isPending}
                      >
                        {createMutation.isPending || updateMutation.isPending ? (
                          <span>Saving...</span>
                        ) : (
                          <span>
                            <Save className="mr-2 h-4 w-4" />
                            {editingItem ? 'Update' : 'Create'}
                          </span>
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}

          {/* Delete Confirmation Dialog */}
          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirm Deletion</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete the SEO settings for route: 
                  <span className="font-semibold"> {itemToDelete?.route}</span>?
                  This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDeleteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={confirmDelete}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </AdminLayout>
  );
}