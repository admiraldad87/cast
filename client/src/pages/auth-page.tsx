import { useState } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import {
  Trees,
  Mountain,
  Fish,
  Mountain as MountainIcon,
  SunMedium,
  Waves,
  Cloud,
  Bird,
  Wind,
} from "lucide-react";
import { SiGoogle, SiFacebook, SiApple } from "react-icons/si";
import { Separator } from "@/components/ui/separator";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";

interface AuthFormData {
  username: string;
  password: string;
  email?: string;
}

// Generate an array of 25 nature elements with random positions and delays
const natureElements = Array.from({ length: 25 }, (_, i) => ({
  id: i,
  Element: [
    Trees,
    Mountain,
    Fish,
    MountainIcon,
    SunMedium,
    Waves,
    Cloud,
    Bird,
    Wind,
  ][Math.floor(Math.random() * 9)],
  position: {
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
  },
  size: 16 + Math.random() * 64, // Random size between 16 and 80
  delay: Math.random() * 2, // Random delay between 0 and 2 seconds
  duration: 0.3 + Math.random() * 0.7, // Random duration between 0.3 and 1 second
}));

async function checkUsernameVerification(username: string, toast: any) {
  try {
    const response = await fetch(
      `/api/check-username?username=${encodeURIComponent(username)}`,
    );

    if (!response.ok) {
      
      throw new Error("Failed to check username");
    }
    const data = await response.json();
    if (!data.exists) {
      toast({
        title: "Username does not exist",
        variant: "destructive",
      });
      return;
    }
    const verificationResponse = await fetch(
      `/api/verify-status?username=${encodeURIComponent(username)}`,
    );
    if (!verificationResponse.ok) {
      throw new Error("Failed to check verification status");
    }
    const verificationData = await verificationResponse.json();
    if (!verificationData.verified) {
      toast({
        title: "Email not verified",
        description: "Please verify your email before logging in.",
        variant: "destructive",
      });
    }
  } catch (error: any) {
    toast({
      title: "Error",
      description: error.message,
      variant: "destructive",
    });
  }
}

export default function AuthPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [redirectUrl] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const ref =
      params.get("ref") || sessionStorage.getItem("redirectUrl") || "/";
    sessionStorage.removeItem("redirectUrl");
    return decodeURIComponent(ref);
  });
  const { login, register } = useUser();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<AuthFormData>({
    defaultValues: {
      username: "",
      password: "",
      email: "",
    },
  });

  async function checkVerification(username: string): Promise<boolean> {
    try {
      const response = await fetch(
        `/api/verify-status?username=${encodeURIComponent(username)}`,
      );
      if (!response.ok) {
        console.log("Response Body:", response.body);
        throw new Error("Failed to check verification status");
      }

      const data = await response.json();
      if (!data.verified) {
        toast({
          title: "Email Not Verified",
          description: data.message,
          variant: "destructive",
        });
        return false;
      }
      return true;
    } catch (error) {
      console.log("Response Body:", responseBody);

      toast({
        title: "Verification Check Failed",
        description: "Unable to verify email status. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }

  async function onSubmit(data: AuthFormData) {
    try {
      setIsSubmitting(true);
      if (isRegister) {
        if (!data.email) {
          throw new Error("Email is required for registration");
        }
        const result = await register({
          username: data.username,
          password: data.password,
          email: data.email,
        });
        if (!result.ok) {
          throw new Error(result.message);
        }
        toast({
          title: "Account Created!",
          description:
            "Please check your email to verify your account. You will need to verify your email before logging in.",
          variant: "default",
        });
        toast({
          title: "Email Verification Required",
          description:
            "Check your inbox and spam folder for the verification email.",
          variant: "warning",
          duration: 6000,
        });
        // Don't auto-login after registration, wait for email verification
        setIsRegister(false);
      } else {
        // Check verification status before attempting login
        const isVerified = await checkVerification(data.username);
        if (!isVerified) {
          return;
        }

        const loginResult = await login({
          username: data.username,
          password: data.password,
        });

        if (!loginResult.ok) {
          throw new Error(loginResult.message);
        }

        if (!loginResult.emailVerified) {
          toast({
            title: "Email Not Verified",
            description:
              "Please check your email and verify your account before logging in.",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Success!",
          description: "Login successful. Redirecting...",
        });
        // Small delay to show the success message before redirecting
        setTimeout(() => setLocation(redirectUrl), 1500);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background relative overflow-hidden">
      {/* Nature-themed animated background */}
      <div className="absolute inset-0 pointer-events-none select-none text-[#4D9395]/20 overflow-hidden">
        {natureElements.map(
          ({ id, Element, position, size, delay, duration }) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                delay,
                duration,
                ease: "easeOut",
              }}
              style={{
                position: "absolute",
                ...position,
              }}
            >
              <Element style={{ width: size, height: size }} />
            </motion.div>
          ),
        )}
      </div>

      <div className="relative w-full max-w-md mx-4 z-10">
        <Card className="border-2">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {isRegister ? "Create Account" : "Welcome Back"}
            </CardTitle>
            <p className="text-sm text-muted-foreground text-center">
              {redirectUrl ? (
                <span>
                  Please log in to continue. You'll be redirected back
                  automatically.
                </span>
              ) : isRegister ? (
                "Join our community of fishing enthusiasts"
              ) : (
                "Sign in to access your account"
              )}
            </p>
          </CardHeader>
          <CardContent>
            {/* Social Login Buttons */}
            <div className="space-y-3 mb-4">
              <Button variant="outline" className="w-full" disabled>
                <SiGoogle className="mr-2 h-4 w-4" />
                Continue with Google
                <span className="text-xs ml-2 text-muted-foreground">
                  (Coming Soon)
                </span>
              </Button>
              <Button variant="outline" className="w-full" disabled>
                <SiApple className="mr-2 h-4 w-4" />
                Continue with Apple
                <span className="text-xs ml-2 text-muted-foreground">
                  (Coming Soon)
                </span>
              </Button>
              <Button variant="outline" className="w-full" disabled>
                <SiFacebook className="mr-2 h-4 w-4" />
                Continue with Facebook
                <span className="text-xs ml-2 text-muted-foreground">
                  (Coming Soon)
                </span>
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
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          onBlur={(e) => {
                            field.onBlur();

                            if (!isRegister) {
                              checkUsernameVerification(e.target.value, toast);
                            }
                          }}
                        />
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

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isRegister ? "Creating Account..." : "Signing In..."}
                    </>
                  ) : isRegister ? (
                    "Register"
                  ) : (
                    "Login"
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
                  ? "Already have an account? Login"
                  : "Don't have an account? Register"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
