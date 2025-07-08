
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, Trash2, Copy, Share } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function MediaLibrary() {
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: media = [], isError, error } = useQuery({
    queryKey: ['media'],
    queryFn: () => fetch('/api/admin/media').then(res => {
      if (!res.ok) throw new Error('Failed to fetch media');
      return res.json();
    })
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name.split('.')[0]); // Default title from filename
      formData.append('rel', 'image');
      formData.append('slug', file.name.split('.')[0].toLowerCase().replace(/[^a-z0-9]/g, '-'));
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Failed to upload file');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['media']);
      toast({
        title: 'Success',
        description: 'Image uploaded successfully'
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to upload image',
        variant: 'destructive'
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => 
      fetch(`/api/admin/media/${id}`, { method: 'DELETE' }).then(res => {
        if (!res.ok) throw new Error('Failed to delete media');
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries(['media']);
      toast({
        title: 'Success',
        description: 'Image deleted successfully'
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete image',
        variant: 'destructive'
      });
    }
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      await uploadMutation.mutateAsync(file);
    } finally {
      setIsUploading(false);
    }
  };

  const copyToClipboard = (path: string) => {
    navigator.clipboard.writeText(`/uploads/media/${path}`);
    toast({
      title: 'Success',
      description: 'Path copied to clipboard'
    });
  };

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Failed to load media: {error instanceof Error ? error.message : 'Unknown error'}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Media Library</h1>
        <div className="relative">
          <Input
            type="file"
            className="absolute inset-0 opacity-0 cursor-pointer"
            onChange={handleUpload}
            accept="image/*"
            disabled={isUploading}
          />
          <Button disabled={isUploading}>
            <Upload className="h-4 w-4 mr-2" />
            {isUploading ? 'Uploading...' : 'Upload Image'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.isArray(media) && media.map((item: any) => (
          <Card key={item.id} className="overflow-hidden">
            <CardContent className="p-0 relative group">
              <img
                src={`/uploads/media/${item.filename}`}
                alt={item.original_name}
                className="w-full h-48 object-cover"
                onClick={() => setSelectedImage(item)}
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copyToClipboard(item.filename)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const url = `${window.location.origin}/uploads/media/${item.filename}`;
                    if (navigator.share) {
                      navigator.share({
                        title: item.title || item.original_name,
                        text: item.caption || '',
                        url: url
                      }).catch(console.error);
                    } else {
                      navigator.clipboard.writeText(url);
                      toast({
                        title: "URL Copied",
                        description: "Image URL has been copied to clipboard"
                      });
                    }
                  }}
                >
                  <Share className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => deleteMutation.mutate(item.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-2xl">
          <DialogTitle>{selectedImage?.original_name}</DialogTitle>
          <img
            src={selectedImage ? `/uploads/media/${selectedImage.filename}` : ''}
            alt={selectedImage?.original_name}
            className="w-full h-auto"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
