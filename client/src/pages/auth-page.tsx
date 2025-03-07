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

interface AuthFormData {
  username: string;
  password: string;
  email?: string;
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
  const [isRegister, setIsRegister] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [redirectUrl] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref') || sessionStorage.getItem('redirectUrl') || '/';
    sessionStorage.removeItem('redirectUrl');
    return decodeURIComponent(ref);
  });
  
  // For checking if site is in maintenance mode
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const { login, register } = useUser();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Check for maintenance mode
  useEffect(() => {
    async function checkMaintenanceStatus() {
      try {
        const response = await fetch('/api/site-settings');
        if (!response.ok) {
          console.error('Failed to check maintenance status');
          return;
        }
        
        const data = await response.json();
        setIsMaintenanceMode(data.maintenanceMode || false);
      } catch (error) {
        console.error('Error checking maintenance status:', error);
      }
    }
    
    checkMaintenanceStatus();
  }, []);

  const form = useForm<AuthFormData>({
    defaultValues: {
      username: '',
      password: '',
      email: '',
    },
  });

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
        // Login after successful registration
        await login({
          username: data.username,
          password: data.password
        });
        
        // Get user info to check if they're an admin
        const userResponse = await fetch('/api/me');
        const userData = await userResponse.json();
        const isAdmin = userData?.isAdmin || false;
        
        toast({
          title: 'Success!',
          description: 'Account created successfully. Logging you in...',
        });
        
        // Small delay to show the success message before redirecting
        // In maintenance mode, regular users will be blocked but admins can access
        setTimeout(() => {
          if (isMaintenanceMode && isAdmin) {
            setLocation('/admin');
          } else if (redirectUrl !== '/') {
            setLocation(redirectUrl);
          } else {
            setLocation('/');
          }
        }, 1500);
      } else {
        await login({
          username: data.username,
          password: data.password,
        });
        // Get user info to check if they're an admin
        const userResponse = await fetch('/api/me');
        const userData = await userResponse.json();
        const isAdmin = userData?.isAdmin || false;
        
        toast({
          title: 'Success!',
          description: 'Login successful. Redirecting...',
        });
        
        // Small delay to show the success message before redirecting
        // If the site is in maintenance mode and the user is an admin, redirect to admin dashboard
        // Otherwise, redirect to the original URL or homepage
        setTimeout(() => {
          if (isMaintenanceMode && isAdmin) {
            setLocation('/admin');
          } else if (redirectUrl !== '/') {
            setLocation(redirectUrl);
          } else {
            setLocation('/');
          }
        }, 1500);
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
        {isMaintenanceMode && (
          <div className="bg-amber-100 border border-amber-300 text-amber-800 px-4 py-3 rounded mb-4 shadow-sm">
            <div className="flex items-center">
              <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path>
              </svg>
              <p>
                <span className="font-semibold">Notice:</span> Site is currently in maintenance mode. Only administrators can access all site features.
              </p>
            </div>
          </div>
        )}
        
        <Card className="border-2">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {isRegister ? 'Create Account' : 'Welcome Back'}
            </CardTitle>
            <p className="text-sm text-muted-foreground text-center">
              {redirectUrl ? (
                <span>Please log in to continue. You'll be redirected back automatically.</span>
              ) : (
                isRegister 
                  ? 'Join our community of fishing enthusiasts'
                  : 'Sign in to access your account'
              )}
            </p>
          </CardHeader>
          <CardContent>
            {/* Social Login Buttons */}
            <div className="space-y-3 mb-4">
              <Button 
                variant="outline" 
                className="w-full" 
                disabled
              >
                <SiGoogle className="mr-2 h-4 w-4" />
                Continue with Google
                <span className="text-xs ml-2 text-muted-foreground">(Coming Soon)</span>
              </Button>
              <Button 
                variant="outline" 
                className="w-full" 
                disabled
              >
                <SiApple className="mr-2 h-4 w-4" />
                Continue with Apple
                <span className="text-xs ml-2 text-muted-foreground">(Coming Soon)</span>
              </Button>
              <Button 
                variant="outline" 
                className="w-full" 
                disabled
              >
                <SiFacebook className="mr-2 h-4 w-4" />
                Continue with Facebook
                <span className="text-xs ml-2 text-muted-foreground">(Coming Soon)</span>
              </Button>
            </div>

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

                {isRegister && (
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
                      {isRegister ? 'Creating Account...' : 'Signing In...'}
                    </>
                  ) : (
                    isRegister ? 'Register' : 'Login'
                  )}
                </Button>
              </form>
            </Form>

            <div className="mt-4 text-center">
              <Button
                variant="link"
                onClick={() => setIsRegister(!isRegister)}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                {isRegister
                  ? 'Already have an account? Login'
                  : "Don't have an account? Register"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}