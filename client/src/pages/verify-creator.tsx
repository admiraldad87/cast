import React, { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Cross, Check, AlertTriangle, Copy, ExternalLink } from "lucide-react";

// Creator interface for the page
interface Creator {
  id: number;
  creator_channel_name: string;
  creator_channel_description: string | null;
  creator_channel_youtube: string | null;
  creator_channel_tiktok: string | null;
  creator_channel_instagram: string | null;
  creator_channel_facebook: string | null;
  creator_channel_x: string | null;
  owner_id: number | null;
  verified: boolean;
  verification_date: string | null;
}

// Form schema
const formSchema = z.object({
  youtube: z.string().url("Please enter a valid YouTube URL").optional().or(z.literal("")),
  tiktok: z.string().url("Please enter a valid TikTok URL").optional().or(z.literal("")),
  instagram: z.string().url("Please enter a valid Instagram URL").optional().or(z.literal("")),
  facebook: z.string().url("Please enter a valid Facebook URL").optional().or(z.literal("")),
  twitter: z.string().url("Please enter a valid Twitter URL").optional().or(z.literal("")),
}).refine(data => 
  data.youtube || data.tiktok || data.instagram || data.facebook || data.twitter, 
  { message: "At least one social media link is required" }
);

// Type for verification response
type VerificationResponse = {
  success: boolean;
  verificationCode: string;
  requestId: number;
  message: string;
  socialMediaLinks: {
    youtube?: string;
    tiktok?: string;
    instagram?: string;
    facebook?: string;
    twitter?: string;
  };
};

