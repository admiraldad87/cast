import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// Define the admin pages for the application
const ADMIN_PAGES = [
  { path: '/admin/dashboard', name: 'Dashboard' },
  { path: '/admin/users', name: 'User Management' },
  { path: '/admin/creators', name: 'Creators Management' },
  { path: '/admin/media', name: 'Media Gallery' },
  { path: '/admin/categories', name: 'Categories' },
  { path: '/admin/casts', name: 'Casts Management' },
  { path: '/admin/merchandise-sources', name: 'Merchandise Sources' },
  { path: '/admin/themes', name: 'Themes' },
  { path: '/admin/lures', name: 'Lures Management' },
  { path: '/admin/site-settings', name: 'Site Settings' },
  { path: '/admin/creeks', name: 'Creek Management' },
  { path: '/admin/email', name: 'Email Management' },
  { path: '/admin/site-notifications', name: 'Site Notifications' },
  { path: '/admin/roadmap', name: 'Roadmap' },
  { path: '/admin/achievements', name: 'Achievements' },
  { path: '/admin/pages', name: 'CMS Pages' },
];

// Define interface for lazy load settings
interface LazyLoadSetting {
  path: string;
  enabled: boolean;
}

export default function LazyLoadFixPage() {
  const [search, setSearch] = useState('');
  const [customPath, setCustomPath] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch lazy load settings using React Query
  const { data, isLoading } = useQuery({
    queryKey: ['/api/lazy-load-settings'],
    queryFn: async () => {
      // This is a mock implementation since we don't have a real API yet
      // In a real app, this would fetch from the API
      return ADMIN_PAGES.map(page => ({
        path: page.path,
        enabled: page.path.includes('media') || page.path.includes('achievements')
      }));
    }
  });

  // Create a mutation for updating settings
  const updateSettingMutation = useMutation({
    mutationFn: async (setting: LazyLoadSetting) => {
      // In a real app, this would be an API call
      console.log('Updating setting:', setting);
      return setting;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lazy-load-settings'] });
    }
  });

  // Handle toggling a page's lazy load setting
  const handleToggle = (path: string, enabled: boolean) => {
    updateSettingMutation.mutate({ path, enabled });
    
    // Show toast notification
    toast({
      title: enabled ? 'Lazy Loading Enabled' : 'Lazy Loading Disabled',
      description: `${path} will ${enabled ? 'now' : 'no longer'} use lazy loading.`,
    });
  };

  // Handle adding a custom path
  const handleAddCustomPath = () => {
    if (!customPath) return;
    
    // Ensure path starts with a slash
    const formattedPath = customPath.startsWith('/') ? customPath : `/${customPath}`;
    
    // Add the path to the settings
    updateSettingMutation.mutate({ 
      path: formattedPath, 
      enabled: true 
    });
    
    // Clear the input
    setCustomPath('');
    
    // Show toast notification
    toast({
      title: 'Path Added',
      description: `${formattedPath} has been added with lazy loading enabled.`,
    });
  };

  // Filter pages based on search term
  const filteredPages = !data ? [] : data.filter(setting => 
    setting.path.toLowerCase().includes(search.toLowerCase()) ||
    ADMIN_PAGES.find(p => p.path === setting.path)?.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <Helmet>
        <title>Lazy Loading Manager (Fixed) | Admin</title>
      </Helmet>
      
      <div className="container mx-auto p-6">
        <h1 className="text-3xl font-bold mb-4">Lazy Loading Manager (Fixed)</h1>
        <p className="text-muted-foreground mb-6">
          Optimize performance by choosing which pages use lazy loading. Lazy loaded pages may show a brief loading spinner but reduce initial load time.
        </p>
        
        <div className="flex items-center space-x-4 mb-6">
          <Input
            placeholder="Search pages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          
          <div className="flex items-center space-x-2">
            <Input
              placeholder="Add custom path (e.g. /admin/custom)"
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              className="w-64"
            />
            <Button onClick={handleAddCustomPath} disabled={!customPath}>
              Add
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Page Lazy Loading Settings</CardTitle>
              <CardDescription>
                Enable or disable lazy loading for specific pages. When enabled, pages will load on demand.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Page</TableHead>
                    <TableHead>Path</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPages.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center">
                        No pages found matching your search.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredPages.map((setting) => {
                      const page = ADMIN_PAGES.find(p => p.path === setting.path);
                      return (
                        <TableRow key={setting.path}>
                          <TableCell className="font-medium">
                            {page?.name || setting.path}
                          </TableCell>
                          <TableCell>{setting.path}</TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Switch
                                id={`switch-${setting.path}`}
                                checked={setting.enabled}
                                onCheckedChange={(checked) => handleToggle(setting.path, checked)}
                              />
                              <Label htmlFor={`switch-${setting.path}`}>
                                {setting.enabled ? 'On' : 'Off'}
                              </Label>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
        
        <div className="mt-6 p-4 bg-muted rounded-md">
          <h3 className="text-lg font-semibold mb-2">How Lazy Loading Works</h3>
          <ul className="list-disc list-inside space-y-2">
            <li>Lazy loading defers loading page components until they are needed.</li>
            <li>This reduces the initial bundle size and improves initial loading time.</li>
            <li>Pages that use lazy loading may show a brief loading spinner when first accessed.</li>
            <li>Critical pages should have lazy loading disabled for immediate access.</li>
            <li>Changes made here take effect immediately but require a page refresh to see them.</li>
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
}