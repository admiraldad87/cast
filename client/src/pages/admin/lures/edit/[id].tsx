import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { ImageUpload } from '@/components/ui/image-upload';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/query-client';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

interface LureFormData {
  name: string;
  brand: string;
  model: string;
  description: string;
  imageUrl: string;
  price: string;
  size: string;
  weight: string;
  length: string;
  color: string;
  colorDescription: string;
  pattern: string;
  hookSize: string;
  material: string;
  manufacturer: string;
  buyUrl: string;
  articleUrl: string;
  availabilityStatus: string;
  featured: boolean;
  isActive: boolean;
}

const lureFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  brand: z.string(),
  model: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  price: z.string(),
  size: z.string(),
  weight: z.string(),
  length: z.string(),
  color: z.string(),
  colorDescription: z.string(),
  pattern: z.string(),
  hookSize: z.string(),
  material: z.string(),
  manufacturer: z.string(),
  buyUrl: z.string().url("Please enter a valid URL").or(z.literal("")),
  articleUrl: z.string().url("Please enter a valid URL").or(z.literal("")),
  availabilityStatus: z.enum(["available", "discontinued", "limited"]),
  featured: z.boolean(),
  isActive: z.boolean(),
});


export function AdminLureEditPage() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const helmetContext = {};

  const [formData, setFormData] = useState<LureFormData>({
    name: '',
    brand: '',
    model: '',
    description: '',
    imageUrl: '',
    price: '',
    size: '',
    weight: '',
    length: '',
    color: '',
    colorDescription: '',
    pattern: '',
    hookSize: '',
    material: '',
    manufacturer: '',
    buyUrl: '',
    articleUrl: '',
    availabilityStatus: 'available',
    featured: false,
    isActive: true,
  });

  // Fetch lure data
  const { data: lure, isLoading } = useQuery({
    queryKey: [`/api/admin/lures/${id}`],
    enabled: !!id,
  });

  const form = useForm<z.infer<typeof lureFormSchema>>({
    resolver: zodResolver(lureFormSchema),
    defaultValues: formData,
  });

  // Update form data when lure data is loaded
  useEffect(() => {
    if (lure) {
      const updatedFormData = {
        name: lure.name || '',
        brand: lure.brand || '',
        model: lure.model || '',
        description: lure.description || '',
        imageUrl: lure.imageUrl || '',
        price: lure.price?.toString() || '',
        size: lure.size || '',
        weight: lure.weight || '',
        length: lure.length || '',
        color: lure.color || '',
        colorDescription: lure.colorDescription || '',
        pattern: lure.pattern || '',
        hookSize: lure.hookSize || '',
        material: lure.material || '',
        manufacturer: lure.manufacturer || '',
        buyUrl: lure.buyUrl || '',
        articleUrl: lure.articleUrl || '',
        availabilityStatus: lure.availabilityStatus || 'available',
        featured: lure.featured || false,
        isActive: lure.isActive !== false,
      };
      setFormData(updatedFormData);
      form.reset(updatedFormData);
    }
  }, [lure, form]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: LureFormData) => {
      const response = await fetch(`/api/admin/lures/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({
          ...data,
          price: data.price ? parseFloat(data.price) : null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update lure');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/lures'] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/lures/${id}`] });
      toast({
        title: 'Lure Updated',
        description: 'The lure has been successfully updated.',
      });
      navigate('/admin/lures');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    form.handleSubmit((values) => {
      updateMutation.mutate({
        ...values,
        price: values.price || '', // Ensure price is a string for formData
      });
    })(e);
  };

  const handleInputChange = (field: keyof LureFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
    form.setValue(field, e.target.value);
  };

  const handleSwitchChange = (field: 'featured' | 'isActive') => (checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked,
    }));
    form.setValue(field, checked);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!lure) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">Lure Not Found</h1>
        <Button onClick={() => navigate('/admin/lures')}>
          Back to Lures
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <HelmetProvider context={helmetContext}>
        <Helmet>
          <title>Edit Lure - Admin Dashboard</title>
        </Helmet>
      </HelmetProvider>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Edit Lure: {lure.name}</h1>
        <Button variant="outline" onClick={() => navigate('/admin/lures')}>
          Back to Lures
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} required />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="brand"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Brand</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="model"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Model</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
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
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Physical Properties */}
            <Card>
              <CardHeader>
                <CardTitle>Physical Properties</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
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
                        <Input {...field} />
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
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="length"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Length</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Appearance */}
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="colorDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Description</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pattern"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pattern</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="imageUrl"
                  rules={{
                    validate: (value) => {
                      // Image is optional - either URL or uploaded file is fine
                      if (!value || value.trim() === '') {
                        return true; // Allow empty values
                      }
                      // If there's a value, validate it
                      if (value.startsWith('/uploads/')) {
                        return true; // Uploaded files are always valid
                      }
                      // For URLs, basic validation
                      try {
                        new URL(value);
                        return true;
                      } catch {
                        return "Please enter a valid URL or upload an image";
                      }
                    }
                  }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Image</FormLabel>
                      <FormControl>
                        <ImageUpload
                          value={field.value || ''}
                          onChange={field.onChange}
                          label="Lure Image"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Technical Details */}
            <Card>
              <CardHeader>
                <CardTitle>Technical Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="hookSize"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hook Size</FormLabel>
                      <FormControl>
                        <Input {...field} />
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
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="buyUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Buy URL</FormLabel>
                      <FormControl>
                        <Input type="url" {...field} />
                      </FormControl>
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
                        <Input type="url" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        {...field}
                        rows={4}
                        placeholder="Enter lure description..."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="featured"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Switch
                        id="featured"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel htmlFor="featured">Featured</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Switch
                        id="isActive"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel htmlFor="isActive">Active</FormLabel>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/lures')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

export default AdminLureEditPage;