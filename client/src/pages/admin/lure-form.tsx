import React, { useEffect, useState } from 'react';
import { useRoute } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

export function LureFormPage() {
  const [match, params] = useRoute('/admin/lures/:action/:id?');
  const isEdit = params?.action === 'edit';
  const lureId = params?.id;
  const [loading, setLoading] = useState(false);
  const [lure, setLure] = useState(null);
  
  const [formData, setFormData] = useState({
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
  });

  const [customSources, setCustomSources] = useState([
    { id: null, name: '', url: '', isCustom: true, priority: 1 }
  ]);

  useEffect(() => {
    if (isEdit && lureId) {
      const token = localStorage.getItem('token');
      fetch(`/api/admin/lures/${lureId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      .then(res => res.json())
      .then(data => {
        setLure(data);
        setFormData({
          name: data.name || '',
          description: data.description || '',
          manufacturer: data.manufacturer || '',
          price: data.price ? String(data.price) : '',
          size: data.size || '',
          weight: data.weight || '',
          color: data.color || '',
          hookSize: data.hookSize || '',
          material: data.material || '',
          buyUrl: data.buyUrl || '',
          articleUrl: data.articleUrl || '',
          featured: Boolean(data.featured),
        });
        
        // Load custom sources for this lure
        if (data.customSources && data.customSources.length > 0) {
          setCustomSources(data.customSources);
        }
      })
      .catch(console.error);
    }
  }, [isEdit, lureId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const url = isEdit ? `/api/admin/lures/${lureId}` : '/api/admin/lures';
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          price: formData.price ? parseFloat(formData.price) : null,
          customSources: customSources.filter(source => source.name && source.url),
        }),
      });

      if (response.ok) {
        alert(`Lure ${isEdit ? 'updated' : 'created'} successfully`);
        if (!isEdit) {
          setFormData({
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
          });
        }
      } else {
        alert('Error saving lure');
      }
    } catch (error) {
      alert('Error saving lure');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addCustomSource = () => {
    setCustomSources(prev => [
      ...prev,
      { id: null, name: '', url: '', isCustom: true, priority: prev.length + 1 }
    ]);
  };

  const updateCustomSource = (index, field, value) => {
    setCustomSources(prev => prev.map((source, i) => 
      i === index ? { ...source, [field]: value } : source
    ));
  };

  const removeCustomSource = (index) => {
    setCustomSources(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">
        {isEdit ? 'Edit Lure' : 'Add New Lure'}
      </h1>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="manufacturer">Manufacturer</Label>
                <Input
                  id="manufacturer"
                  value={formData.manufacturer}
                  onChange={(e) => handleChange('manufacturer', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  value={formData.price}
                  onChange={(e) => handleChange('price', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="size">Size</Label>
                <Input
                  id="size"
                  value={formData.size}
                  onChange={(e) => handleChange('size', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  value={formData.weight}
                  onChange={(e) => handleChange('weight', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="color">Color</Label>
                <Input
                  id="color"
                  value={formData.color}
                  onChange={(e) => handleChange('color', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="hookSize">Hook Size</Label>
                <Input
                  id="hookSize"
                  value={formData.hookSize}
                  onChange={(e) => handleChange('hookSize', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="material">Material</Label>
                <Input
                  id="material"
                  value={formData.material}
                  onChange={(e) => handleChange('material', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="buyUrl">Buy URL</Label>
                <Input
                  id="buyUrl"
                  value={formData.buyUrl}
                  onChange={(e) => handleChange('buyUrl', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="articleUrl">Article URL</Label>
                <Input
                  id="articleUrl"
                  value={formData.articleUrl}
                  onChange={(e) => handleChange('articleUrl', e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={4}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="featured"
                checked={formData.featured}
                onCheckedChange={(checked) => handleChange('featured', Boolean(checked))}
              />
              <Label htmlFor="featured">Featured</Label>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-semibold">Custom Price Tracking Sources</Label>
                <Button type="button" variant="outline" onClick={addCustomSource}>
                  Add Custom Source
                </Button>
              </div>
              
              {customSources.map((source, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Source {index + 1}</h4>
                    {customSources.length > 1 && (
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => removeCustomSource(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor={`source-name-${index}`}>Source Name</Label>
                      <Input
                        id={`source-name-${index}`}
                        value={source.name}
                        onChange={(e) => updateCustomSource(index, 'name', e.target.value)}
                        placeholder="e.g., Small Business Lures, Direct Manufacturer"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor={`source-url-${index}`}>Purchase URL</Label>
                      <Input
                        id={`source-url-${index}`}
                        value={source.url}
                        onChange={(e) => updateCustomSource(index, 'url', e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-600">
                    This will override any automatic price tracking from major retailers for this specific lure.
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : (isEdit ? 'Update Lure' : 'Create Lure')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}