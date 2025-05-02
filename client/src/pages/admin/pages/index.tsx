import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Loader2, MoreHorizontal, Eye, Edit, Trash, FileText, Plus } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import AdminLayout from '@/components/layouts/AdminLayout';

interface CmsPage {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  pageBlocks: any[] | null;
  permissions: {
    id: number;
    pageId: number;
    adminAccess: boolean;
    creatorAccess: boolean;
    userAccess: boolean;
    guestAccess: boolean;
  };
  creator: {
    id: number;
    username: string;
    avatarUrl: string | null;
  };
}

export default function CmsPagesAdmin() {
  const [, setLocation] = useLocation();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pageToDelete, setPageToDelete] = useState<CmsPage | null>(null);

  const { data: pages, isLoading, error, refetch } = useQuery<CmsPage[]>({
    queryKey: ['/api/cms'],
    retry: 1,
  });

  // Handle deleting a page
  const handleDeletePage = async () => {
    if (!pageToDelete) return;
    
    try {
      await apiRequest('DELETE', `/api/cms/${pageToDelete.id}`);
      
      toast({
        title: 'Page deleted',
        description: 'The page has been deleted successfully.',
      });
      
      // Refetch the pages list
      queryClient.invalidateQueries({ queryKey: ['/api/cms'] });
      setDeleteDialogOpen(false);
      setPageToDelete(null);
    } catch (error) {
      console.error('Error deleting page:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete the page. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Handle toggling page active status
  const handleToggleActive = async (page: CmsPage) => {
    try {
      const updatedPage = {
        ...page,
        isActive: !page.isActive
      };
      
      await apiRequest('PUT', `/api/cms/${page.id}`, updatedPage);
      
      toast({
        title: `Page ${page.isActive ? 'deactivated' : 'activated'}`,
        description: `The page "${page.title}" has been ${page.isActive ? 'deactivated' : 'activated'}.`,
      });
      
      // Refetch the pages list
      queryClient.invalidateQueries({ queryKey: ['/api/cms'] });
    } catch (error) {
      console.error('Error updating page:', error);
      toast({
        title: 'Error',
        description: 'Failed to update the page status. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Check if the user has permissions to manage CMS
  if (error) {
    return (
      <AdminLayout>
        <Card>
          <CardHeader>
            <CardTitle>Pages</CardTitle>
            <CardDescription>Manage CMS pages and content</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Permission Error</h3>
              <p className="text-muted-foreground mt-2">
                You don't have permission to manage CMS pages.
              </p>
            </div>
          </CardContent>
        </Card>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>CMS Pages</CardTitle>
            <CardDescription>Manage website pages and content</CardDescription>
          </div>
          <Button onClick={() => setLocation('/admin/pages/new')}>
            <Plus className="h-4 w-4 mr-2" />
            Create Page
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !pages || pages.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">No Pages Found</h3>
              <p className="text-muted-foreground mt-2">
                You haven't created any CMS pages yet.
              </p>
              <Button 
                className="mt-4" 
                variant="outline"
                onClick={() => setLocation('/admin/pages/new')}
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Page
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Access</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead className="w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pages.map((page) => (
                    <TableRow key={page.id}>
                      <TableCell>
                        <div className="font-medium truncate max-w-[200px]">
                          {page.title}
                        </div>
                        {page.description && (
                          <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                            {page.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">
                          /{page.slug}
                        </code>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Switch
                            checked={page.isActive}
                            onCheckedChange={() => handleToggleActive(page)}
                          />
                          <span className={page.isActive ? "text-green-600" : "text-muted-foreground"}>
                            {page.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {page.permissions.adminAccess && (
                            <Badge variant="secondary">Admin</Badge>
                          )}
                          {page.permissions.creatorAccess && (
                            <Badge variant="secondary">Creators</Badge>
                          )}
                          {page.permissions.userAccess && (
                            <Badge variant="secondary">Users</Badge>
                          )}
                          {page.permissions.guestAccess && (
                            <Badge variant="secondary">Public</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {page.creator.avatarUrl ? (
                            <img 
                              src={page.creator.avatarUrl} 
                              alt={page.creator.username} 
                              className="h-6 w-6 rounded-full"
                            />
                          ) : (
                            <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                              <span className="text-xs font-medium">
                                {page.creator.username.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                          <span className="text-sm">{page.creator.username}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => window.open(`/${page.slug}`, '_blank')}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>View Page</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setLocation(`/admin/pages/edit/${page.id}`)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Edit Page</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => window.open(`/${page.slug}`, '_blank')}
                                className="cursor-pointer"
                              >
                                <Eye className="mr-2 h-4 w-4" /> View
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setLocation(`/admin/pages/edit/${page.id}`)}
                                className="cursor-pointer"
                              >
                                <Edit className="mr-2 h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setPageToDelete(page);
                                  setDeleteDialogOpen(true);
                                }}
                                className="text-destructive cursor-pointer focus:text-destructive"
                              >
                                <Trash className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the page "{pageToDelete?.title}". 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePage} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}