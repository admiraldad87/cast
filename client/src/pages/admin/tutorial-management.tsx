import * as React from 'react';
import { useState, useTransition, Suspense } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { OnboardingTutorial } from '@/components/tutorial/onboarding-tutorial';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, PenLine, Plus, Trash2, ChevronRight, BookOpen, Users, ArrowLeft } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";

// Define the types for tutorials
interface Tutorial {
  id: number;
  title: string;
  description: string | null;
  icon: string | null;
  totalReward: number;
  requiredRole: string;
  status: 'draft' | 'published' | 'archived';
  isOnboarding: boolean;
  autoStart: boolean;
  skippable: boolean;
  triggerPage: string | null;
  createdAt: string;
  updatedAt: string;
  steps?: TutorialStep[];
  userProgressCount?: number;
  completedCount?: number;
  skippedCount?: number;
}

interface TutorialStep {
  id: number;
  tutorialId: number;
  title: string;
  content: string;
  stepType: string;
  stepReward: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

// Define the validation schema for tutorial form
const tutorialFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().optional().nullable(),
  icon: z.string().optional().nullable(),
  requiredRole: z.string().default("user"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  isOnboarding: z.boolean().default(false),
  autoStart: z.boolean().default(false),
  skippable: z.boolean().default(true),
  triggerPage: z.string().optional().nullable(),
});

// Define the validation schema for tutorial step form
const tutorialStepFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  content: z.string().min(5, "Content must be at least 5 characters"),
  stepType: z.string().default("text"),
  stepReward: z.number().default(0),
  order: z.number().min(1, "Order must be at least 1"),
});

type TutorialFormValues = z.infer<typeof tutorialFormSchema>;
type TutorialStepFormValues = z.infer<typeof tutorialStepFormSchema>;

