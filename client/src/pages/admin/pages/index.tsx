import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import { 
  MoreHorizontal, 
  PlusCircle, 
  Edit, 
  Trash2, 
  Eye, 
  Search, 
  FileText, 
  Link as LinkIcon, 
  ExternalLink, 
  Shield, 
  Calendar 
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import AdminLayout from '@/components/layouts/AdminLayout';
import { PageData } from '@/components/cms/types';
import { apiRequest, queryClient } from '@/lib/queryClient';

export default function PagesAdmin() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Fetch pages
  const { data: pages, isLoading, isError } = useQuery<PageData[]>({
    queryKey: ['/api/cms'],
    queryFn: async () => {
      const response = await fetch('/api/cms');
      if (!response.ok) {
        throw new Error('Failed to fetch pages');
      }
      return response.json();
    },
  });
  
  // Delete page mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest('DELETE', `/api/cms/${id}`);
      if (!response.ok) {
        throw new Error('Failed to delete page');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Page deleted',
        description: 'The page has been deleted successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/cms'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete page',
        variant: 'destructive',
      });
    },
  });
  
  // Toggle page active status mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await apiRequest('PATCH', `/api/cms/${id}/toggle-active`, { isActive });
      if (!response.ok) {
        throw new Error('Failed to update page status');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cms'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update page status',
        variant: 'destructive',
      });
    },
  });
  
  // Delete page confirmation
  const handleDeletePage = (id: number, title: string) => {
    if (window.confirm(`Are you sure you want to delete the page "${title}"? This action cannot be undone.`)) {
      deleteMutation.mutate(id);
    }
  };
  
  // Handle page status toggle
  const handleToggleActive = (id: number, currentStatus: boolean) => {
    toggleActiveMutation.mutate({
      id,
      isActive: !currentStatus,
    });
  };
  
  // Filter pages by search term
  const filteredPages = pages?.filter(page => 
    page.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Pages</h1>
          <Button onClick={() => setLocation('/admin/pages/new')}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Create New Page
          </Button>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Manage Pages</CardTitle>
            <CardDescription>
              Create and manage custom pages for your website.
            </CardDescription>
            <div className="mt-4">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search pages..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-full" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">Error loading pages. Please try again.</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/cms'] })}
                >
                  Retry
                </Button>
              </div>
            ) : filteredPages && filteredPages.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>URL</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Permissions</TableHead>
                      <TableHead className="w-[140px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPages.map((page) => (
                      <TableRow key={page.id}>
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span>{page.title}</span>
                            {page.description && (
                              <span className="text-xs text-muted-foreground truncate max-w-[300px]">
                                {page.description}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <LinkIcon className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-mono">/page/{page.slug}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Switch
                              checked={page.isActive}
                              onCheckedChange={() => handleToggleActive(page.id!, page.isActive)}
                            />
                            <span className={page.isActive ? "text-sm text-green-600 dark:text-green-500" : "text-sm text-muted-foreground"}>
                              {page.isActive ? 'Active' : 'Draft'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {page.permissions?.adminAccess && (
                              <Badge variant="outline" className="bg-blue-100 dark:bg-blue-900 text-xs">Admin</Badge>
                            )}
                            {page.permissions?.creatorAccess && (
                              <Badge variant="outline" className="bg-purple-100 dark:bg-purple-900 text-xs">Creator</Badge>
                            )}
                            {page.permissions?.userAccess && (
                              <Badge variant="outline" className="bg-green-100 dark:bg-green-900 text-xs">User</Badge>
                            )}
                            {page.permissions?.guestAccess && (
                              <Badge variant="outline" className="bg-yellow-100 dark:bg-yellow-900 text-xs">Public</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => window.open(`/page/${page.slug}`, '_blank')}>
                                <Eye className="mr-2 h-4 w-4" />
                                <span>View Page</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setLocation(`/admin/pages/edit/${page.id}`)}>
                                <Edit className="mr-2 h-4 w-4" />
                                <span>Edit Page</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400" 
                                onClick={() => handleDeletePage(page.id!, page.title)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                <span>Delete Page</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="py-12 text-center">
                <FileText className="mx-auto h-12 w-12 text-muted-foreground/60" />
                <h3 className="mt-4 text-lg font-medium">No pages found</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {searchTerm ? 'No pages match your search criteria.' : 'Get started by creating your first page.'}
                </p>
                {searchTerm ? (
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => setSearchTerm('')}
                  >
                    Clear Search
                  </Button>
                ) : (
                  <Button 
                    className="mt-4"
                    onClick={() => setLocation('/admin/pages/new')}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Create New Page
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}