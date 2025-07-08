import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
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
import { Loader2 } from 'lucide-react';

export function ThemeManager() {
  const { toast } = useToast();
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  
  // Fetch the default theme
  const { data: defaultTheme, isLoading: isLoadingTheme } = useQuery({
    queryKey: ['/api/themes/default'],
    queryFn: async () => {
      const response = await fetch('/api/themes/default');
      if (!response.ok) throw new Error('Failed to fetch default theme');
      return response.json();
    }
  });

  // Reset all users to the default theme
  const resetUsersMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/themes/reset-all-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) throw new Error('Failed to reset user themes');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Success!',
        description: data.message,
        variant: 'default',
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/themes'] });
      queryClient.invalidateQueries({ queryKey: ['/api/themes/default'] });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to reset user themes: ' + (error as Error).message,
        variant: 'destructive',
      });
    }
  });

  const handleResetUsers = () => {
    resetUsersMutation.mutate();
    setIsConfirmDialogOpen(false);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Theme Management</CardTitle>
        <CardDescription>
          Manage application themes and user defaults
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="p-4 border rounded-md bg-slate-50 dark:bg-slate-900">
            <h3 className="font-medium mb-2">Current Default Theme</h3>
            {isLoadingTheme ? (
              <div className="flex items-center justify-center h-20">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : defaultTheme ? (
              <div className="flex flex-col gap-2">
                <p><strong>Name:</strong> {defaultTheme.displayName}</p>
                <p><strong>Color Scheme:</strong> {defaultTheme.colorScheme}</p>
                <p>
                  <strong>Status:</strong> {" "}
                  <span className={defaultTheme.isActive ? "text-green-600" : "text-red-600"}>
                    {defaultTheme.isActive ? "Active" : "Inactive"}
                  </span>
                </p>
                <div 
                  className="h-10 rounded-md mt-2 overflow-hidden" 
                  style={{ 
                    background: `linear-gradient(to right, 
                      ${defaultTheme.colors.primary} 0%, 
                      ${defaultTheme.colors.secondary} 50%, 
                      ${defaultTheme.colors.accent} 100%
                    )`
                  }}
                />
              </div>
            ) : (
              <p>No default theme found. Please set a default theme in the theme settings.</p>
            )}
          </div>
          
          <div className="p-4 border rounded-md bg-slate-50 dark:bg-slate-900">
            <h3 className="font-medium mb-2">Reset All Users</h3>
            <p className="text-sm text-muted-foreground mb-4">
              This will reset all users' theme preferences to the default theme. This action cannot be undone.
            </p>
            
            <AlertDialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="destructive"
                  disabled={resetUsersMutation.isPending || !defaultTheme}
                >
                  {resetUsersMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Resetting Users...
                    </>
                  ) : (
                    'Reset All Users to Default Theme'
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will reset ALL users' theme preferences to the default theme ({defaultTheme?.displayName}).
                    User settings in localStorage will remain until they revisit the site.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetUsers}>
                    Yes, Reset All Users
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={() => window.history.back()}>
          Back
        </Button>
        <a href="/admin/themes">
          <Button variant="outline">
            Theme Settings
          </Button>
        </a>
      </CardFooter>
    </Card>
  );
}

export default ThemeManager;