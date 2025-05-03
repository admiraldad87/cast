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
import { 
  Plus, 
  Search, 
  Pencil, 
  Trash, 
  Trash2, 
  ExternalLink, 
  ArrowUpDown, 
  Upload, 
  Loader2, 
  FileJson, 
  RefreshCw, 
  ChevronLeft, 
  ChevronRight,
  Video,
  Calendar as CalendarIcon,
  ThumbsUp
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from "@/components/ui/card";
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
  creatorId: z.string().min(1, "Please select a creator"),
  thumbnailUrl: z.string().optional(),
  tags: z.string().optional(),
});

type FormData = z.infer<typeof castSchema>;

function extractVideoId(url: string) {
  try {
    if (!url) return null;

    // Clean the URL
    const cleanUrl = url.trim();
    if (!cleanUrl) return null;

    const urlObj = new URL(cleanUrl);
    console.log('Parsing URL:', cleanUrl, urlObj);

    // YouTube
    if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
      
      // Handle YouTube shorts
      if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.includes('/shorts/')) {
        // Extract ID from /shorts/VIDEO_ID
        const shortsId = urlObj.pathname.split('/shorts/')[1]?.split('?')[0];
        console.log('YouTube Shorts ID:', shortsId);
        return shortsId ? { platform: 'youtube', id: shortsId } : null;
      } 
      // Handle regular YouTube
      else if (urlObj.hostname.includes('youtube.com')) {
        const id = urlObj.searchParams.get('v');
        console.log('YouTube ID:', id);
        return id ? { platform: 'youtube', id } : null;
      } 
      // Handle youtu.be short links
      else {
        const id = urlObj.pathname.slice(1);
        console.log('YouTube (youtu.be) ID:', id);
        return id ? { platform: 'youtube', id } : null;
      }
    }

    // TikTok
    if (urlObj.hostname.includes('tiktok.com')) {
      const matches = cleanUrl.match(/video\/(\d+)/);
      console.log('TikTok matches:', matches);
      if (matches && matches[1]) {
        return { platform: 'tiktok', id: matches[1] };
      }
    }
  } catch (e) {
    console.error('URL parsing error:', e);
    return null;
  }
  console.log('No platform match found');
  return null;
}

