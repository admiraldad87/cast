import * as React from 'react';
import { useState, useTransition, Suspense } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { OnboardingTutorial } from '@/components/tutorial/onboarding-tutorial';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, PenLine, Plus, Trash2, ChevronRight, BookOpen, Users } from 'lucide-react';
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
  // Note: In the database this is "order", not "stepOrder"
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
  // This matches the database column name which is "order", not "stepOrder"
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
  const [selectedTutorialId, setSelectedTutorialId] = useState(1); // Default to onboarding tutorial
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditingTutorial, setIsEditingTutorial] = useState(false);
  const [currentTutorial, setCurrentTutorial] = useState<Tutorial | null>(null);
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [isEditingStep, setIsEditingStep] = useState(false);
  const [currentStep, setCurrentStep] = useState<TutorialStep | null>(null);
  const [showNewTutorialDialog, setShowNewTutorialDialog] = useState(false);
  const [isPending, startTransition] = useTransition();
  
  const queryClient = useQueryClient();

  // Fetch tutorials list
  const { data: tutorials, isLoading: loadingTutorials } = useQuery({
    queryKey: ['/api/tutorials/list'],
    queryFn: async () => {
      const response = await fetch('/api/tutorials/list');
      if (!response.ok) {
        throw new Error('Failed to fetch tutorials');
      }
      return response.json() as Promise<Tutorial[]>;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch tutorial details by id
  const { data: tutorialDetails, isLoading: loadingTutorialDetails } = useQuery({
    queryKey: ['/api/tutorials', selectedTutorialId],
    queryFn: async () => {
      const response = await fetch(`/api/tutorials/${selectedTutorialId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch tutorial details');
      }
      return response.json() as Promise<Tutorial>;
    },
    enabled: !!selectedTutorialId && activeTab === 'details',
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
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorialId] });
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
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorialId] });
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
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorialId] });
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
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials', selectedTutorialId] });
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

  const handleResetAndView = (tutorialId: number) => {
    startTransition(() => {
      setSelectedTutorialId(tutorialId);
      resetTutorialMutation.mutate(tutorialId);
    });
  };

  const handleViewTutorial = (tutorialId: number) => {
    startTransition(() => {
      setSelectedTutorialId(tutorialId);
      setShowTutorial(true);
    });
  };

  const handleEditTutorial = (tutorial: Tutorial) => {
    startTransition(() => {
      setCurrentTutorial(tutorial);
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

  const handleDeleteStep = (stepId: number) => {
    if (confirm('Are you sure you want to delete this step?')) {
      startTransition(() => {
        deleteStepMutation.mutate({ 
          tutorialId: selectedTutorialId,
          stepId
        });
      });
    }
  };

  const handleSubmitTutorial = (data: TutorialFormValues) => {
    startTransition(() => {
      if (isEditingTutorial && currentTutorial) {
        updateTutorialMutation.mutate({
          id: currentTutorial.id,
          tutorial: data
        });
      } else {
        createTutorialMutation.mutate(data);
      }
    });
  };

  const handleSubmitStep = (data: TutorialStepFormValues) => {
    startTransition(() => {
      if (isEditingStep && currentStep) {
        updateStepMutation.mutate({
          tutorialId: selectedTutorialId,
          stepId: currentStep.id,
          step: data
        });
      } else {
        addStepMutation.mutate({
          tutorialId: selectedTutorialId,
          step: data
        });
      }
    });
  };

  const handleTutorialSelect = (tutorialId: number) => {
    // Use startTransition to avoid suspension during state update
    startTransition(() => {
      setSelectedTutorialId(tutorialId);
      setActiveTab('details');
    });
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

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Tutorial Management</h1>
      
      <div className="flex justify-between mb-6">
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="w-full"
        >
          <TabsList className="mb-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="details" disabled={!selectedTutorialId}>
              Tutorial Details
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="space-y-6">
              <div className="flex justify-end">
                <Dialog open={showNewTutorialDialog} onOpenChange={setShowNewTutorialDialog}>
                  <DialogTrigger asChild>
                    <Button>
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

                        <DialogFooter>
                          <Button 
                            type="submit" 
                            disabled={createTutorialMutation.isPending}
                          >
                            {createTutorialMutation.isPending ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Creating...
                              </>
                            ) : (
                              'Create Tutorial'
                            )}
                          </Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Test Onboarding Tutorial</CardTitle>
                  <CardDescription>
                    Preview and test the onboarding experience for new users
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-4">
                    <div className="flex gap-4">
                      <Button 
                        onClick={() => handleViewTutorial(1)} 
                        variant="outline"
                      >
                        <BookOpen className="mr-2 h-4 w-4" />
                        View Tutorial
                      </Button>
                      <Button 
                        onClick={() => handleResetAndView(1)}
                        disabled={resetTutorialMutation.isPending}
                      >
                        {resetTutorialMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Resetting...
                          </>
                        ) : (
                          'Reset & View Tutorial'
                        )}
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      "View Tutorial" shows the tutorial without resetting your progress. <br />
                      "Reset & View Tutorial" clears your progress and shows the tutorial as if you're a new user.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Display available tutorials */}
              <Card>
                <CardHeader>
                  <CardTitle>Available Tutorials</CardTitle>
                  <CardDescription>
                    List of all tutorials in the system
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingTutorials ? (
                    <div className="flex justify-center p-4">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {tutorials && tutorials.length > 0 ? (
                        tutorials.map((tutorial: Tutorial) => (
                          <div 
                            key={tutorial.id} 
                            className="p-4 border rounded-lg"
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
                                  onClick={() => handleViewTutorial(tutorial.id)}
                                >
                                  <BookOpen className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleTutorialSelect(tutorial.id)}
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
                        ))
                      ) : (
                        <p className="text-center text-muted-foreground py-4">
                          No tutorials found in the system
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="details">
            {loadingTutorialDetails ? (
              <div className="flex justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : tutorialDetails ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {tutorialDetails.title}
                        {getStatusBadge(tutorialDetails.status)}
                      </CardTitle>
                      <CardDescription>
                        {tutorialDetails.description}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleEditTutorial(tutorialDetails)}
                      >
                        <PenLine className="h-4 w-4 mr-2" />
                        Edit Tutorial
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => handleViewTutorial(tutorialDetails.id)}
                      >
                        <BookOpen className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <h3 className="text-sm font-medium">Tutorial Settings</h3>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>Status: <span className="font-medium">{tutorialDetails.status}</span></li>
                          <li>Required Role: <span className="font-medium">{tutorialDetails.requiredRole}</span></li>
                          <li>Onboarding Tutorial: <span className="font-medium">{tutorialDetails.isOnboarding ? 'Yes' : 'No'}</span></li>
                          <li>Auto Start: <span className="font-medium">{tutorialDetails.autoStart ? 'Yes' : 'No'}</span></li>
                          <li>Skippable: <span className="font-medium">{tutorialDetails.skippable ? 'Yes' : 'No'}</span></li>
                          {tutorialDetails.triggerPage && (
                            <li>Trigger Page: <span className="font-medium">{tutorialDetails.triggerPage}</span></li>
                          )}
                        </ul>
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-medium">Analytics</h3>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>Users Started: <span className="font-medium">{tutorialDetails.userProgressCount || 0}</span></li>
                          <li>Users Completed: <span className="font-medium">{tutorialDetails.completedCount || 0}</span></li>
                          <li>Users Skipped: <span className="font-medium">{tutorialDetails.skippedCount || 0}</span></li>
                          <li>Completion Rate: <span className="font-medium">
                            {tutorialDetails.userProgressCount ? 
                              `${Math.round((tutorialDetails.completedCount || 0) / tutorialDetails.userProgressCount * 100)}%` : 
                              'N/A'}
                          </span></li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Tutorial Steps</CardTitle>
                      <CardDescription>
                        Manage the steps for this tutorial
                      </CardDescription>
                    </div>
                    <Button onClick={handleAddStep}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Step
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {tutorialDetails.steps?.length ? (
                      <div className="space-y-4">
                        {tutorialDetails.steps.map((step: TutorialStep, index) => (
                          <div 
                            key={step.id} 
                            className="p-4 border rounded-lg flex justify-between items-start"
                          >
                            <div className="flex">
                              <div className="bg-primary text-primary-foreground rounded-full h-6 w-6 flex items-center justify-center mr-3">
                                {step.order}
                              </div>
                              <div>
                                <h3 className="font-medium">{step.title}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2">{step.content}</p>
                                {step.stepReward > 0 && (
                                  <Badge variant="outline" className="mt-1">
                                    Reward: {step.stepReward} BassCoins
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditStep(step)}
                              >
                                <PenLine className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteStep(step.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-4">
                        No steps found for this tutorial. Add some steps to get started.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">
                Select a tutorial to view details
              </p>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Tutorial Dialog */}
      <Dialog open={isEditingTutorial} onOpenChange={setIsEditingTutorial}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Tutorial</DialogTitle>
            <DialogDescription>
              Update the details for this tutorial.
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
              
              <FormField
                control={tutorialForm.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <div className="grid grid-cols-3 gap-2">
                      {['draft', 'published', 'archived'].map((status) => (
                        <Button
                          key={status}
                          type="button"
                          variant={field.value === status ? 'default' : 'outline'}
                          onClick={() => field.onChange(status)}
                          className="capitalize"
                        >
                          {status}
                        </Button>
                      ))}
                    </div>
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
                        placeholder="e.g., /dashboard" 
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

              <DialogFooter>
                <Button 
                  type="submit" 
                  disabled={updateTutorialMutation.isPending}
                >
                  {updateTutorialMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Step Dialog */}
      <Dialog open={isAddingStep || isEditingStep} onOpenChange={(open) => {
        if (!open) {
          setIsAddingStep(false);
          setIsEditingStep(false);
        }
      }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{isEditingStep ? 'Edit Step' : 'Add Step'}</DialogTitle>
            <DialogDescription>
              {isEditingStep 
                ? 'Update the details for this tutorial step.' 
                : 'Add a new step to this tutorial.'}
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
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={stepForm.control}
                  name="order"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Order</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min={1}
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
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
                          min={0}
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button 
                  type="submit" 
                  disabled={addStepMutation.isPending || updateStepMutation.isPending}
                >
                  {addStepMutation.isPending || updateStepMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isEditingStep ? 'Updating...' : 'Adding...'}
                    </>
                  ) : (
                    isEditingStep ? 'Update Step' : 'Add Step'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Render the tutorial modal */}
      {showTutorial && (
        <OnboardingTutorial
          open={showTutorial}
          onOpenChange={setShowTutorial}
          autoStart={true}
          tutorialId={selectedTutorialId}
        />
      )}
    </div>
  );
}