export default function VerifyCreatorPage() {
  const { id } = useParams();
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [verificationStep, setVerificationStep] = useState<'start' | 'verification' | 'success' | 'error'>('start');
  const [verificationData, setVerificationData] = useState<VerificationResponse | null>(null);
  
  // Get current user data to check authentication
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  }) as { data: any };

  // Check if user is logged in
  useEffect(() => {
    if (!user || user.id === -1) {
      toast({
        variant: "destructive",
        title: "Authentication required",
        description: "Please log in to claim a creator page",
      });
      navigate("/login");
    }
  }, [user, navigate, toast]);

  // Fetch creator details
  const {
    data: creator,
    isLoading: creatorLoading,
    error: creatorError,
  } = useQuery<Creator>({
    queryKey: [`/api/creators/${id}`],
    enabled: !!id,
  });

  // Form for social media links
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      youtube: "",
      tiktok: "",
      instagram: "",
      facebook: "",
      twitter: "",
    },
  });
  
  // Update form values when creator data is loaded
  React.useEffect(() => {
    if (creator) {
      form.reset({
        youtube: creator.creator_channel_youtube || "",
        tiktok: creator.creator_channel_tiktok || "",
        instagram: creator.creator_channel_instagram || "",
        facebook: creator.creator_channel_facebook || "",
        twitter: creator.creator_channel_x || "",
      });
    }
  }, [creator, form]);

  // Start verification process mutation
  const startVerificationMutation = useMutation({
    mutationFn: async (data: z.infer<typeof formSchema>) => {
      const response = await fetch(`/api/creators/${id}/verify/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ socialMediaLinks: data }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to start verification");
      }

      return response.json();
    },
    onSuccess: (data: VerificationResponse) => {
      setVerificationData(data);
      setVerificationStep('verification');
      toast({
        title: "Verification started",
        description: "Please add the verification code to one of your social media profiles",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Verification error",
        description: error instanceof Error ? error.message : "Failed to start verification",
      });
      setVerificationStep('error');
    },
  });

  // Check verification status mutation
  const checkVerificationMutation = useMutation({
    mutationFn: async () => {
      if (!verificationData?.requestId) {
        throw new Error("No verification request in progress");
      }
      
      const response = await fetch(`/api/creators/${id}/verify/check/${verificationData.requestId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to check verification status");
      }

      return response.json();
    },
    onSuccess: (data) => {
      if (data.verified) {
        setVerificationStep('success');
        toast({
          title: "Verification successful!",
          description: "You've successfully claimed this creator page",
        });
        // Refresh creator data
        queryClient.invalidateQueries({ queryKey: [`/api/creators/${id}`] });
      } else {
        toast({
          variant: "default",
          title: "Verification pending",
          description: "We couldn't find your verification code yet. Make sure it's visible in your profile and try again.",
        });
      }
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Verification check failed",
        description: error instanceof Error ? error.message : "Failed to check verification status",
      });
    },
  });

  // Handle form submission
  function onSubmit(values: z.infer<typeof formSchema>) {
    startVerificationMutation.mutate(values);
  }

  // Copy verification code to clipboard
  function copyVerificationCode() {
    if (verificationData?.verificationCode) {
      navigator.clipboard.writeText(verificationData.verificationCode);
      toast({
        title: "Copied!",
        description: "Verification code copied to clipboard",
      });
    }
  }

  // Check if creator is already claimed
  if (creator && creator.owner_id) {
    return (
      <div className="container py-8 max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Creator Already Claimed</CardTitle>
            <CardDescription>
              This creator page has already been claimed by another user.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert className="bg-amber-50 border-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertTitle>This page is already owned</AlertTitle>
              <AlertDescription>
                If you believe this is an error, please contact support.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button onClick={() => navigate(`/creator/${id}`)}>Return to Creator Page</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Loading state
  if (creatorLoading) {
    return (
      <div className="container py-8 max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Loading Creator Info</CardTitle>
            <CardDescription>
              Please wait while we load the creator details...
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-8">
            <div className="animate-pulse h-8 w-32 bg-gray-200 rounded"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (creatorError || !creator) {
    return (
      <div className="container py-8 max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>
              We couldn't load the creator details. Please try again.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertTitle>Failed to load creator</AlertTitle>
              <AlertDescription>
                There was an error loading the creator details. Please try again or contact support.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-3xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Verify {creator.creator_channel_name}</CardTitle>
          <CardDescription>
            Complete the verification process to claim this creator page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {verificationStep === 'start' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium">Claim Your Creator Page</h3>
                <p className="text-muted-foreground mt-1">
                  To verify that you are the owner of this creator page, you'll need to add a verification code to one of your social media profiles.
                </p>
              </div>

              <Separator />

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="youtube"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>YouTube Channel URL</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://www.youtube.com/@YourChannelName" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          The full URL to your YouTube channel
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tiktok"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>TikTok Profile URL</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://www.tiktok.com/@username" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          The full URL to your TikTok profile
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="instagram"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instagram Profile URL</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://www.instagram.com/username" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          The full URL to your Instagram profile
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end mt-6">
                    <Button 
                      type="submit" 
                      disabled={startVerificationMutation.isPending}
                    >
                      {startVerificationMutation.isPending ? "Starting..." : "Start Verification"}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}

          {verificationStep === 'verification' && verificationData && (
            <div className="space-y-6">
              <Alert className="bg-blue-50 border-blue-200">
                <AlertTitle>Add this code to your social media profile</AlertTitle>
                <AlertDescription>
                  Add the verification code below to your social media bio/about section. This helps us verify you're the real owner.
                </AlertDescription>
              </Alert>

              <div className="flex flex-col items-center justify-center py-6 space-y-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Your Verification Code:</p>
                  <div className="flex items-center justify-center mt-2 gap-2">
                    <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-lg font-semibold">
                      {verificationData.verificationCode}
                    </code>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={copyVerificationCode}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="mt-6 text-center space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Add this verification code to one of your social media profiles. You can put it in your bio, about section, or description.
                  </p>
                  
                  <Alert className="bg-yellow-50 border-yellow-200 text-left">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertTitle>Important</AlertTitle>
                    <AlertDescription>
                      Your social media profile must be <strong>publicly available</strong> for our verification system to work. 
                      Make sure your profile is set to public before proceeding.
                    </AlertDescription>
                  </Alert>
                  
                  {Object.entries(verificationData.socialMediaLinks).map(([platform, url]) => {
                    if (!url) return null;
                    return (
                      <Button 
                        key={platform} 
                        variant="outline" 
                        size="sm" 
                        className="gap-2"
                        asChild
                      >
                        <a href={url as string} target="_blank" rel="noopener noreferrer">
                          Edit your {platform.charAt(0).toUpperCase() + platform.slice(1)} profile
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    )
                  })}
                </div>
              </div>

              <Separator />

              <div className="flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => setVerificationStep('start')}
                >
                  Back
                </Button>
                <Button 
                  onClick={() => checkVerificationMutation.mutate()} 
                  disabled={checkVerificationMutation.isPending}
                >
                  {checkVerificationMutation.isPending ? "Checking..." : "I've added the code, verify now"}
                </Button>
              </div>
            </div>
          )}

          {verificationStep === 'success' && (
            <div className="space-y-6">
              <div className="flex flex-col items-center justify-center py-10 space-y-4">
                <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
                  <Check className="h-10 w-10 text-green-600" />
                </div>
                <h3 className="text-2xl font-medium text-center">Verification Successful!</h3>
                <p className="text-muted-foreground text-center max-w-md">
                  You've successfully claimed this creator page. You can now manage your creator page and content.
                </p>
              </div>

              <div className="flex justify-center">
                <Button 
                  onClick={() => navigate(`/creator-dashboard/${id}`)}
                  size="lg"
                >
                  Go to Creator Dashboard
                </Button>
              </div>
            </div>
          )}

          {verificationStep === 'error' && (
            <div className="space-y-6">
              <Alert variant="destructive">
                <AlertTitle>Verification Failed</AlertTitle>
                <AlertDescription>
                  We encountered an error during the verification process. Please try again or contact support.
                </AlertDescription>
              </Alert>

              <div className="flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => navigate(`/creator/${id}`)}
                >
                  Return to Creator Page
                </Button>
                <Button 
                  onClick={() => setVerificationStep('start')}
                >
                  Try Again
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}