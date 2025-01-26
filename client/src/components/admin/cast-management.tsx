import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, Pencil, Trash2, ExternalLink, ArrowUpDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import type { Cast } from '@db/schema';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const castSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  url: z.string().url("Please enter a valid URL"),
  description: z.string().optional(),
  categoryId: z.string().optional(),
});

export default function CastManagement() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState('10');
  const [sortBy, setSortBy] = useState<'createdAt' | 'title' | 'likes'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ['/api/categories'],
  });

  const { data, isLoading } = useQuery<{
    casts: Cast[];
    total: number;
  }>({
    queryKey: ['/api/admin/casts', { search, page, perPage, sortBy, sortOrder, selectedCategory }],
  });

  const deleteCastMutation = useMutation({
    mutationFn: async (castId: number) => {
      const response = await fetch(`/api/admin/casts/${castId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/casts'] });
      toast({
        title: "Success",
        description: "Cast deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createCastMutation = useMutation({
    mutationFn: async (data: z.infer<typeof castSchema>) => {
      const response = await fetch(`/api/admin/casts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/casts'] });
      toast({
        title: "Success",
        description: "Cast created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateCastMutation = useMutation({
    mutationFn: async ({ castId, data }: { castId: number; data: Partial<Cast> }) => {
      const response = await fetch(`/api/admin/casts/${castId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/casts'] });
      toast({
        title: "Success",
        description: "Cast updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const form = useForm<z.infer<typeof castSchema>>({
    resolver: zodResolver(castSchema),
    defaultValues: {
      title: '',
      url: '',
      description: '',
      categoryId: '',
    },
  });

  const totalPages = data ? Math.ceil(data.total / Number(perPage)) : 0;

  const handleCreateCast = (data: z.infer<typeof castSchema>) => {
    createCastMutation.mutate(data);
  };

  const handleDeleteCast = (castId: number) => {
    deleteCastMutation.mutate(castId);
  };

  const handleUpdateCast = (castId: number, data: z.infer<typeof castSchema>) => {
    updateCastMutation.mutate({ castId, data });
  };

  const toggleSort = (field: 'createdAt' | 'title' | 'likes') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search casts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 w-[250px]"
            />
          </div>
          <Select
            value={selectedCategory}
            onValueChange={setSelectedCategory}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={perPage}
            onValueChange={(value) => {
              setPerPage(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 per page</SelectItem>
              <SelectItem value="25">25 per page</SelectItem>
              <SelectItem value="50">50 per page</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Cast
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Cast</DialogTitle>
              <DialogDescription>
                Create a new cast entry.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(handleCreateCast)} className="space-y-4">
              <div className="grid w-full items-center gap-4">
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="title">Title</Label>
                  <Input 
                    id="title" 
                    {...form.register("title")}
                  />
                  {form.formState.errors.title && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.title.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="url">URL</Label>
                  <Input 
                    id="url" 
                    {...form.register("url")}
                  />
                  {form.formState.errors.url && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.url.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="categoryId">Category</Label>
                  <Select
                    value={form.watch("categoryId") || "none"}
                    onValueChange={(value) => form.setValue("categoryId", value === "none" ? "" : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Category</SelectItem>
                      {categories?.map((category) => (
                        <SelectItem key={category.id} value={String(category.id)}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description" 
                    {...form.register("description")}
                  />
                  {form.formState.errors.description && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.description.message}
                    </p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button 
                  type="submit"
                  disabled={createCastMutation.isPending}
                >
                  {createCastMutation.isPending ? "Creating..." : "Create Cast"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Button 
                  variant="ghost" 
                  onClick={() => toggleSort('title')}
                  className="h-8 px-2"
                >
                  Title
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
              </TableHead>
              <TableHead>Creator</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>
                <Button 
                  variant="ghost" 
                  onClick={() => toggleSort('createdAt')}
                  className="h-8 px-2"
                >
                  Created
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
              </TableHead>
              <TableHead>
                <Button 
                  variant="ghost" 
                  onClick={() => toggleSort('likes')}
                  className="h-8 px-2"
                >
                  Likes
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
              </TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : data?.casts.map((cast) => (
              <TableRow key={cast.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {cast.thumbnailUrl && (
                      <img 
                        src={cast.thumbnailUrl} 
                        alt={cast.title} 
                        className="h-10 w-14 object-cover rounded"
                      />
                    )}
                    <div>
                      <div className="font-medium">{cast.title}</div>
                      <div className="text-sm text-muted-foreground truncate max-w-[300px]">
                        {cast.description}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{cast.creator?.creator_channel_name || 'Unknown'}</TableCell>
                <TableCell>
                  {cast.category && (
                    <Badge variant="outline">
                      {cast.category.name}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {cast.createdAt && format(new Date(cast.createdAt), 'MMM d, yyyy')}
                </TableCell>
                <TableCell>{cast.likes || 0}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Cast</DialogTitle>
                          <DialogDescription>
                            Make changes to the cast information here.
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={(e) => {
                          e.preventDefault();
                          const formData = new FormData(e.currentTarget);
                          handleUpdateCast(cast.id, {
                            title: formData.get('title') as string,
                            description: formData.get('description') as string,
                            url: formData.get('url') as string,
                            categoryId: formData.get('categoryId') as string,
                          });
                        }} className="space-y-4">
                          <div className="grid w-full items-center gap-4">
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor="title">Title</Label>
                              <Input 
                                id="title" 
                                name="title" 
                                defaultValue={cast.title}
                                required 
                              />
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor="url">URL</Label>
                              <Input 
                                id="url" 
                                name="url" 
                                defaultValue={cast.url}
                                required 
                              />
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor="categoryId">Category</Label>
                              <Select
                                name="categoryId"
                                defaultValue={String(cast.categoryId)}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a category" />
                                </SelectTrigger>
                                <SelectContent>
                                  {categories?.map((category) => (
                                    <SelectItem key={category.id} value={String(category.id)}>
                                      {category.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor="description">Description</Label>
                              <Textarea 
                                id="description" 
                                name="description"
                                defaultValue={cast.description || ''}
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button 
                              type="submit"
                              disabled={updateCastMutation.isPending}
                            >
                              {updateCastMutation.isPending ? "Saving..." : "Save Changes"}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the cast.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteCast(cast.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      asChild
                    >
                      <a 
                        href={cast.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <div className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </div>
          <Button
            variant="outline"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}