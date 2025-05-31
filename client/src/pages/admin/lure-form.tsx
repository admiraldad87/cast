import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import AdminLayout from '@/components/admin/layout';

// Lure form schema with validation
const lureSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000),
  categoryId: z.string().optional(),
  manufacturer: z.string().optional(),
  price: z.string().optional(),
  size: z.string().optional(),
  weight: z.string().optional(),
  color: z.string().optional(),
  hookSize: z.string().optional(),
  material: z.string().optional(),
  buyUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  articleUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  featured: z.boolean().default(false),
});

type LureFormValues = z.infer<typeof lureSchema>;

// Type for admin lure response
interface AdminLureData {
  id: number;
  name: string;
  brand: string;
  model?: string;
  description?: string;
  imageUrl?: string;
  price?: string;
  size?: string;
  weight?: string;
  length?: string;
  color?: string;
  colorDescription?: string;
  pattern?: string;
  hookSize?: string;
  material?: string;
  manufacturer?: string;
  buyUrl?: string;
  articleUrl?: string;
  availabilityStatus?: string;
  featured?: boolean;
  isActive?: boolean;
  averageRating?: string;
  reviewCount?: number;
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
  slug?: string;
  images?: any[];
}

export function LureFormPage() {
  const { toast } = useToast();
  const [match, params] = useRoute('/admin/lures/:action/:id?');
  const isEdit = params?.action === 'edit';
  const lureId = params?.id;
  const [isUploading, setIsUploading] = useState(false);
  
  // Fetch lure categories
  const { data: categories } = useQuery({
    queryKey: ['/api/lures/categories'],
  });
  
  // Fetch lure details if editing
  const { data: lure, isLoading: loadingLure } = useQuery<AdminLureData>({
    queryKey: [`/api/admin/lures/${lureId}`],
    enabled: isEdit && !!lureId,
  });

  const form = useForm<LureFormValues>({
    resolver: zodResolver(lureSchema),
    defaultValues: {
      name: '',
      description: '',
      categoryId: '',
      manufacturer: '',
      price: '',
      size: '',
      weight: '',
      color: '',
      hookSize: '',
      material: '',
      buyUrl: '',
      articleUrl: '',
      featured: false,
    },
  });

  // Populate form with lure data when editing
  useEffect(() => {
    if (isEdit && lure) {
      const lureData = lure as AdminLureData;
      form.reset({
        name: lureData.name || '',
        description: lureData.description || '',
        categoryId: '', // categoryId not available in admin API response
        manufacturer: lureData.manufacturer || '',
        price: lureData.price ? String(lureData.price) : '',
        size: lureData.size || '',
        weight: lureData.weight || '',
        color: lureData.color || '',
        hookSize: lureData.hookSize || '',
        material: lureData.material || '',
        buyUrl: lureData.buyUrl || '',
        articleUrl: lureData.articleUrl || '',
        featured: !!lureData.featured,
      });
    }
  }, [isEdit, lure, form]);

  const onSubmit = async (data: LureFormValues) => {
    try {
      const formData = {
        ...data,
        categoryId: data.categoryId ? parseInt(data.categoryId) : null,
        price: data.price ? parseFloat(data.price) : null,
      };

      const url = isEdit 
        ? `/api/admin/lures/${lureId}` 
        : '/api/admin/lures';
      
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const responseData = await response.json();
        
        toast({
          title: isEdit ? 'Lure Updated' : 'Lure Created',
          description: isEdit 
            ? 'The lure has been successfully updated.' 
            : 'The lure has been successfully created.',
        });

        // Redirect to the lure list or the new lure's page
        window.location.href = isEdit 
          ? `/admin/lures` 
          : `/admin/lures/edit/${responseData.id}`;
      } else {
        const errorData = await response.json();
        toast({
          title: 'Error',
          description: errorData.error || 'Failed to save lure data.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while saving the lure.',
        variant: 'destructive',
      });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !lureId) {
      return;
    }

    const fileList = e.target.files;
    const formData = new FormData();
    
    for (let i = 0; i < fileList.length; i++) {
      formData.append('images', fileList[i]);
    }

    setIsUploading(true);

    try {
      const response = await fetch(`/api/lures/${lureId}/images`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData,
      });

      if (response.ok) {
        toast({
          title: 'Images Uploaded',
          description: 'The images have been successfully uploaded.',
        });
        
        // Refresh lure data to show new images
        window.location.reload();
      } else {
        const errorData = await response.json();
        toast({
          title: 'Upload Failed',
          description: errorData.error || 'Failed to upload images.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred while uploading images.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Helmet>
          <title>{isEdit ? 'Edit Lure' : 'Add New Lure'} - Admin Dashboard</title>
        </Helmet>
        
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">{isEdit ? 'Edit Lure' : 'Add New Lure'}</h1>
          <Button variant="outline" onClick={() => window.location.href = '/admin/lures'}>
            Back to Lures
          </Button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="pt-6">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lure Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter lure name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe the lure" 
                              className="min-h-[120px]"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="categoryId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select 
                              onValueChange={field.onChange} 
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="">None</SelectItem>
                                {(categories as any)?.map((category: any) => (
                                  <SelectItem 
                                    key={category.id} 
                                    value={category.id.toString()}
                                  >
                                    {category.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="manufacturer"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Manufacturer</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter manufacturer name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Price ($)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                step="0.01" 
                                placeholder="0.00" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="size"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Size</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 4 inches" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="weight"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Weight</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 1/2 oz" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="color"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Color</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Fire Tiger" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="hookSize"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hook Size</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., 4/0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="material"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Material</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Silicone" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="buyUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Buy URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://example.com/buy" {...field} />
                            </FormControl>
                            <FormDescription>
                              Link where users can purchase this lure
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="articleUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Article URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://example.com/article" {...field} />
                            </FormControl>
                            <FormDescription>
                              Link to an article about this lure
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="featured"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">Featured Lure</FormLabel>
                            <FormDescription>
                              Featured lures will be displayed prominently on the home page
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
                    
                    <div className="flex justify-end">
                      <Button type="submit" className="w-full md:w-auto">
                        {isEdit ? 'Update Lure' : 'Create Lure'}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
          
          {isEdit && (
            <div>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="text-lg font-semibold mb-4">Lure Images</h3>
                  
                  {lure?.images && lure.images.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      {lure.images.map((image: any, index: number) => (
                        <div key={index} className="relative aspect-square rounded-md overflow-hidden">
                          <img 
                            src={image.imageUrl} 
                            alt={`Lure image ${index + 1}`} 
                            className="w-full h-full object-cover"
                          />
                          
                          {image.isPrimary && (
                            <div className="absolute top-0 right-0 bg-primary text-white text-xs px-1.5 py-0.5 rounded-bl-md">
                              Primary
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-4 bg-muted/30 rounded-md mb-4">
                      <p className="text-muted-foreground">No images uploaded yet</p>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="image-upload">Upload Images</Label>
                    <Input
                      id="image-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageUpload}
                      disabled={isUploading || !isEdit}
                    />
                    <p className="text-xs text-muted-foreground">
                      Upload up to 5 images at once. JPG, PNG, or WebP format only.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Maximum size: 5MB per image.
                    </p>
                    {!isEdit && (
                      <p className="text-xs text-yellow-600">
                        You must save the lure first before uploading images.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              <div className="mt-4">
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="text-lg font-semibold mb-2">Lure Statistics</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Views:</span>
                        <span>{lure?.viewCount || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Reviews:</span>
                        <span>{lure?.reviewCount || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Average Rating:</span>
                        <span>{(lure as AdminLureData)?.averageRating ? parseFloat((lure as AdminLureData).averageRating).toFixed(1) : 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created:</span>
                        <span>{lure?.createdAt ? new Date(lure.createdAt).toLocaleDateString() : 'N/A'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

export default LureFormPage;