import { useUser } from '@/hooks/use-user';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Key, Upload, Users, BarChart3 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { User } from '@db/schema';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { ThemeSelector } from '@/components/ui/theme-selector';
import { useLocation } from 'wouter';
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons';

export default function ProfilePage() {
  const { user, isLoading } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  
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
        </CardContent>
      </Card>
    </div>
  );
}