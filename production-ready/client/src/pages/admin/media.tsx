import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Upload, Trash2, Eye, Download, Image, FileText, Music, Video, File } from "lucide-react";
import { format } from "date-fns";

interface MediaFile {
  id: number;
  filename: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string;
  uploaded_by: number;
  url?: string;
  thumbnailUrl?: string;
  category?: 'image' | 'video' | 'audio' | 'document' | 'other';
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (mimeType: string) => {
  if (mimeType.startsWith('image/')) return <Image className="h-4 w-4" />;
  if (mimeType.startsWith('video/')) return <Video className="h-4 w-4" />;
  if (mimeType.startsWith('audio/')) return <Music className="h-4 w-4" />;
  if (mimeType.includes('pdf') || mimeType.includes('document')) return <FileText className="h-4 w-4" />;
  return <File className="h-4 w-4" />;
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'image': return 'bg-green-100 text-green-800';
    case 'video': return 'bg-blue-100 text-blue-800';
    case 'audio': return 'bg-purple-100 text-purple-800';
    case 'document': return 'bg-orange-100 text-orange-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export default function MediaManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null);
  const [uploading, setUploading] = useState(false);

  // Fetch media files
  const { data: mediaFiles = [], isLoading, error } = useQuery({
    queryKey: ['/api/admin/media'],
    queryFn: () => apiRequest('/api/admin/media')
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/media/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/media'] });
      toast({
        title: 'Success',
        description: 'File deleted successfully',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete file',
        variant: 'destructive',
      });
    },
  });

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);

        await apiRequest('/api/admin/media/upload', {
          method: 'POST',
          body: formData,
        });
      }

      queryClient.invalidateQueries({ queryKey: ['/api/admin/media'] });
      setUploadDialogOpen(false);
      toast({
        title: 'Success',
        description: `${files.length} file(s) uploaded successfully`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to upload files',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const getFileCategory = (mimeType: string): 'image' | 'video' | 'audio' | 'document' | 'other' => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('pdf') || mimeType.includes('document') || mimeType.includes('text')) return 'document';
    return 'other';
  };

  const getFileIcon = (category: string) => {
    switch (category) {
      case 'image': return <Image className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      case 'audio': return <Music className="h-4 w-4" />;
      case 'document': return <FileText className="h-4 w-4" />;
      default: return <File className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'image': return 'bg-blue-100 text-blue-800';
      case 'video': return 'bg-purple-100 text-purple-800';
      case 'audio': return 'bg-green-100 text-green-800';
      case 'document': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Ensure mediaFiles is an array before processing
  const safeMediaFiles = Array.isArray(mediaFiles) ? mediaFiles : [];

  // Add category to files and filter
  const filesWithCategory = safeMediaFiles.map((file: MediaFile) => ({
    ...file,
    category: file.category || getFileCategory(file.mime_type)
  }));

  // Filter files by category
  const filteredFiles = selectedCategory === 'all' 
    ? filesWithCategory 
    : filesWithCategory.filter((file: MediaFile) => file.category === selectedCategory);

  // Get category counts
  const categoryCounts = filesWithCategory.reduce((acc: any, file: MediaFile) => {
    const category = file.category || 'other';
    acc[category] = (acc[category] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, { all: 0, image: 0, video: 0, audio: 0, document: 0, other: 0 });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center my-8">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-8">
        <p className="text-red-500">Error loading media files</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Media Manager</h1>
          <p className="text-muted-foreground">Manage uploaded files and media assets</p>
        </div>
        <Button onClick={() => setUploadDialogOpen(true)}>
          <Upload className="mr-2 h-4 w-4" />
          Upload Files
        </Button>
      </div>

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList>
          <TabsTrigger value="all">All ({mediaFiles.length})</TabsTrigger>
          <TabsTrigger value="image">Images ({categoryCounts.image || 0})</TabsTrigger>
          <TabsTrigger value="video">Videos ({categoryCounts.video || 0})</TabsTrigger>
          <TabsTrigger value="audio">Audio ({categoryCounts.audio || 0})</TabsTrigger>
          <TabsTrigger value="document">Documents ({categoryCounts.document || 0})</TabsTrigger>
          <TabsTrigger value="other">Other ({categoryCounts.other || 0})</TabsTrigger>
        </TabsList>

        <TabsContent value={selectedCategory} className="space-y-4">
          {filteredFiles.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No files found</h3>
                <p className="text-muted-foreground mb-4">
                  {selectedCategory === 'all' 
                    ? 'Upload some files to get started'
                    : `No ${selectedCategory} files found`
                  }
                </p>
                <Button onClick={() => setUploadDialogOpen(true)}>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Files
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Media Files</CardTitle>
                <CardDescription>
                  {filteredFiles.length} file(s) in {selectedCategory === 'all' ? 'all categories' : selectedCategory}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>File</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFiles.map((file: MediaFile) => (
                      <TableRow key={file.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            {getFileIcon(file.mime_type)}
                            <div>
                              <p className="font-medium">{file.original_name}</p>
                              <p className="text-sm text-muted-foreground">{file.filename}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getCategoryColor(file.category)}>
                            {file.category}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatFileSize(file.file_size)}</TableCell>
                        <TableCell>
                          {format(new Date(file.uploaded_at), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedFile(file);
                                setPreviewDialogOpen(true);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(file.url, '_blank')}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-500 hover:bg-red-50"
                              onClick={() => deleteMutation.mutate(file.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Files</DialogTitle>
            <DialogDescription>
              Select files to upload to the media library
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="file-upload">Choose Files</Label>
              <Input
                id="file-upload"
                type="file"
                multiple
                onChange={handleFileUpload}
                disabled={uploading}
                className="mt-1"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Supported formats: Images, Videos, Audio, Documents. Max size: 10MB per file.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedFile?.original_name}</DialogTitle>
            <DialogDescription>
              File details and preview
            </DialogDescription>
          </DialogHeader>
          {selectedFile && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium">File name:</p>
                  <p className="text-muted-foreground">{selectedFile.filename}</p>
                </div>
                <div>
                  <p className="font-medium">Original name:</p>
                  <p className="text-muted-foreground">{selectedFile.original_name}</p>
                </div>
                <div>
                  <p className="font-medium">Type:</p>
                  <p className="text-muted-foreground">{selectedFile.mime_type}</p>
                </div>
                <div>
                  <p className="font-medium">Size:</p>
                  <p className="text-muted-foreground">{formatFileSize(selectedFile.file_size)}</p>
                </div>
                <div>
                  <p className="font-medium">Category:</p>
                  <Badge className={getCategoryColor(selectedFile.category)}>
                    {selectedFile.category}
                  </Badge>
                </div>
                <div>
                  <p className="font-medium">Uploaded:</p>
                  <p className="text-muted-foreground">
                    {format(new Date(selectedFile.uploaded_at), 'MMM d, yyyy h:mm a')}
                  </p>
                </div>
              </div>
              
              {selectedFile.category === 'image' && (
                <div className="border rounded-lg p-4">
                  <img 
                    src={selectedFile.url} 
                    alt={selectedFile.original_name}
                    className="max-w-full max-h-96 mx-auto"
                  />
                </div>
              )}
              
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => selectedFile.url && window.open(selectedFile.url, '_blank')}
                  disabled={!selectedFile.url}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  onClick={() => selectedFile.url && navigator.clipboard.writeText(selectedFile.url)}
                  disabled={!selectedFile.url}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy URL
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}