export default function CastManagement() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState('10');
  const [sortBy, setSortBy] = useState<'createdAt' | 'title' | 'likes'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isMetadataLoading, setIsMetadataLoading] = useState(false);
  const [editMetadataLoading, setEditMetadataLoading] = useState(false);
  const [currentEditCast, setCurrentEditCast] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ['/api/categories'],
  });

  const { data, isLoading, refetch } = useQuery<{
    casts: Cast[];
    total: number;
    page: number;
    perPage: number;
    totalPages: number;
  }>({
    queryKey: ['/api/admin/casts', { search, page, perPage, sortBy, sortOrder, selectedCategory }],
    onSuccess: (data) => {
      console.log('Received data from API:', data);
      console.log(`Current page: ${page}, Total pages: ${data.totalPages}, Items: ${data.casts.length}, Total: ${data.total}`);
      
      // Log isFeatured status for debugging
      if (data.casts && data.casts.length > 0) {
        console.log('isFeatured status of first few casts:', data.casts.slice(0, 5).map(c => ({ id: c.id, title: c.title, isFeatured: c.isFeatured })));
        
        // Sort casts with featured ones at the top (using a non-mutating approach)
        const sortedCasts = [...data.casts].sort((a, b) => {
          // Featured casts come first
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          
          // Then follow the normal sort order (which has already been applied by the backend)
          return 0;
        });
        
        // Replace the original array with the sorted one
        data.casts = sortedCasts;
      } else {
        console.log('No casts found in the data');
      }
    },
    onError: (error) => {
      console.error('Error fetching casts:', error);
      toast({
        title: "Error",
        description: "Failed to load casts. Please try again.",
        variant: "destructive",
      });
    }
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
    mutationFn: async (data: FormData) => {
      const tagsArray = data.tags ? data.tags.split(',').map(t => t.trim()) : undefined;
      
      // Ensure we have all data, including thumbnailUrl
      console.log('Creating cast with data:', data);

      const response = await fetch(`/api/admin/casts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          ...data,
          tags: tagsArray,
          categoryId: data.categoryId ? parseInt(data.categoryId) : null,
          creatorId: data.creatorId ? parseInt(data.creatorId) : null,
          thumbnailUrl: data.thumbnailUrl || null, // Explicitly include thumbnailUrl
        }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: (data) => {
      console.log('Successfully created cast:', data);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/casts'] });
      toast({
        title: "Success",
        description: "Cast created successfully",
      });
      
      // Reset form
      form.reset({
        title: '',
        url: '',
        description: '',
        categoryId: '',
        creatorId: '',
        thumbnailUrl: '',
        tags: '',
      });
    },
    onError: (error: Error) => {
      console.error('Error creating cast:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateCastMutation = useMutation({
    mutationFn: async ({ castId, data }: { castId: number; data: any }) => {
      const tagsArray = typeof data.tags === 'string'
        ? data.tags.split(',').map((t: string) => t.trim())
        : data.tags;
      
      // Enhanced debugging for thumbnailUrl
      console.log('Updating cast with data:', data);
      console.log('thumbnailUrl before JSON.stringify:', data.thumbnailUrl);
      
      // Create the payload explicitly for better debugging
      const payload = {
        ...data,
        tags: tagsArray,
        categoryId: data.categoryId ? parseInt(String(data.categoryId)) : null,
        creatorId: data.creatorId ? parseInt(String(data.creatorId)) : null,
        thumbnailUrl: data.thumbnailUrl || null, // Explicitly include thumbnailUrl
      };
      
      console.log('Final payload being sent to server:', payload);
      console.log('thumbnailUrl in final payload:', payload.thumbnailUrl);
      
      const jsonBody = JSON.stringify(payload);
      console.log('JSON body being sent:', jsonBody);
      
      const response = await fetch(`/api/admin/casts/${castId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: jsonBody,
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error response:', errorText);
        throw new Error(errorText);
      }
      
      const responseData = await response.json();
      console.log('Server response:', responseData);
      return responseData;
    },
    onSuccess: (data) => {
      console.log('Successfully updated cast:', data);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/casts'] });
      toast({
        title: "Success",
        description: "Cast updated successfully",
      });
    },
    onError: (error: Error) => {
      console.error('Error updating cast:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { data: creators } = useQuery({
    queryKey: ['/api/creators'],
  });

  const uploadThumbnailMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('thumbnail', file);

      const response = await fetch('/api/upload-thumbnail', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      return response.json();
    },
    onSuccess: (data) => {
      form.setValue('thumbnailUrl', data.url);
      toast({
        title: "Success",
        description: "Thumbnail uploaded successfully",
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

  const bulkImportMutation = useMutation({
    mutationFn: async (videos: string[][]) => {
      const response = await fetch('/api/admin/casts/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ videos }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/casts'] });
      toast({
        title: 'Bulk Import Complete',
        description: `Successfully imported ${data.success.length} videos. ${data.failed.length} failed.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const form = useForm<FormData>({
    resolver: zodResolver(castSchema),
    defaultValues: {
      title: '',
      url: '',
      description: '',
      categoryId: '',
      creatorId: '',
      thumbnailUrl: '',
      tags: '',
    },
  });

  const totalPages = data ? Math.ceil(data.total / Number(perPage)) : 0;

  const handleCreateCast = (data: FormData) => {
    createCastMutation.mutate(data);
  };

  const handleDeleteCast = (castId: number) => {
    deleteCastMutation.mutate(castId);
  };

  const handleUpdateCast = (castId: number, data: any) => {
    console.log('handleUpdateCast called with data:', data);
    console.log('thumbnailUrl being sent to mutation:', data.thumbnailUrl);
    
    // Make sure data is processed as a regular object, not FormData
    updateCastMutation.mutate({ 
      castId, 
      data: {
        ...data,
        thumbnailUrl: data.thumbnailUrl || null, // Ensure thumbnailUrl is explicitly included
      } 
    });
  };

  const toggleSort = (field: 'createdAt' | 'title' | 'likes') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      console.log('Form watch triggered:', name, value);
      if (name === 'url' && value.url) {
        const videoUrl = value.url;
        console.log('URL changed:', videoUrl);

        try {
          const videoInfo = extractVideoId(videoUrl);
          console.log('Video info:', videoInfo);

          if (videoInfo) {
            setIsMetadataLoading(true);
            fetch(`/api/video-metadata?platform=${videoInfo.platform}&id=${videoInfo.id}`, {
              credentials: 'include',
            })
              .then(res => {
                if (!res.ok) throw new Error('Failed to fetch metadata');
                return res.json();
              })
              .then(metadata => {
                console.log('Fetched metadata:', metadata);
                if (metadata.title) {
                  form.setValue('title', metadata.title, { shouldDirty: true });
                }
                if (metadata.description) {
                  form.setValue('description', metadata.description, { shouldDirty: true });
                }
                if (metadata.thumbnailUrl) {
                  form.setValue('thumbnailUrl', metadata.thumbnailUrl, { shouldDirty: true });
                }
                toast({
                  title: "Success",
                  description: "Video metadata fetched successfully",
                });
              })
              .catch(error => {
                console.error('Metadata fetch error:', error);
                toast({
                  title: "Error",
                  description: error.message,
                  variant: "destructive",
                });
              })
              .finally(() => {
                setIsMetadataLoading(false);
              });
          }
        } catch (error) {
          console.error('URL processing error:', error);
          toast({
            title: "Error",
            description: "Invalid video URL",
            variant: "destructive",
          });
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [form, toast]);

  return (
    <div className="space-y-4">
      {/* Mobile-optimized controls section */}
      <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
        {/* Search and filters - Stack on mobile */}
        <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:space-y-0 sm:gap-2">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search casts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 w-full sm:w-[200px] md:w-[250px]"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row">
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
            >
              <SelectTrigger className="w-full sm:w-[140px] md:w-[180px]">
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
              <SelectTrigger className="w-full sm:w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 per page</SelectItem>
                <SelectItem value="25">25 per page</SelectItem>
                <SelectItem value="50">50 per page</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Action buttons - Full width on mobile */}
        <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Add Cast
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Cast</DialogTitle>
                <DialogDescription>
                  Create a new cast entry. Enter a YouTube or TikTok URL to auto-fill details.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(handleCreateCast)} className="space-y-4">
                <div className="grid w-full gap-4">
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="url">URL</Label>
                    <div className="relative">
                      <Input
                        id="url"
                        {...form.register("url", {
                          onChange: (e) => {
                            const videoUrl = e.target.value;
                            try {
                              const videoInfo = extractVideoId(videoUrl);
                              if (videoInfo) {
                                setIsMetadataLoading(true);
                                fetch(`/api/video-metadata?platform=${videoInfo.platform}&id=${videoInfo.id}`, {
                                  credentials: 'include',
                                })
                                .then(res => {
                                  if (!res.ok) throw new Error('Failed to fetch metadata');
                                  return res.json();
                                })
                                .then(metadata => {
                                  if (metadata.title) {
                                    form.setValue('title', metadata.title, { shouldDirty: true });
                                  }
                                  if (metadata.description) {
                                    form.setValue('description', metadata.description, { shouldDirty: true });
                                  }
                                  if (metadata.thumbnailUrl) {
                                    form.setValue('thumbnailUrl', metadata.thumbnailUrl, { shouldDirty: true });
                                    
                                    // Update thumbnail preview
                                    const thumbnailPreview = document.querySelector('#thumbnail-preview') as HTMLImageElement;
                                    if (thumbnailPreview) {
                                      thumbnailPreview.src = metadata.thumbnailUrl;
                                      thumbnailPreview.style.display = 'block';
                                    }
                                  }
                                  
                                  toast({
                                    title: "Success",
                                    description: "Video metadata fetched successfully",
                                  });
                                })
                                .catch(error => {
                                  console.error('Metadata fetch error:', error);
                                  toast({
                                    title: "Error",
                                    description: error.message,
                                    variant: "destructive",
                                  });
                                })
                                .finally(() => {
                                  setIsMetadataLoading(false);
                                });
                              }
                            } catch (error) {
                              console.error('URL processing error:', error);
                              toast({
                                title: "Error",
                                description: "Invalid video URL",
                                variant: "destructive",
                              });
                            }
                          }
                        })}
                      />
                      {isMetadataLoading && (
                        <Loader2 className="absolute right-2 top-2 h-4 w-4 animate-spin" />
                      )}
                    </div>
                    {form.formState.errors.url && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.url.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="creatorId">Creator</Label>
                    <Select
                      value={form.watch("creatorId")}
                      onValueChange={(value) => form.setValue("creatorId", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a creator" />
                      </SelectTrigger>
                      <SelectContent>
                        {creators?.map((creator) => (
                          <SelectItem key={creator.id} value={String(creator.id)}>
                            {creator.creator_channel_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.creatorId && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.creatorId.message}
                      </p>
                    )}
                  </div>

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
                  </div>

                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="create-tags">Tags (comma separated)</Label>
                    <Input
                      id="create-tags"
                      {...form.register("tags")}
                      placeholder="fishing, tutorial, tips"
                    />
                  </div>

                  <div className="flex flex-col space-y-1.5">
                    <Label>Thumbnail</Label>
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img
                          id="thumbnail-preview"
                          src={form.watch("thumbnailUrl") || ''}
                          alt="Thumbnail preview"
                          className="h-20 w-32 object-cover rounded"
                          style={{ display: form.watch("thumbnailUrl") ? 'block' : 'none' }}
                        />
                        {/* Hidden input for the actual thumbnail URL that gets submitted */}
                        <Input
                          type="hidden"
                          {...form.register("thumbnailUrl")}
                        />
                      </div>
                      <label className="cursor-pointer">
                        <Input
                          id="thumbnail-file-upload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              uploadThumbnailMutation.mutate(file, {
                                onSuccess: (data) => {
                                  const thumbnailPreview = document.querySelector('#thumbnail-preview') as HTMLImageElement;
                                  if (thumbnailPreview) {
                                    thumbnailPreview.src = data.url;
                                    thumbnailPreview.style.display = 'block';
                                  }
                                  form.setValue("thumbnailUrl", data.url, { shouldDirty: true });
                                }
                              });
                            }
                          }}
                        />
                        <div className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-gray-50">
                          {uploadThumbnailMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          <span>
                            {uploadThumbnailMutation.isPending 
                              ? "Uploading..." 
                              : "Upload Thumbnail"}
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="submit"
                    disabled={createCastMutation.isPending || isMetadataLoading}
                  >
                    {createCastMutation.isPending ? "Creating..." : "Create Cast"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileJson className="mr-2 h-4 w-4" />
                Bulk Import
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Bulk Import Videos</DialogTitle>
                <DialogDescription>
                  Paste a JSON array of YouTube video IDs to import them in bulk.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={(e) => {
                e.preventDefault();
                const jsonInput = e.currentTarget.videoIds.value;
                const creatorId = e.currentTarget.creatorId.value;
                try {
                  const data = JSON.parse(jsonInput);
                  if (!data.videos || !Array.isArray(data.videos)) {
                    throw new Error("Invalid JSON format. Expected {videos: string[]}");
                  }

                  bulkImportMutation.mutate({
                    videos: data.videos,
                    creatorId: creatorId ? parseInt(creatorId) : null
                  });
                } catch (error) {
                  toast({
                    title: 'Invalid JSON',
                    description: 'Please provide valid JSON data',
                    variant: 'destructive',
                  });
                }
              }} className="space-y-4">
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="creatorId">Creator</Label>
                  <Select name="creatorId">
                    <SelectTrigger>
                      <SelectValue placeholder="Select a creator" />
                    </SelectTrigger>
                    <SelectContent>
                      {creators?.map((creator) => (
                        <SelectItem key={creator.id} value={String(creator.id)}>
                          {creator.creator_channel_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid w-full gap-4">
                  <div className="flex flex-col space-y-1.5">
                    <Label htmlFor="videoIds">Video IDs JSON</Label>
                    <Textarea
                      id="videoIds"
                      name="videoIds"
                      placeholder='{"videos": [["videoId1", "videoId2", "videoId3"]]}'
                      className="min-h-[200px] font-mono"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="submit"
                    disabled={bulkImportMutation.isPending}
                  >
                    {bulkImportMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      'Import Videos'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Desktop Table View - Hidden on small screens */}
      <div className="border rounded-lg hidden md:block">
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
                      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>Edit Cast</DialogTitle>
                          <DialogDescription>
                            Make changes to the cast information here.
                          </DialogDescription>
                        </DialogHeader>
                        <form 
                          data-cast-id={cast.id}
                          id={`cast-form-${cast.id}`}
                          onSubmit={(e) => {
                          e.preventDefault();
                          const formData = new FormData(e.currentTarget);
                          const tags = formData.get('tags') as string;
                          
                          // Enhanced debugging for thumbnail handling
                          console.log('Form element ID we are looking for:', `edit-thumbnail-url-${cast.id}`);
                          
                          // Look for the element by ID
                          const thumbnailInputById = document.getElementById(`edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                          console.log('Thumbnail input by ID:', thumbnailInputById);
                          
                          // Also try querySelector as backup
                          const thumbnailInputByQuery = document.querySelector(`#edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                          console.log('Thumbnail input by querySelector:', thumbnailInputByQuery);
                          
                          // Get the form's thumbnailUrl input value directly
                          const formThumbnailUrl = formData.get('thumbnailUrl');
                          console.log('thumbnailUrl from FormData:', formThumbnailUrl);
                          
                          // Determine final thumbnailUrl value with proper fallbacks
                          const thumbnailUrl = (thumbnailInputById?.value || thumbnailInputByQuery?.value || formThumbnailUrl || cast.thumbnailUrl) as string;
                          
                          console.log('Final thumbnailUrl value for submission:', thumbnailUrl);
                          console.log('Original cast.thumbnailUrl:', cast.thumbnailUrl);

                          handleUpdateCast(cast.id, {
                            title: formData.get('title') as string,
                            description: formData.get('description') as string,
                            url: formData.get('url') as string,
                            categoryId: formData.get('categoryId') as string,
                            creatorId: formData.get('creatorId') as string,
                            thumbnailUrl: thumbnailUrl, // Use the determined value
                            tags: tags ? tags.split(',').map(t => t.trim()) : undefined,
                          });
                        }} className="space-y-4">
                          <div className="grid w-full gap-4">
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor={`edit-title-${cast.id}`}>Title</Label>
                              <Input
                                id={`edit-title-${cast.id}`}
                                name="title"
                                defaultValue={cast.title}
                                required
                              />
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor="creatorId">Creator</Label>
                              <Select
                                name="creatorId"
                                defaultValue={String(cast.creatorId)}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a creator" />
                                </SelectTrigger>
                                <SelectContent>
                                  {creators?.map((creator) => (
                                    <SelectItem key={creator.id} value={String(creator.id)}>
                                      {creator.creator_channel_name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <div className="flex justify-between items-center mb-1">
                                <Label htmlFor="url">URL</Label>
                                <Button 
                                  type="button" 
                                  variant="outline" 
                                  size="sm"
                                  className="h-8"
                                  onClick={() => {
                                    const urlInput = document.querySelector(`#edit-url-${cast.id}`) as HTMLInputElement;
                                    if (urlInput && urlInput.value) {
                                      setCurrentEditCast(cast.id);
                                      setEditMetadataLoading(true);
                                      
                                      // Step 1: Clear thumbnail in the form
                                      const thumbnailInput = document.querySelector(`#edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                                      const thumbnailPreview = document.querySelector(`#edit-thumbnail-preview-${cast.id}`) as HTMLImageElement;
                                      
                                      if (thumbnailInput) {
                                        thumbnailInput.value = '';
                                        const event = new Event('input', { bubbles: true });
                                        thumbnailInput.dispatchEvent(event);
                                        console.log('Cleared thumbnailUrl input before fetching metadata');
                                      }
                                      
                                      if (thumbnailPreview) {
                                        thumbnailPreview.style.display = 'none';
                                      }
                                      
                                      // Step 2: Clear thumbnail in database by updating with empty string
                                      fetch(`/api/admin/casts/${cast.id}/clear-thumbnail`, {
                                        method: 'POST',
                                        credentials: 'include',
                                        headers: {
                                          'Content-Type': 'application/json'
                                        }
                                      })
                                      .then(response => {
                                        if (!response.ok) throw new Error('Failed to clear thumbnail');
                                        console.log('Cleared thumbnail in database');
                                      })
                                      .catch(error => {
                                        console.error('Error clearing thumbnail:', error);
                                      });
                                      
                                      try {
                                        const videoInfo = extractVideoId(urlInput.value);
                                        if (videoInfo) {
                                          fetch(`/api/video-metadata?platform=${videoInfo.platform}&id=${videoInfo.id}`, {
                                            credentials: 'include',
                                          })
                                          .then(res => {
                                            if (!res.ok) throw new Error('Failed to fetch metadata');
                                            return res.json();
                                          })
                                          .then(metadata => {
                                            const titleInput = document.querySelector(`#edit-title-${cast.id}`) as HTMLInputElement;
                                            const descriptionInput = document.querySelector(`#edit-description-${cast.id}`) as HTMLTextAreaElement;
                                            const thumbnailPreview = document.querySelector(`#edit-thumbnail-preview-${cast.id}`) as HTMLImageElement;
                                            const thumbnailInput = document.querySelector(`#edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                                            
                                            if (titleInput && metadata.title) {
                                              titleInput.value = metadata.title;
                                            }
                                            
                                            if (descriptionInput && metadata.description) {
                                              descriptionInput.value = metadata.description;
                                            }
                                            
                                            if (metadata.thumbnailUrl) {
                                              console.log('Got new thumbnailUrl from metadata:', metadata.thumbnailUrl);
                                              console.log('Platform type:', metadata.platform);
                                              
                                              if (thumbnailInput) {
                                                thumbnailInput.value = metadata.thumbnailUrl;
                                                
                                                // Create a change event to ensure React form state is updated too
                                                const event = new Event('input', { bubbles: true });
                                                thumbnailInput.dispatchEvent(event);
                                                console.log('Updated thumbnailUrl input with event dispatch');
                                              }
                                              
                                              if (thumbnailPreview) {
                                                thumbnailPreview.src = metadata.thumbnailUrl;
                                                thumbnailPreview.style.display = 'block';
                                                console.log('Updated thumbnail preview image');
                                              }
                                            }
                                            
                                            // Step 4: Auto-save the updated data
                                            // Use a direct approach without relying on form data
                                            try {
                                              // Directly construct data from form elements
                                              const titleValue = titleInput?.value || metadata.title || '';
                                              const descriptionValue = descriptionInput?.value || metadata.description || '';
                                              const categorySelect = document.querySelector(`form select[name="categoryId"]`) as HTMLSelectElement;
                                              const creatorSelect = document.querySelector(`form select[name="creatorId"]`) as HTMLSelectElement;
                                              const tagsInput = document.querySelector(`#edit-tags-${cast.id}`) as HTMLInputElement;
                                              
                                              console.log('Found form elements:', {
                                                titleInput: !!titleInput,
                                                descriptionInput: !!descriptionInput,
                                                categorySelect: !!categorySelect,
                                                creatorSelect: !!creatorSelect,
                                                tagsInput: !!tagsInput
                                              });

                                              // Transform tags from comma-separated string to array for database
                                              const tagsValue = tagsInput?.value || '';
                                              const tagsArray = tagsValue.split(',').map(tag => tag.trim()).filter(tag => tag !== '');
                                              
                                              const castData = {
                                                title: titleValue,
                                                description: descriptionValue,
                                                url: urlInput.value,
                                                categoryId: categorySelect?.value || String(cast.categoryId || ''),
                                                creatorId: creatorSelect?.value || String(cast.creatorId || ''),
                                                thumbnailUrl: metadata.thumbnailUrl,
                                                tags: tagsArray // Now passing as array as required by the schema
                                              };
                                              
                                              console.log('Auto-saving cast data:', castData);
                                              
                                              // Make the API request to update the cast
                                              fetch(`/api/admin/casts/${cast.id}`, {
                                                method: 'PUT',
                                                headers: {
                                                  'Content-Type': 'application/json'
                                                },
                                                body: JSON.stringify(castData),
                                                credentials: 'include'
                                              })
                                              .then(response => {
                                                if (!response.ok) throw new Error('Failed to save cast');
                                                return response.json();
                                              })
                                              .then(updatedCast => {
                                                console.log('Cast auto-saved successfully:', updatedCast);
                                                toast({
                                                  title: "Success",
                                                  description: "Metadata applied and cast updated successfully",
                                                });
                                                
                                                // Step 5: Close the modal
                                                const closeButton = document.querySelector(`button[data-dialog-close][aria-label="Close"]`);
                                                if (closeButton) {
                                                  (closeButton as HTMLButtonElement).click();
                                                  console.log('Closed the edit dialog');
                                                } else {
                                                  // Try alternative selector
                                                  const dialogContent = document.querySelector(`div[role="dialog"]`);
                                                  const dialogCloseBtn = dialogContent?.querySelector('button[data-dialog-close]');
                                                  if (dialogCloseBtn) {
                                                    (dialogCloseBtn as HTMLButtonElement).click();
                                                    console.log('Closed the dialog using alternative method');
                                                  }
                                                }
                                                
                                                // Refresh the casts list
                                                refetch();
                                              })
                                              .catch(error => {
                                                console.error('Error auto-saving cast:', error);
                                                toast({
                                                  title: "Error",
                                                  description: "Failed to auto-save the cast",
                                                  variant: "destructive"
                                                });
                                              });
                                            } catch (error) {
                                              console.error('Auto-save error:', error);
                                              toast({
                                                title: "Success",
                                                description: "Video metadata re-fetched successfully, but auto-save failed",
                                              });
                                            }
                                          })
                                          .catch(error => {
                                            console.error('Metadata fetch error:', error);
                                            toast({
                                              title: "Error",
                                              description: error.message,
                                              variant: "destructive",
                                            });
                                          })
                                          .finally(() => {
                                            setEditMetadataLoading(false);
                                          });
                                        }
                                      } catch (error) {
                                        console.error('URL processing error:', error);
                                        toast({
                                          title: "Error",
                                          description: "Invalid video URL",
                                          variant: "destructive",
                                        });
                                        setEditMetadataLoading(false);
                                      }
                                    } else {
                                      toast({
                                        title: "Error",
                                        description: "Please enter a URL first",
                                        variant: "destructive",
                                      });
                                    }
                                  }}
                                  disabled={editMetadataLoading && currentEditCast === cast.id}
                                >
                                  {editMetadataLoading && currentEditCast === cast.id ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      Re-pulling...
                                    </>
                                  ) : (
                                    <>
                                      <RefreshCw className="mr-2 h-4 w-4" />
                                      Re-pull Metadata
                                    </>
                                  )}
                                </Button>
                              </div>
                              <div className="relative">
                                <Input
                                  id={`edit-url-${cast.id}`}
                                  name="url"
                                  defaultValue={cast.url}
                                  onChange={(e) => {
                                    const videoUrl = e.target.value;
                                    setCurrentEditCast(cast.id);
                                    
                                    // Clear thumbnailUrl when URL changes
                                    const thumbnailInput = document.querySelector(`#edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                                    if (thumbnailInput) {
                                      thumbnailInput.value = '';
                                      const event = new Event('input', { bubbles: true });
                                      thumbnailInput.dispatchEvent(event);
                                    }
                                    
                                    try {
                                      const videoInfo = extractVideoId(videoUrl);
                                      if (videoInfo) {
                                        setEditMetadataLoading(true);
                                        fetch(`/api/video-metadata?platform=${videoInfo.platform}&id=${videoInfo.id}`, {
                                          credentials: 'include',
                                        })
                                          .then(res => {
                                            if (!res.ok) throw new Error('Failed to fetch metadata');
                                            return res.json();
                                          })
                                          .then(metadata => {
                                            const titleInput = document.querySelector(`#edit-title-${cast.id}`) as HTMLInputElement;
                                            const descriptionInput = document.querySelector(`#edit-description-${cast.id}`) as HTMLTextAreaElement;
                                            const thumbnailPreview = document.querySelector(`#edit-thumbnail-preview-${cast.id}`) as HTMLImageElement;
                                            
                                            if (titleInput && metadata.title) {
                                              titleInput.value = metadata.title;
                                            }
                                            
                                            if (descriptionInput && metadata.description) {
                                              descriptionInput.value = metadata.description;
                                            }
                                            
                                            // Always update thumbnail regardless of preview element
                                            if (metadata.thumbnailUrl) {
                                              // Update hidden input for thumbnail URL
                                              const thumbnailInput = document.querySelector(`#edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                                              if (thumbnailInput) {
                                                console.log('Got new thumbnailUrl from metadata API:', metadata.thumbnailUrl);
                                                console.log('URL platform type:', metadata.platform);
                                                
                                                thumbnailInput.value = metadata.thumbnailUrl;
                                                console.log('Updated thumbnailUrl input to:', metadata.thumbnailUrl);
                                                
                                                // Create a change event to ensure React form state is updated too
                                                const event = new Event('input', { bubbles: true });
                                                thumbnailInput.dispatchEvent(event);
                                                console.log('Dispatched input event to update form state');
                                              } else {
                                                console.error('Could not find thumbnail input element');
                                              }
                                              
                                              // Update thumbnail preview if it exists
                                              if (thumbnailPreview) {
                                                thumbnailPreview.src = metadata.thumbnailUrl;
                                                thumbnailPreview.style.display = 'block';
                                                console.log('Updated thumbnail preview with new URL');
                                              }
                                            }
                                            
                                            toast({
                                              title: "Success",
                                              description: "Video metadata fetched successfully",
                                            });
                                          })
                                          .catch(error => {
                                            console.error('Metadata fetch error:', error);
                                            toast({
                                              title: "Error",
                                              description: error.message,
                                              variant: "destructive",
                                            });
                                          })
                                          .finally(() => {
                                            setEditMetadataLoading(false);
                                          });
                                      }
                                    } catch (error) {
                                      console.error('URL processing error:', error);
                                      toast({
                                        title: "Error",
                                        description: "Invalid video URL",
                                        variant: "destructive",
                                      });
                                    }
                                  }}
                                  required
                                />
                                {editMetadataLoading && currentEditCast === cast.id && (
                                  <Loader2 className="absolute right-2 top-2 h-4 w-4 animate-spin" />
                                )}
                              </div>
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
                              <Label htmlFor={`edit-description-${cast.id}`}>Description</Label>
                              <Textarea
                                id={`edit-description-${cast.id}`}
                                name="description"
                                defaultValue={cast.description || ''}
                              />
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <Label htmlFor={`edit-tags-${cast.id}`}>Tags (comma separated)</Label>
                              <Input
                                id={`edit-tags-${cast.id}`}
                                name="tags"
                                defaultValue={cast.tags || ''}
                                placeholder="fishing, tutorial, tips"
                              />
                            </div>
                            <div className="flex flex-col space-y-1.5">
                              <Label>Thumbnail</Label>
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <img
                                    id={`edit-thumbnail-preview-${cast.id}`}
                                    src={cast.thumbnailUrl || ''}
                                    alt="Thumbnail preview"
                                    className="h-20 w-32 object-cover rounded"
                                    style={{ display: cast.thumbnailUrl ? 'block' : 'none' }}
                                  />
                                  <Input
                                    id={`edit-thumbnail-url-${cast.id}`}
                                    type="hidden"
                                    name="thumbnailUrl"
                                    defaultValue={cast.thumbnailUrl || ''}
                                  />
                                </div>
                                <label className="cursor-pointer">
                                  <Input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const thumbnailPreview = document.querySelector(`#edit-thumbnail-preview-${cast.id}`) as HTMLImageElement;
                                        const thumbnailInput = document.querySelector(`#edit-thumbnail-url-${cast.id}`) as HTMLInputElement;
                                        
                                        // Upload the file
                                        uploadThumbnailMutation.mutate(file, {
                                          onSuccess: (data) => {
                                            if (thumbnailPreview) {
                                              thumbnailPreview.src = data.url;
                                              thumbnailPreview.style.display = 'block';
                                            }
                                            if (thumbnailInput) {
                                              thumbnailInput.value = data.url;
                                              // Create a change event to ensure React form state is updated too
                                              const event = new Event('input', { bubbles: true });
                                              thumbnailInput.dispatchEvent(event);
                                              console.log('Updated thumbnailUrl from file upload to:', data.url);
                                            }
                                          }
                                        });
                                      }
                                    }}
                                  />
                                  <div className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-gray-50">
                                    {uploadThumbnailMutation.isPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Upload className="h-4 w-4" />
                                    )}
                                    <span>
                                      {uploadThumbnailMutation.isPending 
                                        ? "Uploading..." 
                                        : "Upload Thumbnail"}
                                    </span>
                                  </div>
                                </label>
                              </div>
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
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={async () => {
                        const featuredCasts = await fetch('/api/admin/featured-casts', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          credentials: 'include',
                          body: JSON.stringify({
                            featuredCasts: [{castId: cast.id}]
                          })
                        });
                        
                        if (featuredCasts.ok) {
                          toast({
                            title: "Success",
                            description: "Cast featured status updated",
                          });
                          refetch();
                        }
                      }}
                    >
                      <Video className={`h-4 w-4 ${cast.isFeatured ? 'text-primary' : 'text-gray-400'}`} />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      
      {/* Mobile Card View - Only visible on small screens */}
      <div className="block md:hidden space-y-4">
        {isLoading ? (
          <div className="h-24 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : data?.casts.length === 0 ? (
          <div className="text-center py-10 border rounded-lg">
            <p className="text-muted-foreground">No casts found</p>
          </div>
        ) : (
          data?.casts.map((cast) => (
            <Card key={cast.id} className="overflow-hidden">
              <div className="flex flex-col">
                {/* Thumbnail and Title Section */}
                <div className="flex p-4 gap-3">
                  {cast.thumbnailUrl ? (
                    <img
                      src={cast.thumbnailUrl}
                      alt={cast.title}
                      className="h-16 w-20 object-cover rounded"
                    />
                  ) : (
                    <div className="h-16 w-20 bg-muted rounded flex items-center justify-center">
                      <Video className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-medium text-sm line-clamp-2">{cast.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {cast.creator?.creator_channel_name || 'Unknown'}
                    </p>
                    {cast.category && (
                      <Badge variant="outline" className="mt-1">
                        {cast.category.name}
                      </Badge>
                    )}
                  </div>
                </div>
                
                {/* Stats Row */}
                <div className="grid grid-cols-2 px-4 py-2 border-t text-sm">
                  <div className="flex items-center">
                    <CalendarIcon className="mr-1.5 h-3 w-3 opacity-70" />
                    <span>
                      {cast.createdAt ? format(new Date(cast.createdAt), 'MMM d, yyyy') : 'Unknown'}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <ThumbsUp className="mr-1.5 h-3 w-3 opacity-70" />
                    <span>{cast.likes || 0} likes</span>
                  </div>
                </div>
                
                {/* Actions Row */}
                <div className="flex justify-between px-4 py-2 border-t bg-muted/50">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <Pencil className="h-3.5 w-3.5 mr-1" />
                        Edit
                      </Button>
                    </DialogTrigger>
                    {/* Use the same dialog content as desktop view */}
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Edit Cast</DialogTitle>
                        <DialogDescription>
                          Make changes to the cast information here.
                        </DialogDescription>
                      </DialogHeader>
                      {/* This references the same form structure as desktop view */}
                    </DialogContent>
                  </Dialog>
                  
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" asChild>
                      <a
                        href={cast.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-3.5 w-3.5 mr-1" />
                        View
                      </a>
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const featuredCasts = await fetch('/api/admin/featured-casts', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          credentials: 'include',
                          body: JSON.stringify({
                            featuredCasts: [{castId: cast.id}]
                          })
                        });
                        
                        if (featuredCasts.ok) {
                          toast({
                            title: "Success",
                            description: "Cast featured status updated",
                          });
                          refetch();
                        }
                      }}
                    >
                      <Video className={`h-3.5 w-3.5 mr-1 ${cast.isFeatured ? 'text-primary' : 'text-gray-400'}`} />
                      Feature
                    </Button>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive">
                          <Trash className="h-3.5 w-3.5 mr-1" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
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
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-4">
          <Button
            variant="default"
            onClick={() => {
              console.log(`Setting page from ${page} to ${Math.max(1, page - 1)}`);
              setPage(p => {
                const newPage = Math.max(1, p - 1);
                console.log(`Page changed from ${p} to ${newPage}`);
                return newPage;
              });
              // Force a refetch after state update
              setTimeout(() => {
                console.log("Forcing refetch after page change");
                refetch();
              }, 100);
            }}
            disabled={page === 1}
            className="w-full sm:w-auto"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            <span className="sm:inline">Previous</span>
          </Button>
          
          <div className="text-sm px-4 py-2 bg-muted rounded-md text-center">
            <span className="hidden sm:inline">Page </span>
            {page} of {totalPages}
            <span className="block sm:inline sm:ml-1 text-xs sm:text-sm text-muted-foreground">
              (Total: {data?.total || 0})
            </span>
          </div>
          
          <Button
            variant="default"
            onClick={() => {
              console.log(`Setting page from ${page} to ${Math.min(totalPages, page + 1)}`);
              setPage(p => {
                const newPage = Math.min(totalPages, p + 1);
                console.log(`Page changed from ${p} to ${newPage}`);
                return newPage;
              });
              // Force a refetch after state update
              setTimeout(() => {
                console.log("Forcing refetch after page change");
                refetch();
              }, 100);
            }}
            disabled={page === totalPages}
            className="w-full sm:w-auto"
          >
            <span className="sm:inline">Next</span>
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}