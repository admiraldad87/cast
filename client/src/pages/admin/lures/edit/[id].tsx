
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
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/query-client';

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

  // Update form data when lure data is loaded
  useEffect(() => {
    if (lure) {
      setFormData({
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
      });
    }
  }, [lure]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: LureFormData) => {
      const response = await fetch(`/api/admin/lures/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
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
    updateMutation.mutate(formData);
  };

  const handleInputChange = (field: keyof LureFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleSwitchChange = (field: 'featured' | 'isActive') => (checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked,
    }));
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

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={handleInputChange('name')}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="brand">Brand</Label>
                <Input
                  id="brand"
                  value={formData.brand}
                  onChange={handleInputChange('brand')}
                />
              </div>
              
              <div>
                <Label htmlFor="model">Model</Label>
                <Input
                  id="model"
                  value={formData.model}
                  onChange={handleInputChange('model')}
                />
              </div>
              
              <div>
                <Label htmlFor="manufacturer">Manufacturer</Label>
                <Input
                  id="manufacturer"
                  value={formData.manufacturer}
                  onChange={handleInputChange('manufacturer')}
                />
              </div>
            </CardContent>
          </Card>

          {/* Physical Properties */}
          <Card>
            <CardHeader>
              <CardTitle>Physical Properties</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={handleInputChange('price')}
                />
              </div>
              
              <div>
                <Label htmlFor="size">Size</Label>
                <Input
                  id="size"
                  value={formData.size}
                  onChange={handleInputChange('size')}
                />
              </div>
              
              <div>
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={formData.weight}
                  onChange={handleInputChange('weight')}
                />
              </div>
              
              <div>
                <Label htmlFor="length">Length</Label>
                <Input
                  id="length"
                  value={formData.length}
                  onChange={handleInputChange('length')}
                />
              </div>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="color">Color</Label>
                <Input
                  id="color"
                  value={formData.color}
                  onChange={handleInputChange('color')}
                />
              </div>
              
              <div>
                <Label htmlFor="colorDescription">Color Description</Label>
                <Input
                  id="colorDescription"
                  value={formData.colorDescription}
                  onChange={handleInputChange('colorDescription')}
                />
              </div>
              
              <div>
                <Label htmlFor="pattern">Pattern</Label>
                <Input
                  id="pattern"
                  value={formData.pattern}
                  onChange={handleInputChange('pattern')}
                />
              </div>
              
              <div>
                <Label htmlFor="imageUrl">Image URL</Label>
                <Input
                  id="imageUrl"
                  type="url"
                  value={formData.imageUrl}
                  onChange={handleInputChange('imageUrl')}
                />
              </div>
            </CardContent>
          </Card>

          {/* Technical Details */}
          <Card>
            <CardHeader>
              <CardTitle>Technical Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="hookSize">Hook Size</Label>
                <Input
                  id="hookSize"
                  value={formData.hookSize}
                  onChange={handleInputChange('hookSize')}
                />
              </div>
              
              <div>
                <Label htmlFor="material">Material</Label>
                <Input
                  id="material"
                  value={formData.material}
                  onChange={handleInputChange('material')}
                />
              </div>
              
              <div>
                <Label htmlFor="buyUrl">Buy URL</Label>
                <Input
                  id="buyUrl"
                  type="url"
                  value={formData.buyUrl}
                  onChange={handleInputChange('buyUrl')}
                />
              </div>
              
              <div>
                <Label htmlFor="articleUrl">Article URL</Label>
                <Input
                  id="articleUrl"
                  type="url"
                  value={formData.articleUrl}
                  onChange={handleInputChange('articleUrl')}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Description */}
        <Card>
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={formData.description}
              onChange={handleInputChange('description')}
              rows={4}
              placeholder="Enter lure description..."
            />
          </CardContent>
        </Card>

        {/* Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="featured"
                checked={formData.featured}
                onCheckedChange={handleSwitchChange('featured')}
              />
              <Label htmlFor="featured">Featured</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={handleSwitchChange('isActive')}
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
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
    </div>
  );
}

export default AdminLureEditPage;
