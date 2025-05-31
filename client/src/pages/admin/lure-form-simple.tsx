import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';

const lureSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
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

export function SimpleLureFormPage() {
  const { toast } = useToast();
  const [match, params] = useRoute('/admin/lures/:action/:id?');
  const isEdit = params?.action === 'edit';
  const lureId = params?.id;

  const { data: lure, isLoading: loadingLure } = useQuery({
    queryKey: [`/api/admin/lures/${lureId}`],
    enabled: isEdit && !!lureId,
  });

  const form = useForm<LureFormValues>({
    resolver: zodResolver(lureSchema),
    defaultValues: {
      name: '',
      description: '',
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

  // Populate form when lure data loads
  useEffect(() => {
    if (isEdit && lure) {
      const lureData: any = lure;
      form.reset({
        name: lureData.name || '',
        description: lureData.description || '',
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
        price: data.price ? parseFloat(data.price) : null,
      };

      const url = isEdit ? `/api/admin/lures/${lureId}` : '/api/admin/lures';
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to save lure');
      }

      toast({
        title: 'Success',
        description: `Lure ${isEdit ? 'updated' : 'created'} successfully`,
      });

      queryClient.invalidateQueries({ queryKey: ['/api/admin/lures'] });
      
      if (!isEdit) {
        form.reset();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${isEdit ? 'update' : 'create'} lure`,
        variant: 'destructive',
      });
    }
  };

  if (loadingLure) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <>
      <Helmet>
        <title>{isEdit ? 'Edit Lure' : 'Add New Lure'} - Admin</title>
      </Helmet>

      <div className="p-6 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">
          {isEdit ? 'Edit Lure' : 'Add New Lure'}
        </h1>

        <Card>
          <CardContent className="p-6">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    {...form.register('name')}
                    placeholder="Enter lure name"
                  />
                  {form.formState.errors.name && (
                    <p className="text-red-500 text-sm mt-1">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="manufacturer">Manufacturer</Label>
                  <Input
                    id="manufacturer"
                    {...form.register('manufacturer')}
                    placeholder="Enter manufacturer"
                  />
                </div>

                <div>
                  <Label htmlFor="price">Price</Label>
                  <Input
                    id="price"
                    {...form.register('price')}
                    placeholder="Enter price (e.g., 9.99)"
                  />
                </div>

                <div>
                  <Label htmlFor="size">Size</Label>
                  <Input
                    id="size"
                    {...form.register('size')}
                    placeholder="Enter size"
                  />
                </div>

                <div>
                  <Label htmlFor="weight">Weight</Label>
                  <Input
                    id="weight"
                    {...form.register('weight')}
                    placeholder="Enter weight"
                  />
                </div>

                <div>
                  <Label htmlFor="color">Color</Label>
                  <Input
                    id="color"
                    {...form.register('color')}
                    placeholder="Enter color"
                  />
                </div>

                <div>
                  <Label htmlFor="hookSize">Hook Size</Label>
                  <Input
                    id="hookSize"
                    {...form.register('hookSize')}
                    placeholder="Enter hook size"
                  />
                </div>

                <div>
                  <Label htmlFor="material">Material</Label>
                  <Input
                    id="material"
                    {...form.register('material')}
                    placeholder="Enter material"
                  />
                </div>

                <div>
                  <Label htmlFor="buyUrl">Buy URL</Label>
                  <Input
                    id="buyUrl"
                    {...form.register('buyUrl')}
                    placeholder="Enter purchase URL"
                  />
                </div>

                <div>
                  <Label htmlFor="articleUrl">Article URL</Label>
                  <Input
                    id="articleUrl"
                    {...form.register('articleUrl')}
                    placeholder="Enter article URL"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register('description')}
                  placeholder="Enter description"
                  rows={4}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="featured"
                  checked={form.watch('featured')}
                  onCheckedChange={(checked) => 
                    form.setValue('featured', !!checked)
                  }
                />
                <Label htmlFor="featured">Featured</Label>
              </div>

              <div className="flex gap-4">
                <Button type="submit">
                  {isEdit ? 'Update Lure' : 'Create Lure'}
                </Button>
                <Button type="button" variant="outline" onClick={() => form.reset()}>
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}