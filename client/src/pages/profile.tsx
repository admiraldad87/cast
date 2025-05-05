import { useUser } from '@/hooks/use-user';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Key, Upload, Users, BarChart3, AlertTriangle, Trash2, Shield } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { User } from '@db/schema';
import { useQueryClient, useQuery, useMutation } from '@tanstack/react-query';
import { ThemeSelector } from '@/components/ui/theme-selector';
import { useLocation } from 'wouter';
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useMemo, useState } from 'react';
import { apiRequest } from '@/lib/queryClient';

export default function ProfilePage() {
  const { user, isLoading, logout } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  // Fetch creator profile if user has one
  const { data: creatorProfile, isLoading: creatorProfileLoading } = useQuery({
    queryKey: ['/api/creators/profile'],
    enabled: !!user && (user as any).id !== -1,
  });

  const form = useForm<Partial<User>>({
    defaultValues: {
      username: (user as any)?.username ?? '',
      email: (user as any)?.email ?? '',
    },
  });

  async function onSubmit(data: Partial<User>) {
    try {
      // TODO: Implement user profile update endpoint
      toast({
        title: 'Success',
        description: 'Your profile has been updated.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  }

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const response = await fetch('/api/upload-avatar', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const { url } = await response.json();

      // Invalidate queries to refresh avatar across the app
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creators/profile'] });

      toast({
        title: 'Success',
        description: 'Avatar updated successfully',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Creator Card Section */}
      {user && (user as any).id !== -1 && (
        <>
          {creatorProfile ? (
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-primary" />
                      Your Creator Page
                    </CardTitle>
                    <CardDescription>
                      Manage your creator page and view analytics
                    </CardDescription>
                  </div>
                  <Button 
                    onClick={() => navigate(`/creator-dashboard/${(creatorProfile as any).id}`)}
                    variant="default"
                    className="gap-2"
                  >
                    <BarChart3 className="h-4 w-4" />
                    Dashboard
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 border-2 border-muted">
                    <AvatarImage src={(creatorProfile as any).avatarUrl || undefined} />
                    <AvatarFallback>{(creatorProfile as any).creator_channel_name?.[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-medium text-lg">{(creatorProfile as any).creator_channel_name}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {(creatorProfile as any).creator_channel_description || "No description"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex justify-between">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => navigate(`/creator/${(creatorProfile as any).id}`)}
                  >
                    View Public Page
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => navigate(`/edit-creator?id=${(creatorProfile as any).id}`)}
                  >
                    Edit Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed border-2 border-muted">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  Become a Creator
                </CardTitle>
                <CardDescription>
                  Create your own creator page to share content
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  You don't have a creator profile yet. Create one to start sharing your content and building your audience.
                </p>
                <Button
                  onClick={() => navigate('/creators?action=create')}
                  className="w-full"
                >
                  Create Creator Profile
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center mb-6">
            <div className="relative group">
              <Avatar className="h-24 w-24 border-4 border-background shadow-xl">
                <AvatarImage src={(user as any)?.avatarUrl || undefined} />
                <AvatarFallback>{(user as any)?.username?.[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <label 
                htmlFor="avatar-upload" 
                className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 rounded-full cursor-pointer transition-opacity"
              >
                <Upload className="h-6 w-6 text-white" />
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
            </div>
          </div>

          <div className="mb-6 pb-6 border-b">
            <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
              Theme Preferences
            </h3>
            <ThemeSelector />
          </div>
          
          <div className="mb-6 pb-6 border-b">
            <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Privacy Settings
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Exclude from Leaderboards</h4>
                  <p className="text-sm text-muted-foreground">
                    When enabled, your account will not appear in Bass Coins leaderboards
                  </p>
                </div>
                <LeaderboardExclusionToggle user={user as any} />
              </div>
            </div>
          </div>
          
          <div className="mb-6 pb-6 border-b">
            <h3 className="text-lg font-medium mb-4">Social Media Accounts</h3>
            <SocialLoginButtons 
              title="Connect Accounts" 
              description="Link your social media accounts to verify your identity and share content."
              showCard={false}
            />
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 border-t">
                <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                  <Key className="h-5 w-5" />
                  Change Password
                </h3>
                <div className="space-y-4">
                  <FormItem>
                    <FormLabel>Current Password</FormLabel>
                    <FormControl>
                      <Input type="password" />
                    </FormControl>
                  </FormItem>
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <Input type="password" />
                    </FormControl>
                  </FormItem>
                  <FormItem>
                    <FormLabel>Confirm New Password</FormLabel>
                    <FormControl>
                      <Input type="password" />
                    </FormControl>
                  </FormItem>
                </div>
              </div>

              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </form>
          </Form>

          {/* Delete Account Section */}
          <div className="mt-8 pt-6 border-t">
            <h3 className="text-lg font-medium mb-4 flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Delete Account
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Once you delete your account, all your personal information will be permanently removed. 
              This action cannot be undone.
            </p>
            <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
              <DialogTrigger asChild>
                <Button variant="destructive" className="gap-2">
                  <Trash2 className="h-4 w-4" />
                  Delete Account
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Delete Your Account
                  </DialogTitle>
                  <DialogDescription>
                    This action is permanent and cannot be undone. All your personal data, comments, 
                    and interactions will be removed.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <p className="text-sm font-medium">
                    To confirm, please type "{(user as any)?.username}" in the field below:
                  </p>
                  <Input 
                    type="text" 
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Type your username to confirm"
                    className="w-full"
                  />
                </div>
                <DialogFooter className="flex gap-2 sm:justify-between">
                  <DialogClose asChild>
                    <Button type="button" variant="secondary">
                      Cancel
                    </Button>
                  </DialogClose>
                  
                  <DeleteAccountButton 
                    user={user as any} 
                    confirmText={deleteConfirmText} 
                    onSuccess={() => {
                      setShowDeleteDialog(false);
                      logout();
                      navigate('/auth');
                    }}
                  />
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Component for toggling leaderboard exclusion preference
function LeaderboardExclusionToggle({
  user
}: {
  user: { id: number, excludeFromLeaderboard?: boolean, username: string }
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [checked, setChecked] = useState(user?.excludeFromLeaderboard || false);

  // Mutation for updating user preferences
  const updatePreferencesMutation = useMutation({
    mutationFn: async (excludeFromLeaderboard: boolean) => {
      try {
        // Using the apiRequest utility with proper headers
        const response = await fetch('/api/user/preferences', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-API-Request': 'true'
          },
          credentials: 'include',
          body: JSON.stringify({ excludeFromLeaderboard })
        });
        
        if (!response.ok) {
          console.error('Error response headers:', Object.fromEntries([...response.headers.entries()]));
          console.error('Error response status:', response.status, response.statusText);
          
          const contentType = response.headers.get('Content-Type') || '';
          
          // Handle different response types
          if (contentType.includes('application/json')) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
          } else {
            // If we got HTML or other non-JSON response
            const text = await response.text().catch(() => 'Unknown error');
            console.error('Non-JSON error response:', text.substring(0, 200) + '...');
            throw new Error(`Server returned invalid response format. Status: ${response.status}`);
          }
        }
        
        return await response.json();
      } catch (error) {
        console.error('Preference update error:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bass-coins/leaderboard'] });
      
      toast({
        title: 'Preferences Updated',
        description: checked 
          ? 'You have been excluded from Bass Coins leaderboards.' 
          : 'You will now appear in Bass Coins leaderboards.',
      });
    },
    onError: (error: any) => {
      // Revert the UI state on error
      setChecked(!checked);
      
      toast({
        title: 'Failed to Update Preferences',
        description: error.message || 'An error occurred while updating your preferences.',
        variant: 'destructive',
      });
    }
  });

  const handleToggleChange = async (value: boolean) => {
    setChecked(value);
    updatePreferencesMutation.mutate(value);
  };

  return (
    <div className="flex items-center space-x-2">
      <Switch 
        id="leaderboard-exclusion"
        checked={checked}
        onCheckedChange={handleToggleChange}
        disabled={updatePreferencesMutation.isPending}
      />
      {updatePreferencesMutation.isPending && (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground ml-2" />
      )}
    </div>
  );
}

// Separate component for the delete account functionality
function DeleteAccountButton({ 
  user, 
  confirmText, 
  onSuccess 
}: { 
  user: { username: string, id: number, isAdmin: boolean },
  confirmText: string,
  onSuccess: () => void
}) {
  const { toast } = useToast();
  
  // Mutation for deleting the account
  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      try {
        // Using direct fetch with proper headers
        const response = await fetch('/api/user/delete-account', {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-API-Request': 'true'
          },
          credentials: 'include'
        });
        
        if (!response.ok) {
          console.error('Error response headers:', Object.fromEntries([...response.headers.entries()]));
          console.error('Error response status:', response.status, response.statusText);
          
          const contentType = response.headers.get('Content-Type') || '';
          
          // Handle different response types
          if (contentType.includes('application/json')) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to delete account');
          } else {
            // If we got HTML or other non-JSON response
            const text = await response.text().catch(() => 'Unknown error');
            console.error('Non-JSON error response:', text.substring(0, 200) + '...');
            throw new Error(`Server returned invalid response format. Status: ${response.status}`);
          }
        }
        
        return await response.json();
      } catch (error) {
        console.error('Account deletion error:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: 'Account Deleted',
        description: 'Your account has been successfully deleted.',
      });
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete account. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const isConfirmed = confirmText === user?.username;
  const isAdmin = user?.isAdmin;
  
  return (
    <Button 
      type="button" 
      variant="destructive"
      disabled={!isConfirmed || deleteAccountMutation.isPending || isAdmin}
      onClick={() => deleteAccountMutation.mutate()}
      className="gap-1"
    >
      {deleteAccountMutation.isPending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Deleting...
        </>
      ) : (
        <>
          <Trash2 className="h-4 w-4" />
          Delete Permanently
        </>
      )}
    </Button>
  );
}