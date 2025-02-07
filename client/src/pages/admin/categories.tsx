import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as LucideIcons from 'lucide-react';
import { FaUser, FaHome, FaFilm, FaAnchor, FaCheck, FaBars, FaChevronDown, FaTree, FaFish, FaStar, FaHeart, FaBook, FaCamera, FaCampground, FaHiking, FaLeaf, FaMountain, FaWater, FaMapMarked, FaCompass, FaBinoculars, FaShip, FaSun, FaMoon, FaStream } from 'react-icons/fa';
import { BiSolidCategory, BiSolidLandscape, BiSolidMap } from 'react-icons/bi';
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

const ICON_FAMILIES = {
  Lucide: {
    Users: LucideIcons.Users,
    Film: LucideIcons.Film,
    UserCheck: LucideIcons.UserCheck,
    Home: LucideIcons.Home,
    Menu: LucideIcons.Menu,
    Anchor: LucideIcons.Anchor,
    ChevronDown: LucideIcons.ChevronDown,
    Map: LucideIcons.Map,
    Mountain: LucideIcons.Mountain,
    Trees: LucideIcons.Trees,
  },
  FontAwesome: {
    User: FaUser,
    Home: FaHome,
    Film: FaFilm,
    Anchor: FaAnchor,
    Check: FaCheck,
    Bars: FaBars,
    ChevronDown: FaChevronDown,
    Tree: FaTree,
    Fish: FaFish,
    Star: FaStar,
    Heart: FaHeart,
    Book: FaBook,
    Camera: FaCamera,
    Campground: FaCampground,
    Hiking: FaHiking,
    Leaf: FaLeaf,
    Mountain: FaMountain,
    River: FaStream,
    Water: FaWater,
    MapMarked: FaMapMarked,
    Compass: FaCompass,
    Binoculars: FaBinoculars,
    Ship: FaShip,
    Sun: FaSun,
    Moon: FaMoon,
  },
  Bootstrap: {
    Category: BiSolidCategory,
    Landscape: BiSolidLandscape,
    Map: BiSolidMap,
  }
};

export default function Categories() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);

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
      icon: formData.get('icon') as string,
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
                <Label htmlFor="icon">Icon</Label>
                <Select name="icon" defaultValue={editingCategory?.icon || ""}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an icon" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ICON_FAMILIES).map(([familyName, icons]) => (
                      <div key={familyName}>
                        <h3 className="text-sm font-medium mb-2">{familyName}</h3>
                        {Object.entries(icons).map(([iconName, Icon]) => (
                          <SelectItem key={`${familyName}-${iconName}`} value={`${familyName}-${iconName}`}>
                            <div className="flex items-center">
                              <Icon className="mr-2 h-4 w-4" />
                              {iconName}
                            </div>
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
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
            let Icon = null;
            if (category.icon) {
              const [family, name] = category.icon.split('-');
              Icon = ICON_FAMILIES[family as keyof typeof ICON_FAMILIES]?.[name as keyof typeof ICON_FAMILIES[keyof typeof ICON_FAMILIES]];
            }
            return (
              <TableRow key={category.id}>
                <TableCell>
                  {Icon && <Icon className="h-4 w-4" />}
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