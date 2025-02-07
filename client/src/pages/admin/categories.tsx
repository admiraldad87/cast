import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as LucideIcons from 'lucide-react';
import * as Fa from 'react-icons/fa';
import * as Bi from 'react-icons/bi';
import * as Md from 'react-icons/md';
import * as Gi from 'react-icons/gi';
import * as Im from 'react-icons/im';
import * as Wi from 'react-icons/wi';
import * as Si from 'react-icons/si';
import * as Fi from 'react-icons/fi';
import * as Hi from 'react-icons/hi';
import * as Ai from 'react-icons/ai';
import * as Bs from 'react-icons/bs';
import * as Ri from 'react-icons/ri';
import * as Ti from 'react-icons/ti';
import * as Go from 'react-icons/go';
import * as Di from 'react-icons/di';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

const ICON_FAMILIES = {
  Lucide: LucideIcons,
  FontAwesome: Fa,
  Bootstrap: Bi,
  Material: Md,
  Game: Gi,
  IcoMoon: Im,
  Weather: Wi,
  Simple: Si,
  Feather: Fi,
  Heroicons: Hi,
  Ant: Ai,
  BoxIcons: Bs,
  Remix: Ri,
  TypeIcons: Ti,
  Github: Go,
  Devicons: Di
};

export default function Categories() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [iconSearch, setIconSearch] = useState('');

  const { data: categories, isLoading } = useQuery({
    queryKey: ['/api/categories'],
    queryFn: async () => {
      const response = await fetch('/api/categories');
      if (!response.ok) throw new Error('Failed to fetch categories');
      return response.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: any) => {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error('Failed to create category');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      toast({ title: 'Category created successfully' });
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error creating category',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...values }: any) => {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error('Failed to update category');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      toast({ title: 'Category updated successfully' });
      setIsOpen(false);
      setEditingCategory(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error updating category',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete category');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
      toast({ title: 'Category deleted successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting category',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const values = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      imageUrl: formData.get('imageUrl') as string,
    };

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, ...values });
    } else {
      createMutation.mutate(values);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold tracking-tight">Categories</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingCategory(null)}>
              <LucideIcons.PlusCircle className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  defaultValue={editingCategory?.name}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  name="description"
                  defaultValue={editingCategory?.description}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="imageUrl">Image URL</Label>
                <Input
                  id="imageUrl"
                  name="imageUrl"
                  defaultValue={editingCategory?.imageUrl}
                  placeholder="Enter image URL"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="icon">Icon</Label>
                <Select
                  value={editingCategory?.icon || ''}
                  onValueChange={(value) => setEditingCategory({...editingCategory, icon: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an icon" />
                  </SelectTrigger>
                  <SelectContent>
                    {!iconSearch && (
                      <p className="px-2 py-4 text-sm text-center text-muted-foreground">
                        Type to search for icons
                      </p>
                    )}
                    <SelectGroup>
                      <SelectLabel>Default Nature Icons</SelectLabel>
                      {[
                        { family: 'FontAwesome', name: 'FaTree' },
                        { family: 'FontAwesome', name: 'FaMountain' },
                        { family: 'FontAwesome', name: 'FaFish' },
                        { family: 'FontAwesome', name: 'FaWater' },
                        { family: 'FontAwesome', name: 'FaLeaf' }
                      ].map(({ family, name }) => {
                        const Icon = ICON_FAMILIES[family][name];
                        return (
                          <SelectItem key={`${family}-${name}`} value={`${family}-${name}`}>
                            <div className="flex items-center">
                              <Icon className="mr-2 h-4 w-4" />
                              {name}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end">
                <Button type="submit">
                  {editingCategory ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
                    ) : (
                      <>
                        <SelectGroup>
                          <SelectLabel>Default Nature Icons</SelectLabel>
                          {[
                            { family: 'FontAwesome', name: 'FaTree' },
                            { family: 'FontAwesome', name: 'FaMountain' },
                            { family: 'FontAwesome', name: 'FaFish' },
                            { family: 'FontAwesome', name: 'FaWater' },
                            { family: 'FontAwesome', name: 'FaLeaf' }
                          ].map(({ family, name }) => {
                            const Icon = ICON_FAMILIES[family][name];
                            return (
                              <SelectItem key={`${family}-${name}`} value={`${family}-${name}`}>
                                <div className="flex items-center">
                                  <Icon className="mr-2 h-4 w-4" />
                                  {name}
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectGroup>
                        {iconSearch && Object.entries(ICON_FAMILIES).map(([familyName, icons]) => {
                        const matchingIcons = Object.entries(icons).filter(([iconName]) => 
                          iconName.toLowerCase().includes(iconSearch)
                        ).slice(0, 5);

                        if (matchingIcons.length > 0) {
                          return (
                            <SelectGroup key={familyName}>
                              <SelectLabel>{familyName}</SelectLabel>
                              {matchingIcons.map(([iconName, Icon]) => (
                                <SelectItem key={`${familyName}-${iconName}`} value={`${familyName}-${iconName}`}>
                                  <div className="flex items-center">
                                    <Icon className="mr-2 h-4 w-4" />
                                    {iconName}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          );
                        }
                        return null;
                      })}
                      </>
                    )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit">
                  {editingCategory ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Icon</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories?.map((category: any) => {
            return (
              <TableRow key={category.id}>
                <TableCell>
                  {category.imageUrl && (
                    <img src={category.imageUrl} alt={category.name} className="h-8 w-8 object-cover rounded-full" />
                  )}
                </TableCell>
                <TableCell>{category.name}</TableCell>
                <TableCell>{category.description}</TableCell>
                <TableCell className="space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditingCategory(category);
                      setIsOpen(true);
                    }}
                  >
                    <LucideIcons.Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this category?')) {
                        deleteMutation.mutate(category.id);
                      }
                    }}
                  >
                    <LucideIcons.Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}