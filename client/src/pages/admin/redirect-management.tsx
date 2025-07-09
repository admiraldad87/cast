import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  ExternalLink,
  BarChart3,
  RefreshCw,
  Settings,
  Activity,
  TrendingUp,
  Link as LinkIcon,
  Power,
  PowerOff
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';

interface Redirect {
  id: number;
  fromPath: string;
  toPath: string;
  statusCode: number;
  isActive: boolean;
  description?: string;
  clickCount: number;
  createdBy?: number;
  createdAt: string;
  updatedAt: string;
}

interface RedirectStats {
  total: number;
  active: number;
  inactive: number;
  totalClicks: number;
}

interface TopRedirect {
  fromPath: string;
  toPath: string;
  clickCount: number;
}

const RedirectManagement: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedRedirects, setSelectedRedirects] = useState<number[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingRedirect, setEditingRedirect] = useState<Redirect | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    fromPath: '',
    toPath: '',
    statusCode: 301,
    description: '',
    isActive: true
  });

  // Fetch redirects
  const { data: redirectsData, isLoading } = useQuery({
    queryKey: ['admin', 'redirects', page, search, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        search,
        status
      });
      const response = await fetch(`/api/admin/redirects?${params}`);
      if (!response.ok) throw new Error('Failed to fetch redirects');
      return response.json();
    }
  });

  // Fetch redirect stats
  const { data: statsData } = useQuery({
    queryKey: ['admin', 'redirects', 'stats'],
    queryFn: async () => {
      const response = await fetch('/api/admin/redirects/stats');
      if (!response.ok) throw new Error('Failed to fetch redirect stats');
      return response.json();
    }
  });

  // Create redirect mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/admin/redirects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create redirect');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'redirects'] });
      toast({ title: 'Success', description: 'Redirect created successfully' });
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Error', 
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  // Update redirect mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await fetch(`/api/admin/redirects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update redirect');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'redirects'] });
      toast({ title: 'Success', description: 'Redirect updated successfully' });
      setIsEditDialogOpen(false);
      setEditingRedirect(null);
      resetForm();
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Error', 
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  // Toggle redirect mutation
  const toggleMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/redirects/${id}/toggle`, {
        method: 'PATCH'
      });
      if (!response.ok) throw new Error('Failed to toggle redirect');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'redirects'] });
      toast({ title: 'Success', description: 'Redirect status updated' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Error', 
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  // Delete redirect mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/redirects/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete redirect');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'redirects'] });
      toast({ title: 'Success', description: 'Redirect deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Error', 
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  // Bulk operation mutation
  const bulkMutation = useMutation({
    mutationFn: async ({ action, ids }: { action: string; ids: number[] }) => {
      const response = await fetch('/api/admin/redirects/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ids })
      });
      if (!response.ok) throw new Error('Failed to perform bulk operation');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'redirects'] });
      toast({ title: 'Success', description: data.message });
      setSelectedRedirects([]);
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Error', 
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  const resetForm = () => {
    setFormData({
      fromPath: '',
      toPath: '',
      statusCode: 301,
      description: '',
      isActive: true
    });
  };

  const handleEdit = (redirect: Redirect) => {
    setEditingRedirect(redirect);
    setFormData({
      fromPath: redirect.fromPath,
      toPath: redirect.toPath,
      statusCode: redirect.statusCode,
      description: redirect.description || '',
      isActive: redirect.isActive
    });
    setIsEditDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editingRedirect) {
      updateMutation.mutate({ id: editingRedirect.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedRedirects(redirectsData?.redirects?.map((r: Redirect) => r.id) || []);
    } else {
      setSelectedRedirects([]);
    }
  };

  const handleSelectRedirect = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedRedirects(prev => [...prev, id]);
    } else {
      setSelectedRedirects(prev => prev.filter(rid => rid !== id));
    }
  };

  const stats: RedirectStats = statsData?.stats || { total: 0, active: 0, inactive: 0, totalClicks: 0 };
  const topRedirects: TopRedirect[] = statsData?.topRedirects || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">301 Redirect Management</h1>
            <p className="text-gray-600 mt-2">Manage URL redirects and track their performance</p>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Redirect
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <LinkIcon className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Redirects</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Power className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active</p>
                  <p className="text-2xl font-bold text-green-600">{stats.active}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <PowerOff className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Inactive</p>
                  <p className="text-2xl font-bold text-red-600">{stats.inactive}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <TrendingUp className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Clicks</p>
                  <p className="text-2xl font-bold text-purple-600">{stats.totalClicks}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Actions */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search redirects..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {selectedRedirects.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => bulkMutation.mutate({ action: 'activate', ids: selectedRedirects })}
                    disabled={bulkMutation.isPending}
                  >
                    Activate Selected
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => bulkMutation.mutate({ action: 'deactivate', ids: selectedRedirects })}
                    disabled={bulkMutation.isPending}
                  >
                    Deactivate Selected
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => bulkMutation.mutate({ action: 'delete', ids: selectedRedirects })}
                    disabled={bulkMutation.isPending}
                  >
                    Delete Selected
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Redirects Table */}
        <Card>
          <CardHeader>
            <CardTitle>URL Redirects</CardTitle>
            <CardDescription>
              Manage and monitor your website redirects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedRedirects.length === redirectsData?.redirects?.length && redirectsData?.redirects?.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                  </TableHead>
                  <TableHead>From Path</TableHead>
                  <TableHead>To Path</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Clicks</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto" />
                      <p className="mt-2 text-gray-500">Loading redirects...</p>
                    </TableCell>
                  </TableRow>
                ) : redirectsData?.redirects?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <p className="text-gray-500">No redirects found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  redirectsData?.redirects?.map((redirect: Redirect) => (
                    <TableRow key={redirect.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedRedirects.includes(redirect.id)}
                          onCheckedChange={(checked) => handleSelectRedirect(redirect.id, checked as boolean)}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-sm">{redirect.fromPath}</TableCell>
                      <TableCell className="font-mono text-sm">
                        <div className="flex items-center gap-2">
                          {redirect.toPath}
                          {redirect.toPath.startsWith('http') && (
                            <ExternalLink className="h-3 w-3 text-gray-400" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={redirect.isActive ? "default" : "secondary"}>
                          {redirect.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{redirect.statusCode}</Badge>
                      </TableCell>
                      <TableCell>{redirect.clickCount}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleEdit(redirect)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleMutation.mutate(redirect.id)}>
                              {redirect.isActive ? (
                                <>
                                  <PowerOff className="mr-2 h-4 w-4" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <Power className="mr-2 h-4 w-4" />
                                  Activate
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => deleteMutation.mutate(redirect.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            {redirectsData?.pagination && (
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-gray-700">
                  Showing {((redirectsData.pagination.page - 1) * redirectsData.pagination.limit) + 1} to{' '}
                  {Math.min(redirectsData.pagination.page * redirectsData.pagination.limit, redirectsData.pagination.total)} of{' '}
                  {redirectsData.pagination.total} entries
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= redirectsData.pagination.pages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create/Edit Dialog */}
        <Dialog open={isCreateDialogOpen || isEditDialogOpen} onOpenChange={(open) => {
          if (!open) {
            setIsCreateDialogOpen(false);
            setIsEditDialogOpen(false);
            setEditingRedirect(null);
            resetForm();
          }
        }}>
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>
                {editingRedirect ? 'Edit Redirect' : 'Create Redirect'}
              </DialogTitle>
              <DialogDescription>
                {editingRedirect ? 'Update the redirect configuration' : 'Add a new URL redirect to your site'}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="fromPath">From Path</Label>
                <Input
                  id="fromPath"
                  placeholder="/old-page"
                  value={formData.fromPath}
                  onChange={(e) => setFormData(prev => ({ ...prev, fromPath: e.target.value }))}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="toPath">To Path</Label>
                <Input
                  id="toPath"
                  placeholder="/new-page or https://external-site.com"
                  value={formData.toPath}
                  onChange={(e) => setFormData(prev => ({ ...prev, toPath: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="statusCode">Status Code</Label>
                  <Select 
                    value={formData.statusCode.toString()} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, statusCode: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="301">301 - Permanent</SelectItem>
                      <SelectItem value="302">302 - Temporary</SelectItem>
                      <SelectItem value="307">307 - Temporary (Method Preserved)</SelectItem>
                      <SelectItem value="308">308 - Permanent (Method Preserved)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="isActive">Status</Label>
                  <Select 
                    value={formData.isActive.toString()} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, isActive: value === 'true' }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Active</SelectItem>
                      <SelectItem value="false">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Brief description of this redirect..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="submit"
                onClick={handleSubmit}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                )}
                {editingRedirect ? 'Update Redirect' : 'Create Redirect'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default RedirectManagement;