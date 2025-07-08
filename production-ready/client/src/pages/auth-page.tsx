import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { Trees, Mountain, Fish, Mountain as MountainIcon, SunMedium, Waves, Cloud, Bird, Wind } from 'lucide-react';
import { SiGoogle, SiFacebook, SiApple } from 'react-icons/si';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useLocation } from 'wouter';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface AuthFormData {
  username: string;
  password: string;
  email?: string;
}

interface ForgotPasswordFormData {
  email: string;
}

interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

// Generate an array of 25 nature elements with random positions and delays
const natureElements = Array.from({ length: 25 }, (_, i) => ({
  id: i,
  Element: [Trees, Mountain, Fish, MountainIcon, SunMedium, Waves, Cloud, Bird, Wind][
    Math.floor(Math.random() * 9)
  ],
  position: {
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
  },
  size: 16 + Math.random() * 64, // Random size between 16 and 80
  delay: Math.random() * 2, // Random delay between 0 and 2 seconds
  duration: 0.3 + Math.random() * 0.7, // Random duration between 0.3 and 1 second
}));

export default function AuthPage() {
  // Check URL for various modes: register, reset-password, forgot-password
  const [mode, setMode] = useState<'login' | 'register' | 'forgot-password' | 'reset-password'>(() => {
    const params = new URLSearchParams(window.location.search);
    const urlMode = params.get('mode');
    
    if (urlMode === 'register') return 'register';
    if (urlMode === 'forgot-password') return 'forgot-password';
    if (urlMode === 'reset-password') return 'reset-password';
    return 'login';
  });
  
  const [isRegister, setIsRegister] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'register';
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || '';
  });
  
  const [redirectUrl] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref') || sessionStorage.getItem('redirectUrl') || '/';
    sessionStorage.removeItem('redirectUrl');
    return decodeURIComponent(ref);
  });
  
  const { user, login, register } = useUser();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Redirect logged-in users away from the auth page
  // Only exceptions are for password reset flow or if explicitly forced to stay
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forceStay = params.get('force') === 'true';
    const isPasswordReset = mode === 'reset-password' && !!resetToken;
    
    // If user is logged in (not the guest user with id -1) and no exceptions apply
    if (user && user.id !== -1 && !isPasswordReset && !forceStay) {
      // Redirect to intended path or home
      setTimeout(() => setLocation(redirectUrl || '/'), 100);
    }
  }, [user, mode, resetToken, redirectUrl, setLocation]);

  // Form for login/register
  const form = useForm<AuthFormData>({
    defaultValues: {
      username: '',
      password: '',
      email: '',
    },
  });

  // Form for forgot password
  const forgotPasswordForm = useForm<ForgotPasswordFormData>({
    defaultValues: {
      email: '',
    },
  });

  // Form for password reset
  const resetPasswordForm = useForm<ResetPasswordFormData>({
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  // Request password reset mutation
  const requestResetMutation = useMutation({
    mutationFn: async (data: ForgotPasswordFormData) => {
      const response = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        data
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: 'Password Reset Email Sent',
        description: 'Check your email for a link to reset your password.',
      });
      // Switch back to login mode after a delay
      setTimeout(() => {
        setMode('login');
        const newUrl = `${window.location.pathname}`;
        window.history.replaceState({}, '', newUrl);
      }, 3000);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send password reset email',
        variant: 'destructive',
      });
    }
  });

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (data: ResetPasswordFormData) => {
      const response = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        data: {
          ...data,
          token: resetToken
        }
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: 'Password Reset Successful',
        description: 'Your password has been updated. You can now log in with your new password.',
      });
      // Switch to login mode after a delay
      setTimeout(() => {
        setMode('login');
        const newUrl = `${window.location.pathname}`;
        window.history.replaceState({}, '', newUrl);
      }, 3000);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to reset password',
        variant: 'destructive',
      });
    }
  });

  // Submit handler for login/register form
  async function onSubmit(data: AuthFormData) {
    try {
      setIsSubmitting(true);
      if (isRegister) {
        if (!data.email) {
          throw new Error('Email is required for registration');
        }
        const result = await register({
          username: data.username,
          password: data.password,
          email: data.email
        });
        if (!result.ok) {
          throw new Error(result.message);
        }
        toast({
          title: 'Success!',
          description: 'Account created successfully. Logging you in...',
        });
        // Small delay to show the success message before redirecting
        setTimeout(() => setLocation('/'), 1500);
      } else {
        await login({
          username: data.username,
          password: data.password,
        });
        toast({
          title: 'Success!',
          description: 'Login successful. Redirecting...',
        });
        // Small delay to show the success message before redirecting
        setTimeout(() => setLocation('/'), 1500);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Submit handler for forgot password form
  function onForgotPasswordSubmit(data: ForgotPasswordFormData) {
    requestResetMutation.mutate(data);
  }

  // Submit handler for reset password form
  function onResetPasswordSubmit(data: ResetPasswordFormData) {
    if (data.password !== data.confirmPassword) {
      toast({
        title: 'Error',
        description: 'Passwords do not match',
        variant: 'destructive',
      });
      return;
    }
    resetPasswordMutation.mutate(data);
  }

  // Helper function to render the appropriate title and description
  const renderHeader = () => {
    let title = '';
    let description = '';

    switch (mode) {
      case 'register':
        title = 'Create Account';
        description = redirectUrl 
          ? 'Please register to continue. You\'ll be redirected back automatically.'
          : 'Join our community of fishing enthusiasts';
        break;
      case 'forgot-password':
        title = 'Reset Password';
        description = 'Enter your email address to receive a password reset link';
        break;
      case 'reset-password':
        title = 'Create New Password';
        description = 'Enter your new password below';
        break;
      default: // login
        title = 'Welcome Back';
        description = redirectUrl 
          ? 'Please log in to continue. You\'ll be redirected back automatically.'
          : 'Sign in to access your account';
        break;
    }

    return (
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl text-center">{title}</CardTitle>
        <p className="text-sm text-muted-foreground text-center">{description}</p>
      </CardHeader>
    );
  };

  // Check if user is an admin
  const isAdmin = user?.isAdmin || false;

  // Use the auth status API to check which services are configured
  const { data: authStatus, isLoading: isLoadingAuthStatus } = useQuery<{
    services: {
      google?: { configured: boolean, enabled: boolean, loginUrl: string };
      facebook?: { configured: boolean, enabled: boolean, loginUrl: string };
      tiktok?: { configured: boolean, enabled: boolean, loginUrl: string };
    }
  }>({
    queryKey: ['/api/auth/status'],
    refetchOnWindowFocus: false
  });

  // Explicitly disable Google authentication, add Facebook
  // Only admins can see social login buttons (temporary restriction)
  const googleConfigured = false; // Disable Google auth completely
  const facebookConfigured = (authStatus?.services?.facebook?.configured && isAdmin) || false;
  const tiktokConfigured = (authStatus?.services?.tiktok?.configured && isAdmin) || false;

  // Helper function to save the current redirect URL to the session before redirecting
  const handleSocialRedirect = (loginUrl: string) => {
    // Save the redirectUrl to session storage before redirecting
    sessionStorage.setItem('redirectUrl', redirectUrl);
    window.location.href = loginUrl;
  };
  
  // Helper function to render the login and register form
  const renderLoginRegisterForm = () => (
    <>
      {/* Social Login Buttons - Only visible for admins */}
      {isAdmin && (
        <>
          <div className="space-y-3 mb-4">
            {googleConfigured ? (
              <Button 
                variant="outline" 
                className="w-full bg-[#4285F4] text-white hover:bg-[#2A75F3]" 
                onClick={() => handleSocialRedirect(authStatus?.services?.google?.loginUrl || '/auth/google')}
                disabled={isLoadingAuthStatus}
              >
                <SiGoogle className="mr-2 h-4 w-4" />
                {isLoadingAuthStatus ? 'Loading...' : 'Continue with Google'}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="w-full" 
                disabled
              >
                <SiGoogle className="mr-2 h-4 w-4" />
                Continue with Google
                <span className="text-xs ml-2 text-muted-foreground">(Coming Soon)</span>
              </Button>
            )}
            <Button 
              variant="outline" 
              className="w-full" 
              disabled
            >
              <SiApple className="mr-2 h-4 w-4" />
              Continue with Apple
              <span className="text-xs ml-2 text-muted-foreground">(Coming Soon)</span>
            </Button>
            {facebookConfigured ? (
              <Button 
                variant="outline" 
                className="w-full bg-[#1877F2] text-white hover:bg-[#166FE5]" 
                onClick={() => handleSocialRedirect(authStatus?.services?.facebook?.loginUrl || '/auth/facebook')}
                disabled={isLoadingAuthStatus}
              >
                <SiFacebook className="mr-2 h-4 w-4" />
                {isLoadingAuthStatus ? 'Loading...' : 'Continue with Facebook'}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="w-full bg-[#1877F2] text-white hover:bg-[#166FE5]"
                onClick={() => handleSocialRedirect('/auth/facebook')}
              >
                <SiFacebook className="mr-2 h-4 w-4" />
                Continue with Facebook
              </Button>
            )}

            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Or continue with
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Username</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {mode === 'register' && (
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {mode === 'register' ? 'Creating Account...' : 'Signing In...'}
              </>
            ) : (
              mode === 'register' ? 'Register' : 'Login'
            )}
          </Button>
        </form>
      </Form>

      <div className="mt-4 text-center flex flex-col space-y-2">
        {mode === 'login' && (
          <Button
            variant="link"
            onClick={() => {
              setMode('forgot-password');
              const params = new URLSearchParams();
              params.set('mode', 'forgot-password');
              const newUrl = `${window.location.pathname}?${params.toString()}`;
              window.history.replaceState({}, '', newUrl);
            }}
            className="text-sm text-muted-foreground hover:text-primary"
          >
            Forgot your password?
          </Button>
        )}

        <Button
          variant="link"
          onClick={() => {
            // Toggle between login and register
            const newMode = mode === 'register' ? 'login' : 'register';
            setMode(newMode);
            setIsRegister(newMode === 'register');
            
            // Update URL to reflect the new mode, preserving the ref parameter
            const params = new URLSearchParams(window.location.search);
            const ref = params.get('ref');
            
            // Create a new URL with the updated mode parameter
            const newParams = new URLSearchParams();
            if (newMode === 'register') {
              newParams.set('mode', 'register');
            }
            if (ref) {
              newParams.set('ref', ref);
            }
            
            // Replace the current URL without triggering a page refresh
            const newUrl = `${window.location.pathname}${newParams.toString() ? '?' + newParams.toString() : ''}`;
            window.history.replaceState({}, '', newUrl);
          }}
          className="text-sm text-muted-foreground hover:text-primary"
        >
          {mode === 'register'
            ? 'Already have an account? Login'
            : "Don't have an account? Register"}
        </Button>
      </div>
    </>
  );

  // Helper function to render the forgot password form
  const renderForgotPasswordForm = () => (
    <Form {...forgotPasswordForm}>
      <form onSubmit={forgotPasswordForm.handleSubmit(onForgotPasswordSubmit)} className="space-y-4">
        <FormField
          control={forgotPasswordForm.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="Enter your email address" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={requestResetMutation.isPending}>
          {requestResetMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending Reset Link...
            </>
          ) : (
            'Send Reset Link'
          )}
        </Button>

        <div className="mt-4 text-center">
          <Button
            variant="link"
            onClick={() => {
              setMode('login');
              const newUrl = window.location.pathname;
              window.history.replaceState({}, '', newUrl);
            }}
            className="text-sm text-muted-foreground hover:text-primary"
          >
            Back to Login
          </Button>
        </div>
      </form>
    </Form>
  );

  // Helper function to render the reset password form
  const renderResetPasswordForm = () => (
    <Form {...resetPasswordForm}>
      <form onSubmit={resetPasswordForm.handleSubmit(onResetPasswordSubmit)} className="space-y-4">
        <FormField
          control={resetPasswordForm.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New Password</FormLabel>
              <FormControl>
                <Input type="password" placeholder="Enter your new password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={resetPasswordForm.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm Password</FormLabel>
              <FormControl>
                <Input type="password" placeholder="Confirm your new password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={resetPasswordMutation.isPending}>
          {resetPasswordMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Resetting Password...
            </>
          ) : (
            'Reset Password'
          )}
        </Button>

        <div className="mt-4 text-center">
          <Button
            variant="link"
            onClick={() => {
              setMode('login');
              const newUrl = window.location.pathname;
              window.history.replaceState({}, '', newUrl);
            }}
            className="text-sm text-muted-foreground hover:text-primary"
          >
            Back to Login
          </Button>
        </div>
      </form>
    </Form>
  );

  // Main render function
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background relative overflow-hidden">
      {/* Nature-themed animated background */}
      <div className="absolute inset-0 pointer-events-none select-none text-[#4D9395]/20 overflow-hidden">
        {natureElements.map(({ id, Element, position, size, delay, duration }) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay,
              duration,
              ease: "easeOut"
            }}
            style={{
              position: 'absolute',
              ...position,
            }}
          >
            <Element style={{ width: size, height: size }} />
          </motion.div>
        ))}
      </div>

      <div className="relative w-full max-w-md mx-4 z-10">
        <Card className="border-2">
          {renderHeader()}
          <CardContent>
            {mode === 'login' || mode === 'register' 
              ? renderLoginRegisterForm() 
              : mode === 'forgot-password'
                ? renderForgotPasswordForm()
                : renderResetPasswordForm()
            }
          </CardContent>
        </Card>
      </div>
    </div>
  );
}