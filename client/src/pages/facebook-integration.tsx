import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Facebook, User, Shield, Link2, CheckCircle } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

interface FacebookIntegrationData {
  facebookId: string;
  facebookDisplayName: string;
  facebookPhotoUrl?: string;
  email?: string;
  requiresIntegration: boolean;
}

export default function FacebookIntegration() {
  const [integrationData, setIntegrationData] = useState<FacebookIntegrationData | null>(null);
  const [isIntegrating, setIsIntegrating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Check if there's pending social integration data
  const { data: pendingIntegration } = useQuery({
    queryKey: ['/api/auth/social/pending-integration'],
    enabled: !integrationData,
  });

  React.useEffect(() => {
    if (pendingIntegration?.requiresIntegration) {
      setIntegrationData(pendingIntegration);
      // Pre-fill email if available from Facebook
      if (pendingIntegration.email) {
        form.setValue('email', pendingIntegration.email);
      }
    }
  }, [pendingIntegration, form]);

  // Mutation to verify login and integrate social account
  const integrateMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const response = await fetch('/api/auth/social/integrate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Integration failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: `${integrationData?.provider || 'Social'} Account Linked!`,
        description: `Your ${integrationData?.provider || 'social'} account has been successfully linked to your OurCasts account.`,
      });
      
      // Clear pending integration data
      queryClient.invalidateQueries({ queryKey: ['/api/auth/social/pending-integration'] });
      
      // Redirect to dashboard or home
      window.location.href = '/';
    },
    onError: (error: Error) => {
      toast({
        title: 'Integration Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Cancel integration
  const cancelIntegration = async () => {
    try {
      await fetch('/api/auth/social/cancel-integration', {
        method: 'POST',
      });
      
      setIntegrationData(null);
      window.location.href = '/login';
    } catch (error) {
      console.error('Error cancelling integration:', error);
      window.location.href = '/login';
    }
  };

  const onSubmit = (data: LoginForm) => {
    setIsIntegrating(true);
    integrateMutation.mutate(data);
  };

  if (!integrationData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <Facebook className="w-6 h-6 text-blue-600" />
            </div>
            <CardTitle>No Pending Integration</CardTitle>
            <CardDescription>
              There's no Facebook account waiting to be integrated. Please start the Facebook login process first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => window.location.href = '/login'} 
              className="w-full"
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Link2 className="w-8 h-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl">Link Facebook Account</CardTitle>
          <CardDescription>
            We found an existing OurCasts account with this email. Please verify your login to link your Facebook account.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Facebook Account Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              {integrationData.facebookPhotoUrl ? (
                <img 
                  src={integrationData.facebookPhotoUrl} 
                  alt="Facebook profile" 
                  className="w-12 h-12 rounded-full"
                />
              ) : (
                <div className="w-12 h-12 bg-blue-200 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
              )}
              <div>
                <h3 className="font-semibold text-blue-900">
                  {integrationData.facebookDisplayName}
                </h3>
                <p className="text-sm text-blue-700">Facebook Account</p>
              </div>
            </div>
          </div>

          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              For security, please verify your existing OurCasts account credentials to complete the Facebook integration.
            </AlertDescription>
          </Alert>

          {/* Login Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="Enter your email"
                        {...field}
                        disabled={isIntegrating}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        placeholder="Enter your password"
                        {...field}
                        disabled={isIntegrating}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex space-x-3 pt-4">
                <Button
                  type="submit"
                  disabled={isIntegrating}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {isIntegrating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Linking Account...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Link Facebook Account
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelIntegration}
                  disabled={isIntegrating}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Form>

          {/* Help Text */}
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Don't have an OurCasts account?{' '}
              <button 
                onClick={cancelIntegration}
                className="text-blue-600 hover:underline"
              >
                Create a new account with Facebook
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}