// Wrap the entire component in a function that provides error boundary and suspense fallback
export default function TutorialManagementWrapper() {
  return (
    <React.Suspense fallback={
      <div className="container mx-auto p-8 flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    }>
      <TutorialManagement />
    </React.Suspense>
  );
}

// The actual component implementation
function TutorialManagement() {
  const [showTutorial, setShowTutorial] = useState(false);
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [isEditingTutorial, setIsEditingTutorial] = useState(false);
  const [currentStep, setCurrentStep] = useState<TutorialStep | null>(null);
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [isEditingStep, setIsEditingStep] = useState(false);
  const [showNewTutorialDialog, setShowNewTutorialDialog] = useState(false);
  const [isPending, startTransition] = useTransition();
  
  const queryClient = useQueryClient();

  // Fetch tutorials list
  const { data: tutorials, isLoading: loadingTutorials } = useQuery({
    queryKey: ['/api/tutorials/list'],
    queryFn: async () => {
      try {
        console.log("Starting tutorial list fetch");
        const response = await fetch('/api/tutorials/list', {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          cache: 'no-store'  // Force fresh data
        });
        
        if (!response.ok) {
          console.error("Tutorial list fetch failed with status:", response.status);
          throw new Error(`Failed to fetch tutorials: ${response.status}`);
        }
        
        const text = await response.text();
        console.log("Raw response:", text);
        
        // Check if response is empty
        if (!text || text.trim() === '') {
          console.warn("Received empty response");
          return [];
        }
        
        // Safely parse the response
        let data;
        try {
          data = JSON.parse(text);
          console.log("Parsed data:", data);
        } catch (e) {
          console.error("JSON parse error:", e);
          return [];
        }
        
        console.log("TUTORIALS API RESPONSE:", data);
        
        // Always ensure we have an array - with enhanced array detection
        let tutorialsArray = [];
        
        if (Array.isArray(data)) {
          // Data is already an array
          tutorialsArray = data;
        } else if (data && typeof data === 'object') {
          if (data.id) {
            // Single tutorial object
            tutorialsArray = [data];
          } else if (data[0] || data[1] || data[2]) {
            // Might be an array-like object with numeric indices
            const converted = Object.values(data).filter(val => val && typeof val === 'object');
            if (converted.length > 0) {
              tutorialsArray = converted;
            } else {
              tutorialsArray = [data];
            }
          } else {
            // Object but not a tutorial or array-like, just wrap it
            tutorialsArray = [data];
          }
        }
        
        console.log("PROCESSED TUTORIALS:", tutorialsArray);
        console.log("PROCESSED TUTORIALS LENGTH:", tutorialsArray.length);
        
        return tutorialsArray;
      } catch (error) {
        console.error("Error in tutorial fetch:", error);
        toast({
          title: "Error",
          description: "Failed to load tutorials. Please try refreshing the page.",
          variant: "destructive"
        });
        return [];
      }
    },
    staleTime: 0, // Always fetch fresh data
    retry: 2
  });

  // Fetch tutorial details by id when selected
  const { data: tutorialDetails, isLoading: loadingTutorialDetails } = useQuery({
    queryKey: ['/api/tutorials', selectedTutorial?.id],
    queryFn: async () => {
      const response = await fetch(`/api/tutorials/${selectedTutorial?.id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch tutorial details');
      }
      return response.json() as Promise<Tutorial>;
    },
    enabled: !!selectedTutorial?.id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Form for adding/editing tutorials
  const tutorialForm = useForm<TutorialFormValues>({
    resolver: zodResolver(tutorialFormSchema),
    defaultValues: {
      title: '',
      description: '',
      icon: '',
      requiredRole: 'user',
      status: 'draft',
      isOnboarding: false,
      autoStart: false,
      skippable: true,
      triggerPage: '',
    }
  });

  // Form for adding/editing steps
  const stepForm = useForm<TutorialStepFormValues>({
    resolver: zodResolver(tutorialStepFormSchema),
    defaultValues: {
      title: '',
      content: '',
      stepType: 'text',
      stepReward: 0,
      order: 1,
    }
  });

  // Reset tutorial progress mutation
  const resetTutorialMutation = useMutation({
    mutationFn: async (tutorialId: number) => {
      return apiRequest(`/api/tutorials/reset`, {
        method: 'POST',
        data: { tutorialId }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status'] });
      toast({
        title: 'Tutorial progress reset',
        description: 'You can now view the tutorial again',
      });
      // Show the tutorial after reset
      setShowTutorial(true);
    },
    onError: (error) => {
      console.error('Error resetting tutorial progress:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset tutorial progress',
        variant: 'destructive',
      });
    }
  });

  // Create tutorial mutation
  const createTutorialMutation = useMutation({
    mutationFn: async (data: TutorialFormValues) => {
      return apiRequest(`/api/tutorials`, {
        method: 'POST',
        data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/list'] });
      toast({
        title: 'Tutorial created',
        description: 'The tutorial has been created successfully',
      });
      setShowNewTutorialDialog(false);
      tutorialForm.reset();
    },
    onError: (error) => {
      console.error('Error creating tutorial:', error);
      toast({
        title: 'Error',
        description: 'Failed to create tutorial',
        variant: 'destructive',
      });
    }
  });

  // Update tutorial mutation
  const updateTutorialMutation = useMutation({
    mutationFn: async (data: { id: number, tutorial: TutorialFormValues }) => {
      return apiRequest(`/api/tutorials/${data.id}`, {
        method: 'PATCH',
        data: data.tutorial
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/list'] });
      if (selectedTutorial) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorial.id] });
      }
      toast({
        title: 'Tutorial updated',
        description: 'The tutorial has been updated successfully',
      });
      setIsEditingTutorial(false);
    },
    onError: (error) => {
      console.error('Error updating tutorial:', error);
      toast({
        title: 'Error',
        description: 'Failed to update tutorial',
        variant: 'destructive',
      });
    }
  });

  // Add tutorial step mutation
  const addStepMutation = useMutation({
    mutationFn: async (data: { tutorialId: number, step: TutorialStepFormValues }) => {
      return apiRequest(`/api/tutorials/${data.tutorialId}/steps`, {
        method: 'POST',
        data: data.step
      });
    },
    onSuccess: () => {
      if (selectedTutorial) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorial.id] });
      }
      toast({
        title: 'Step added',
        description: 'The tutorial step has been added successfully',
      });
      setIsAddingStep(false);
      stepForm.reset();
    },
    onError: (error) => {
      console.error('Error adding step:', error);
      toast({
        title: 'Error',
        description: 'Failed to add tutorial step',
        variant: 'destructive',
      });
    }
  });

  // Update tutorial step mutation
  const updateStepMutation = useMutation({
    mutationFn: async (data: { 
      tutorialId: number, 
      stepId: number, 
      step: TutorialStepFormValues 
    }) => {
      return apiRequest(`/api/tutorials/${data.tutorialId}/steps/${data.stepId}`, {
        method: 'PATCH',
        data: data.step
      });
    },
    onSuccess: () => {
      if (selectedTutorial) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorial.id] });
      }
      toast({
        title: 'Step updated',
        description: 'The tutorial step has been updated successfully',
      });
      setIsEditingStep(false);
      stepForm.reset();
    },
    onError: (error) => {
      console.error('Error updating step:', error);
      toast({
        title: 'Error',
        description: 'Failed to update tutorial step',
        variant: 'destructive',
      });
    }
  });

  // Delete tutorial step mutation
  const deleteStepMutation = useMutation({
    mutationFn: async (data: { tutorialId: number, stepId: number }) => {
      return apiRequest(`/api/tutorials/${data.tutorialId}/steps/${data.stepId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      if (selectedTutorial) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorial.id] });
      }
      toast({
        title: 'Step deleted',
        description: 'The tutorial step has been deleted successfully',
      });
    },
    onError: (error) => {
      console.error('Error deleting step:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete tutorial step',
        variant: 'destructive',
      });
    }
  });

  const handleViewTutorial = (tutorial: Tutorial) => {
    startTransition(() => {
      setSelectedTutorial(tutorial);
      setShowTutorial(true);
    });
  };

  const handleResetAndView = (tutorial: Tutorial) => {
    startTransition(() => {
      setSelectedTutorial(tutorial);
      resetTutorialMutation.mutate(tutorial.id);
    });
  };

  const handleEditTutorial = (tutorial: Tutorial) => {
    startTransition(() => {
      setSelectedTutorial(tutorial);
      tutorialForm.reset({
        title: tutorial.title,
        description: tutorial.description || undefined,
        icon: tutorial.icon || undefined,
        requiredRole: tutorial.requiredRole,
        status: tutorial.status,
        isOnboarding: tutorial.isOnboarding,
        autoStart: tutorial.autoStart,
        skippable: tutorial.skippable,
        triggerPage: tutorial.triggerPage || undefined,
      });
      setIsEditingTutorial(true);
    });
  };

  const handleAddStep = () => {
    if (!selectedTutorial) return;
    
    startTransition(() => {
      stepForm.reset({
        title: '',
        content: '',
        stepType: 'text',
        stepReward: 0,
        order: tutorialDetails?.steps?.length ? tutorialDetails.steps.length + 1 : 1,
      });
      setIsAddingStep(true);
    });
  };

  const handleEditStep = (step: TutorialStep) => {
    startTransition(() => {
      setCurrentStep(step);
      stepForm.reset({
        title: step.title,
        content: step.content,
        stepType: step.stepType,
        stepReward: step.stepReward,
        order: step.order,
      });
      setIsEditingStep(true);
    });
  };

  const handleDeleteStep = (step: TutorialStep) => {
    if (!selectedTutorial) return;
    
    if (confirm('Are you sure you want to delete this step?')) {
      startTransition(() => {
        deleteStepMutation.mutate({ 
          tutorialId: selectedTutorial.id,
          stepId: step.id
        });
      });
    }
  };

  const handleSubmitTutorial = (data: TutorialFormValues) => {
    startTransition(() => {
      if (isEditingTutorial && selectedTutorial) {
        updateTutorialMutation.mutate({
          id: selectedTutorial.id,
          tutorial: data
        });
      } else {
        createTutorialMutation.mutate(data);
      }
    });
  };

  const handleSubmitStep = (data: TutorialStepFormValues) => {
    if (!selectedTutorial) return;
    
    startTransition(() => {
      if (isEditingStep && currentStep) {
        updateStepMutation.mutate({
          tutorialId: selectedTutorial.id,
          stepId: currentStep.id,
          step: data
        });
      } else {
        addStepMutation.mutate({
          tutorialId: selectedTutorial.id,
          step: data
        });
      }
    });
  };

  const handleBackToList = () => {
    setSelectedTutorial(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge className="bg-green-500">Published</Badge>;
      case 'draft':
        return <Badge variant="outline">Draft</Badge>;
      case 'archived':
        return <Badge variant="secondary">Archived</Badge>;
      default:
        return null;
    }
  };

  // Simplified render function without tabs
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Tutorial Management</h1>
      
      {/* Display Tutorial Preview Modal */}
      {showTutorial && selectedTutorial && (
        <OnboardingTutorial 
          tutorialId={selectedTutorial.id} 
          onClose={() => setShowTutorial(false)} 
        />
      )}
      
      {/* New Tutorial Dialog */}
      <Dialog open={showNewTutorialDialog} onOpenChange={setShowNewTutorialDialog}>
        <DialogTrigger asChild>
          <Button className="mb-4">
            <Plus className="mr-2 h-4 w-4" />
            Create New Tutorial
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Tutorial</DialogTitle>
            <DialogDescription>
              Enter the details for your new tutorial.
            </DialogDescription>
          </DialogHeader>
          <Form {...tutorialForm}>
            <form onSubmit={tutorialForm.handleSubmit(handleSubmitTutorial)} className="space-y-4">
              <FormField
                control={tutorialForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter tutorial title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={tutorialForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter tutorial description" 
                        {...field} 
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={tutorialForm.control}
                  name="isOnboarding"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-3 border rounded-md">
                      <div className="space-y-0.5">
                        <FormLabel>Onboarding Tutorial</FormLabel>
                        <FormDescription>
                          Show to new users
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={tutorialForm.control}
                  name="skippable"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-3 border rounded-md">
                      <div className="space-y-0.5">
                        <FormLabel>Skippable</FormLabel>
                        <FormDescription>
                          Allow users to skip
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={tutorialForm.control}
                name="triggerPage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trigger Page</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., /creeks" 
                        {...field} 
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormDescription>
                      The page that will trigger this tutorial. Leave empty for manual triggers.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={tutorialForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <div className="relative">
                      <select
                        className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        value={field.value}
                        onChange={field.onChange}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Tutorial
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Tutorial Dialog */}
      <Dialog open={isEditingTutorial} onOpenChange={setIsEditingTutorial}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Tutorial</DialogTitle>
            <DialogDescription>
              Update the tutorial details.
            </DialogDescription>
          </DialogHeader>
          <Form {...tutorialForm}>
            <form onSubmit={tutorialForm.handleSubmit(handleSubmitTutorial)} className="space-y-4">
              <FormField
                control={tutorialForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter tutorial title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={tutorialForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter tutorial description" 
                        {...field} 
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={tutorialForm.control}
                  name="isOnboarding"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-3 border rounded-md">
                      <div className="space-y-0.5">
                        <FormLabel>Onboarding Tutorial</FormLabel>
                        <FormDescription>
                          Show to new users
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={tutorialForm.control}
                  name="skippable"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-3 border rounded-md">
                      <div className="space-y-0.5">
                        <FormLabel>Skippable</FormLabel>
                        <FormDescription>
                          Allow users to skip
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={tutorialForm.control}
                name="triggerPage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trigger Page</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., /creeks" 
                        {...field} 
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormDescription>
                      The page that will trigger this tutorial. Leave empty for manual triggers.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={tutorialForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <div className="relative">
                      <select
                        className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                        value={field.value}
                        onChange={field.onChange}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Update Tutorial
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Add Step Dialog */}
      <Dialog open={isAddingStep} onOpenChange={setIsAddingStep}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Tutorial Step</DialogTitle>
            <DialogDescription>
              Add a new step to the tutorial.
            </DialogDescription>
          </DialogHeader>
          <Form {...stepForm}>
            <form onSubmit={stepForm.handleSubmit(handleSubmitStep)} className="space-y-4">
              <FormField
                control={stepForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter step title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={stepForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter step content" 
                        {...field} 
                        rows={4}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={stepForm.control}
                  name="stepType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Step Type</FormLabel>
                      <div className="relative">
                        <select
                          className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          <option value="text">Text</option>
                          <option value="info">Info</option>
                          <option value="action">Action</option>
                        </select>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={stepForm.control}
                  name="stepReward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Step Reward (Bass Coins)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={stepForm.control}
                name="order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="1" 
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Add Step
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Step Dialog */}
      <Dialog open={isEditingStep} onOpenChange={setIsEditingStep}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Tutorial Step</DialogTitle>
            <DialogDescription>
              Update the tutorial step.
            </DialogDescription>
          </DialogHeader>
          <Form {...stepForm}>
            <form onSubmit={stepForm.handleSubmit(handleSubmitStep)} className="space-y-4">
              <FormField
                control={stepForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter step title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={stepForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter step content" 
                        {...field} 
                        rows={4}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={stepForm.control}
                  name="stepType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Step Type</FormLabel>
                      <div className="relative">
                        <select
                          className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          <option value="text">Text</option>
                          <option value="info">Info</option>
                          <option value="action">Action</option>
                        </select>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={stepForm.control}
                  name="stepReward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Step Reward (Bass Coins)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={stepForm.control}
                name="order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="1" 
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Update Step
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Main Content */}
      <div className="space-y-6">
        {selectedTutorial ? (
          // Tutorial Details View
          <div>
            <div className="flex items-center mb-4">
              <Button 
                variant="outline" 
                size="sm" 
                className="mr-2"
                onClick={handleBackToList}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to List
              </Button>
              <h2 className="text-xl font-semibold">{selectedTutorial.title}</h2>
              {getStatusBadge(selectedTutorial.status)}
            </div>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>Tutorial Details</CardTitle>
                    <CardDescription>{selectedTutorial.description}</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleEditTutorial(selectedTutorial)}
                    >
                      <PenLine className="h-4 w-4 mr-2" />
                      Edit Tutorial
                    </Button>
                    <Button 
                      size="sm"
                      onClick={() => handleViewTutorial(selectedTutorial)}
                    >
                      <BookOpen className="h-4 w-4 mr-2" />
                      Preview
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Onboarding Tutorial</p>
                    <p>{selectedTutorial.isOnboarding ? 'Yes' : 'No'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Skippable</p>
                    <p>{selectedTutorial.skippable ? 'Yes' : 'No'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Auto Start</p>
                    <p>{selectedTutorial.autoStart ? 'Yes' : 'No'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Trigger Page</p>
                    <p>{selectedTutorial.triggerPage || 'None'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Total Reward</p>
                    <p>{selectedTutorial.totalReward || 0} Bass Coins</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Required Role</p>
                    <p>{selectedTutorial.requiredRole}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="mt-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Tutorial Steps</h3>
                <Button 
                  size="sm"
                  onClick={handleAddStep}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Step
                </Button>
              </div>

              {loadingTutorialDetails ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : tutorialDetails?.steps && tutorialDetails.steps.length > 0 ? (
                <div className="space-y-4">
                  {tutorialDetails.steps
                    .sort((a, b) => a.order - b.order)
                    .map((step) => (
                      <Card key={step.id}>
                        <CardHeader className="py-4">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center">
                              <div className="h-6 w-6 rounded-full bg-primary text-white flex items-center justify-center mr-2">
                                {step.order}
                              </div>
                              <CardTitle className="text-md">{step.title}</CardTitle>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleEditStep(step)}
                              >
                                <PenLine className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="text-destructive border-destructive hover:bg-destructive/10"
                                onClick={() => handleDeleteStep(step)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="py-2">
                          <p className="text-muted-foreground whitespace-pre-wrap">{step.content}</p>
                          <div className="flex mt-2 gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center">
                              Type: <Badge variant="outline" className="ml-1">{step.stepType}</Badge>
                            </div>
                            <div className="flex items-center">
                              Reward: <Badge variant="outline" className="ml-1">{step.stepReward} Coins</Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-6">
                    <p className="text-center text-muted-foreground">
                      No steps found for this tutorial. Click "Add Step" to create the first step.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        ) : (
          // Tutorial List View
          <Card>
            <CardHeader>
              <CardTitle>Available Tutorials</CardTitle>
              <CardDescription>
                Manage all your tutorials from this dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingTutorials ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : tutorials && tutorials.length > 0 ? (
                <div className="grid gap-4">
                  {console.log("RENDERING TUTORIALS:", tutorials)}
                  {(tutorials || []).map((tutorial) => (
                    <div 
                      key={tutorial.id} 
                      className="p-4 border rounded-lg hover:border-primary cursor-pointer"
                      onClick={() => setSelectedTutorial(tutorial)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{tutorial.title}</h3>
                            {getStatusBadge(tutorial.status)}
                            {tutorial.isOnboarding && (
                              <Badge variant="secondary">Onboarding</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{tutorial.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewTutorial(tutorial);
                            }}
                          >
                            <BookOpen className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTutorial(tutorial);
                            }}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex gap-2 text-xs text-muted-foreground">
                        <div className="flex items-center">
                          <Users className="h-3 w-3 mr-1" />
                          Progress: {tutorial.userProgressCount || 0} users
                        </div>
                        <div>
                          Completed: {tutorial.completedCount || 0}
                        </div>
                        <div>
                          Skipped: {tutorial.skippedCount || 0}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  No tutorials found in the system. Create your first tutorial using the button above.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}