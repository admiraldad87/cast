import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { Trees, Mountain, Fish, Mountain as MountainIcon, SunMedium } from 'lucide-react';
import { SiGoogle, SiGithub, SiDiscord } from 'react-icons/si';
import { Separator } from '@/components/ui/separator';

interface AuthFormData {
  username: string;
  password: string;
  email?: string;
}

export default function AuthPage() {
  const [isRegister, setIsRegister] = useState(false);
  const { login, register } = useUser();
  const { toast } = useToast();

  const form = useForm<AuthFormData>({
    defaultValues: {
      username: '',
      password: '',
      email: '',
    },
  });

  async function onSubmit(data: AuthFormData) {
    try {
      if (isRegister) {
        const result = await register(data);
        if (!result.ok) {
          throw new Error(result.message);
        }
      } else {
        const result = await login({
          username: data.username,
          password: data.password,
        });
        if (!result.ok) {
          throw new Error(result.message);
        }
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background relative overflow-hidden">
      {/* Nature-themed illustration background */}
      <div className="absolute inset-0 pointer-events-none select-none text-green-100/20 overflow-hidden">
        <SunMedium className="absolute top-20 right-20 w-32 h-32" />
        <Trees className="absolute -bottom-8 left-0 w-64 h-64" />
        <Trees className="absolute -bottom-8 left-48 w-48 h-48" />
        <Mountain className="absolute bottom-20 right-20 w-96 h-96" />
        <Fish className="absolute top-40 left-20 w-16 h-16" />
        <MountainIcon className="absolute top-20 left-1/4 w-48 h-48" />
      </div>

      <div className="relative w-full max-w-md mx-4 z-10">
        <Card className="border-2">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {isRegister ? 'Create Account' : 'Welcome Back'}
            </CardTitle>
            <p className="text-sm text-muted-foreground text-center">
              {isRegister 
                ? 'Join our community of fishing enthusiasts'
                : 'Sign in to access your account'}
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
                <SiGithub className="mr-2 h-4 w-4" />
                Continue with GitHub
                <span className="text-xs ml-2 text-muted-foreground">(Coming Soon)</span>
              </Button>
              <Button 
                variant="outline" 
                className="w-full" 
                disabled
              >
                <SiDiscord className="mr-2 h-4 w-4" />
                Continue with Discord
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

                <Button type="submit" className="w-full">
                  {isRegister ? 'Register' : 'Login'}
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