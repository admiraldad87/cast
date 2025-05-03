import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import {
  Pencil,
  Trash2,
  Plus,
  MoveVertical,
  ArrowDown,
  Save,
  Check,
  HelpCircle,
  Award,
  LayoutGrid,
  BookOpen,
  ListChecks,
  AlertTriangle,
  Coins,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface Tutorial {
  id: number;
  title: string;
  description: string | null;
  icon: string | null;
  totalReward: string;
  requiredRole: string;
  status: "draft" | "published" | "archived";
  isOnboarding: boolean;
  autoStart: boolean;
  skippable: boolean;
  triggerPage: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
  updatedBy: number | null;
  steps: TutorialStep[];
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
  stepReward: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface TutorialFormData {
  title: string;
  description: string;
  icon: string;
  requiredRole: string;
  status: "draft" | "published" | "archived";
  isOnboarding: boolean;
  autoStart: boolean;
  skippable: boolean;
  triggerPage: string;
}

interface StepFormData {
  title: string;
  content: string;
  stepType: string;
  stepReward: string | number; // Allow both string and number to handle frontend/backend differences
  order: number;
}

const TutorialManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("all");
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(
    null,
  );
  const [isEditingTutorial, setIsEditingTutorial] = useState(false);
  const [isEditingStep, setIsEditingStep] = useState(false);
  const [tutorialFormData, setTutorialFormData] = useState<TutorialFormData>({
    title: "",
    description: "",
    icon: "",
    requiredRole: "user",
    status: "draft",
    isOnboarding: false,
    autoStart: false,
    skippable: true,
    triggerPage: "",
  });
  const [stepFormData, setStepFormData] = useState<StepFormData>({
    title: "",
    content: "",
    stepType: "text",
    stepReward: "0",
    order: 1,
  });
  const [selectedStep, setSelectedStep] = useState<TutorialStep | null>(null);
  const [isAddingTutorial, setIsAddingTutorial] = useState(false);
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleteStepDialogOpen, setIsDeleteStepDialogOpen] = useState(false);
  const [deleteItemId, setDeleteItemId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(5);

  // Seed Bass Coins Tutorial mutation
  const seedTutorialMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/admin/tutorials/seed", {
        method: "POST",
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: "Bass Coins tutorial created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });
      // Select the new tutorial
      setSelectedTutorial(data);
    },
    onError: (error) => {
      console.error("Failed to seed Bass Coins tutorial:", error);
      toast({
        title: "Error",
        description: "Failed to create Bass Coins tutorial",
        variant: "destructive",
      });
    },
  });

  // Fetch tutorials with pagination
  const {
    data: tutorialsResponse,
    isLoading: isLoadingTutorials,
    error: tutorialsError,
    refetch: refetchTutorials,
  } = useQuery({
    queryKey: ["tutorials", currentPage, pageSize],
    queryFn: async () => {
      try {
        const response = await apiRequest(
          `/api/tutorials/list?page=${currentPage}&pageSize=${pageSize}`,
        );
        // Return the response which should contain both tutorials and pagination info
        return (
          response || {
            data: [],
            pagination: { page: 1, pageSize, pages: 1, total: 5 },
          }
        );
      } catch (error) {
        console.error("Failed to fetch tutorials:", error);
        return {
          data: [],
          pagination: { page: 1, pageSize, pages: 1, total: 5 },
        };
      }
    },
  });

  // Extract tutorials array and pagination data
  const tutorials = useMemo(
    () => tutorialsResponse?.tutorials || [],
    [tutorialsResponse],
  );
  const pagination = useMemo(
    () =>
      tutorialsResponse?.pagination || {
        page: 1,
        pageSize,
        total: 0,
        pages: 1
      },
    [tutorialsResponse, pageSize],
  );

  // Handle pagination navigation
  const handleNextPage = () => {
    if (currentPage < pagination.pages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // Use useMemo to filter tutorials
  const filteredTutorials = useMemo(() => {
    if (!tutorials || !Array.isArray(tutorials) || tutorials.length === 0) {
      return [];
    }

    const lowercaseQuery = searchQuery.toLowerCase();
    let filtered = tutorials.filter(
      (tutorial) =>
        tutorial?.title?.toLowerCase().includes(lowercaseQuery) ||
        (tutorial?.description &&
          tutorial.description.toLowerCase().includes(lowercaseQuery)),
    );

    if (activeTab === "published") {
      filtered = filtered.filter((tutorial) => tutorial.status === "published");
    } else if (activeTab === "draft") {
      filtered = filtered.filter((tutorial) => tutorial.status === "draft");
    } else if (activeTab === "archived") {
      filtered = filtered.filter((tutorial) => tutorial.status === "archived");
    } else if (activeTab === "onboarding") {
      filtered = filtered.filter((tutorial) => tutorial.isOnboarding);
    }

    return filtered;
  }, [tutorials, searchQuery, activeTab]);

  // Create tutorial mutation
  const createTutorialMutation = useMutation({
    mutationFn: async (data: TutorialFormData) => {
      return await apiRequest("/api/tutorials", {
        method: "POST",
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Tutorial created successfully",
      });
      setIsAddingTutorial(false);
      resetTutorialForm();
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });
    },
    onError: (error) => {
      console.error("Failed to create tutorial:", error);
      toast({
        title: "Error",
        description: "Failed to create tutorial",
        variant: "destructive",
      });
    },
  });

  // Update tutorial mutation
  const updateTutorialMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: TutorialFormData;
    }) => {
      return await apiRequest(`/api/tutorials/${id}`, {
        method: "PATCH",
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Tutorial updated successfully",
      });
      setIsEditingTutorial(false);
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });
    },
    onError: (error) => {
      console.error("Failed to update tutorial:", error);
      toast({
        title: "Error",
        description: "Failed to update tutorial",
        variant: "destructive",
      });
    },
  });

  // Delete tutorial mutation
  const deleteTutorialMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/tutorials/${id}`, {
        method: "DELETE"
      });
    },
    onMutate: () => {
      // Immediately close dialog and clear selection
      setIsDeleteDialogOpen(false);
      setDeleteItemId(null);
      setSelectedTutorial(null);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Tutorial deleted successfully",
      });
      // Selectively invalidate only necessary queries
      queryClient.invalidateQueries({ 
        queryKey: ["tutorials"],
        exact: true
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete tutorial",
        variant: "destructive",
      });
    },
  });

  // Create step mutation
  const createStepMutation = useMutation({
    mutationFn: async ({
      tutorialId,
      data,
    }: {
      tutorialId: number;
      data: StepFormData;
    }) => {
      return await apiRequest(`/api/tutorials/${tutorialId}/steps`, {
        method: "POST",
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Step added successfully",
      });
      setIsAddingStep(false);
      resetStepForm();
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });
    },
    onError: (error) => {
      console.error("Failed to add step:", error);
      toast({
        title: "Error",
        description: "Failed to add step",
        variant: "destructive",
      });
    },
  });

  // Update step mutation
  const updateStepMutation = useMutation({
    mutationFn: async ({
      tutorialId,
      stepId,
      data,
    }: {
      tutorialId: number;
      stepId: number;
      data: StepFormData;
    }) => {
      return await apiRequest(`/api/tutorials/${tutorialId}/steps/${stepId}`, {
        method: "PATCH",
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Step updated successfully",
      });
      setIsEditingStep(false);
      setSelectedStep(null);
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });
    },
    onError: (error) => {
      console.error("Failed to update step:", error);
      toast({
        title: "Error",
        description: "Failed to update step",
        variant: "destructive",
      });
    },
  });

  // Delete step mutation
  const deleteStepMutation = useMutation({
    mutationFn: async ({
      tutorialId,
      stepId,
    }: {
      tutorialId: number;
      stepId: number;
    }) => {
      try {
        console.log(`Client: Attempting to delete tutorial step with ID: ${stepId} from tutorial ${tutorialId}`);
        // Direct fetch to see raw response
        const response = await fetch(`/api/tutorials/${tutorialId}/steps/${stepId}`, {
          method: "DELETE",
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          credentials: 'include'
        });

        console.log(`Client: Delete step response status: ${response.status}`);

        // Check if the response can be parsed as JSON
        let data;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
          console.log('Client: Delete step response data:', data);
        } else {
          console.log('Client: Delete step response is not JSON');
          data = { success: response.ok };
        }

        if (!response.ok || !data.success) {
          throw new Error(data?.error || `Failed to delete step (Status: ${response.status})`);
        }

        return data;
      } catch (error) {
        console.error('Client: Error deleting step:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log('Client: Step deletion succeeded:', data);
      toast({
        title: "Success",
        description: "Step deleted successfully",
      });
      setIsDeleteStepDialogOpen(false);
      setDeleteItemId(null);
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });
    },
    onError: (error: any) => {
      console.error("Client: Error in step deletion mutation:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to delete step",
        variant: "destructive",
      });
      setIsDeleteStepDialogOpen(false);
    },
  });

  // Reset form states
  const resetTutorialForm = () => {
    setTutorialFormData({
      title: "",
      description: "",
      icon: "",
      requiredRole: "user",
      status: "draft",
      isOnboarding: false,
      autoStart: false,
      skippable: true,
      triggerPage: "",
    });
  };

  const resetStepForm = () => {
    setStepFormData({
      title: "",
      content: "",
      stepType: "text",
      stepReward: "0",
      order: selectedTutorial?.steps?.length
        ? selectedTutorial.steps.length + 1
        : 1,
    });
  };

  // Handle tutorial selection
  const handleSelectTutorial = async (tutorial: Tutorial) => {
    // Fetch the full tutorial details including steps
    const response = await apiRequest(`/api/tutorials/${tutorial.id}`);
    setSelectedTutorial(response);
    setIsEditingTutorial(false);
    setIsEditingStep(false);
    setSelectedStep(null);
  };

  // Handle tutorial form changes
  const handleTutorialFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setTutorialFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle boolean switches
  const handleSwitchChange = (name: string, checked: boolean) => {
    setTutorialFormData((prev) => ({ ...prev, [name]: checked }));
  };

  // Handle step form changes
  const handleStepFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    setStepFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Begin editing tutorial
  const handleEditTutorial = () => {
    if (!selectedTutorial) return;

    setTutorialFormData({
      title: selectedTutorial.title,
      description: selectedTutorial.description || "",
      icon: selectedTutorial.icon || "",
      requiredRole: selectedTutorial.requiredRole,
      status: selectedTutorial.status,
      isOnboarding: selectedTutorial.isOnboarding,
      autoStart: selectedTutorial.autoStart,
      skippable: selectedTutorial.skippable,
      triggerPage: selectedTutorial.triggerPage || "",
    });

    setIsEditingTutorial(true);
  };

  // Submit tutorial form
  const handleTutorialSubmit = () => {
    if (isAddingTutorial) {
      createTutorialMutation.mutate(tutorialFormData);
    } else if (isEditingTutorial && selectedTutorial) {
      updateTutorialMutation.mutate({
        id: selectedTutorial.id,
        data: tutorialFormData,
      });
    }
  };

  // Begin editing step
  const handleEditStep = (step: TutorialStep) => {
    setSelectedStep(step);
    setStepFormData({
      title: step.title,
      content: step.content,
      stepType: step.stepType,
      stepReward: step.stepReward,
      order: step.order,
    });
    setIsEditingStep(true);
    setIsAddingStep(false);
  };

  // Submit step form
  const handleStepSubmit = () => {
    if (!selectedTutorial) return;

    // Convert stepReward from string to number to match the server's expectation
    const processedData = {
      ...stepFormData,
      stepReward:
        typeof stepFormData.stepReward === "string"
          ? parseFloat(stepFormData.stepReward) || 0
          : stepFormData.stepReward,
    };

    if (isAddingStep) {
      createStepMutation.mutate({
        tutorialId: selectedTutorial.id,
        data: processedData,
      });
    } else if (isEditingStep && selectedStep) {
      updateStepMutation.mutate({
        tutorialId: selectedTutorial.id,
        stepId: selectedStep.id,
        data: processedData,
      });
    }
  };

  // Delete tutorial
  const handleDeleteTutorial = (id: number) => {
    setDeleteItemId(id);
    setIsDeleteDialogOpen(true);
  };

  // Confirm tutorial deletion
  const confirmDeleteTutorial = () => {
    if (deleteItemId) {
      deleteTutorialMutation.mutate(deleteItemId);
    }
  };

  // Delete step
  const handleDeleteStep = (stepId: number) => {
    setDeleteItemId(stepId);
    setIsDeleteStepDialogOpen(true);
  };

  // Confirm step deletion
  const confirmDeleteStep = () => {
    if (deleteItemId && selectedTutorial) {
      deleteStepMutation.mutate({
        tutorialId: selectedTutorial.id,
        stepId: deleteItemId,
      });
    }
  };

  // Handle drag and drop reordering of steps
  const handleDragEnd = async (result: any) => {
    if (!result.destination || !selectedTutorial) return;

    const items = Array.from(selectedTutorial.steps);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Update local state first for responsive UI
    setSelectedTutorial({
      ...selectedTutorial,
      steps: items.map((item, index) => ({
        ...item,
        order: index + 1,
      })),
    });

    // Then make API calls to update each step's order
    try {
      // Create an array of promises for each step update
      const updatePromises = items.map((step, index) =>
        apiRequest(`/api/tutorials/${selectedTutorial.id}/steps/${step.id}`, {
          method: "PATCH",
          data: {
            ...step,
            // Convert any string values to proper types for API validation
            order: index + 1,
            stepReward:
              typeof step.stepReward === "string"
                ? parseFloat(step.stepReward) || 0
                : step.stepReward,
          },
        }),
      );

      // Wait for all updates to complete
      await Promise.all(updatePromises);

      // Refresh the data
      queryClient.invalidateQueries({ queryKey: ["tutorials"] });

      toast({
        title: "Success",
        description: "Steps reordered successfully",
      });
    } catch (error) {
      console.error("Failed to reorder steps:", error);
      toast({
        title: "Error",
        description: "Failed to reorder steps",
        variant: "destructive",
      });
      // Refetch to restore correct order
      refetchTutorials();
    }
  };

  // Begin adding a new tutorial
  const handleAddTutorial = () => {
    resetTutorialForm();
    setIsAddingTutorial(true);
    setSelectedTutorial(null);
  };

  // Begin adding a new step
  const handleAddStep = () => {
    resetStepForm();
    setIsAddingStep(true);
    setIsEditingStep(false);
    setSelectedStep(null);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setIsEditingTutorial(false);
    setIsAddingTutorial(false);
  };

  // Cancel step editing
  const handleCancelStepEdit = () => {
    setIsEditingStep(false);
    setIsAddingStep(false);
    setSelectedStep(null);
  };

  // Get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "published":
        return "bg-green-500";
      case "draft":
        return "bg-yellow-500";
      case "archived":
        return "bg-gray-500";
      default:
        return "bg-blue-500";
    }
  };

  // Format step reward for display
  const formatStepReward = (reward: string) => {
    const value = parseFloat(reward);
    return isNaN(value) ? "0" : value.toString();
  };

  // Raw JSON display for debugging
  const RawJsonDisplay = () => (
    <div className="container mx-auto mb-4">
      <div className="p-4 border-2 border-blue-500 bg-gray-50 rounded-md overflow-auto max-h-[500px]">
        <h3 className="font-semibold mb-2 text-lg">Raw API Response from /api/tutorials/list</h3>
        <div className="bg-white p-4 rounded">
          <pre className="text-sm whitespace-pre-wrap">{JSON.stringify(tutorialsResponse, null, 2)}</pre>
        </div>
      </div>
    </div>
  );

  if (isLoadingTutorials) {
    return (
      <>
        <RawJsonDisplay />
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" />
        </div>
      </>
    );
  }

  if (tutorialsError) {
    console.error("Error fetching tutorials:", tutorialsError);
    return (
      <>
        <RawJsonDisplay />
        <div className="flex items-center justify-center h-96">
          <p>Failed to fetch tutorials: {tutorialsError.message}</p>
        </div>
      </>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Tutorial Management</h1>
        <div className="flex space-x-2">
          <Button
            onClick={() => seedTutorialMutation.mutate()}
            disabled={seedTutorialMutation.isPending}
            variant="outline"
          >
            {seedTutorialMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Coins className="h-4 w-4 mr-2" />
            )}
            Seed Bass Coins Tutorial
          </Button>
          <Button onClick={handleAddTutorial}>
            <Plus className="mr-2 h-4 w-4" /> New Tutorial
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left panel - Tutorial list */}
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Tutorials</CardTitle>
              <CardDescription>
                Manage your tutorials and guided experiences
              </CardDescription>
              <div className="mt-2">
                <Input
                  placeholder="Search tutorials..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                />
              </div>
              <Tabs
                defaultValue="all"
                value={activeTab}
                onValueChange={setActiveTab}
                className="mt-4"
              >
                <TabsList className="grid grid-cols-4 mb-4">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="published">Published</TabsTrigger>
                  <TabsTrigger value="draft">Draft</TabsTrigger>
                  <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
                </TabsList>
              </Tabs>

            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[450px] pr-4">
                <div className="space-y-2">
                  {filteredTutorials.length > 0 ? (
                    filteredTutorials.map((tutorial) => (
                      <div
                        key={tutorial.id}
                        className="mb-4 border rounded-md overflow-hidden"
                      >
                        <div 
                          className={`p-3 cursor-pointer transition-colors hover:bg-accent ${
                            selectedTutorial?.id === tutorial.id
                              ? "bg-accent"
                              : ""
                          }`}
                          onClick={() => handleSelectTutorial(tutorial)}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-medium">{tutorial.title}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-1">
                                {tutorial.description}
                              </p>
                            </div>
                            <Badge
                              className={getStatusBadgeColor(tutorial.status)}
                            >
                              {tutorial.status}
                            </Badge>
                          </div>
                          <div className="flex mt-2 gap-2 text-xs">
                            {tutorial.isOnboarding && (
                              <Badge variant="outline" className="bg-blue-100">
                                Onboarding
                              </Badge>
                            )}
                            <Badge variant="outline" className="bg-purple-100">
                              {tutorial.stepCount || (Array.isArray(tutorial.steps) ? tutorial.steps.length : 0)} steps
                            </Badge>
                            <Badge variant="outline" className="bg-green-100">
                              {tutorial.totalReward} coins
                            </Badge>
                          </div>
                        </div>
                        <div className="p-2 bg-slate-50 border-t">
                          <div className="text-xs bg-white rounded p-2 overflow-auto max-h-[200px]">
                            <pre className="whitespace-pre-wrap break-words">
                              {JSON.stringify(tutorial, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      No tutorials found
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Pagination controls */}
              <div className="flex items-center justify-between mt-4 border-t pt-4">
                <div className="text-sm text-muted-foreground">
                  Page {pagination.page} of {pagination.pages}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrevPage}
                    disabled={currentPage <= 1 || isLoadingTutorials}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={
                      currentPage >= pagination.pages || isLoadingTutorials
                    }
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right panel - Detail view */}
        <div className="md:col-span-2">
          {isAddingTutorial || isEditingTutorial ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  {isAddingTutorial ? "Create New Tutorial" : "Edit Tutorial"}
                </CardTitle>
                <CardDescription>
                  {isAddingTutorial
                    ? "Create a new interactive tutorial for your users"
                    : "Modify this tutorial's details"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        name="title"
                        value={tutorialFormData.title}
                        onChange={handleTutorialFormChange}
                        placeholder="Enter tutorial title"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="icon">Icon (optional)</Label>
                      <Input
                        id="icon"
                        name="icon"
                        value={tutorialFormData.icon}
                        onChange={handleTutorialFormChange}
                        placeholder="Icon name or URL"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      name="description"
                      value={tutorialFormData.description}
                      onChange={handleTutorialFormChange}
                      placeholder="Enter tutorial description"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select
                        name="status"
                        value={tutorialFormData.status}
                        onValueChange={(value) =>
                          setTutorialFormData((prev) => ({
                            ...prev,
                            status: value as "draft" | "published" | "archived",
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="published">Published</SelectItem>
                          <SelectItem value="archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="requiredRole">Required Role</Label>
                      <Select
                        name="requiredRole"
                        value={tutorialFormData.requiredRole}
                        onValueChange={(value) =>
                          setTutorialFormData((prev) => ({
                            ...prev,
                            requiredRole: value,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select required role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">User</SelectItem>
                          <SelectItem value="creator">Creator</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="triggerPage">
                        Trigger Page (optional)
                      </Label>
                      <Input
                        id="triggerPage"
                        name="triggerPage"
                        value={tutorialFormData.triggerPage}
                        onChange={handleTutorialFormChange}
                        placeholder="e.g., /creeks or /profile"
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="isOnboarding">
                          Onboarding Tutorial
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          Show this tutorial to new users
                        </p>
                      </div>
                      <Switch
                        id="isOnboarding"
                        checked={tutorialFormData.isOnboarding}
                        onCheckedChange={(checked) =>
                          handleSwitchChange("isOnboarding", checked)
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="autoStart">Auto Start</Label>
                        <p className="text-sm text-muted-foreground">
                          Automatically start when user visits trigger page
                        </p>
                      </div>
                      <Switch
                        id="autoStart"
                        checked={tutorialFormData.autoStart}
                        onCheckedChange={(checked) =>
                          handleSwitchChange("autoStart", checked)
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="skippable">Skippable</Label>
                        <p className="text-sm text-muted-foreground">
                          Allow users to skip this tutorial
                        </p>
                      </div>
                      <Switch
                        id="skippable"
                        checked={tutorialFormData.skippable}
                        onCheckedChange={(checked) =>
                          handleSwitchChange("skippable", checked)
                        }
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <div className="flex gap-2">
                      <Button variant="outline" onClick={handleCancelEdit}>
                        Cancel
                      </Button>
                      <Button
                        onClick={handleTutorialSubmit}
                        disabled={!tutorialFormData.title}
                      >
                        {isAddingTutorial ? "Create" : "Save Changes"}
                      </Button>
                      {!isAddingTutorial && (
                        <Button 
                          variant="secondary"
                          onClick={async () => {
                            if (confirm("This will reset the tutorial progress for ALL users. Continue?")) {
                              try {
                                await apiRequest(`/api/tutorials/${selectedTutorial?.id}/reset-all`, {
                                  method: 'POST'
                                });
                                toast({
                                  title: "Success",
                                  description: "Tutorial reset for all users"
                                });
                              } catch (error) {
                                toast({
                                  title: "Error",
                                  description: "Failed to reset tutorial",
                                  variant: "destructive"
                                });
                              }
                            }
                          }}
                        >
                          Reset for Everyone
                        </Button>
                      )}
                    </div>
              </CardFooter>
            </Card>
          ) : selectedTutorial ? (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{selectedTutorial.title}</CardTitle>
                    <CardDescription>
                      {selectedTutorial.description}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleEditTutorial}
                    >
                      <Pencil className="h-4 w-4 mr-1" /> Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteTutorial(selectedTutorial.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" /> Delete
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge
                    className={getStatusBadgeColor(selectedTutorial.status)}
                  >
                    {selectedTutorial.status}
                  </Badge>
                  {selectedTutorial.isOnboarding && (
                    <Badge variant="outline" className="bg-blue-100">
                      Onboarding
                    </Badge>
                  )}
                  {!selectedTutorial.skippable && (
                    <Badge variant="outline" className="bg-red-100">
                      Required
                    </Badge>
                  )}
                  {selectedTutorial.autoStart && (
                    <Badge variant="outline" className="bg-green-100">
                      Auto-start
                    </Badge>
                  )}
                  {selectedTutorial.triggerPage && (
                    <Badge variant="outline" className="bg-purple-100">
                      Trigger: {selectedTutorial.triggerPage}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="bg-muted rounded-md p-3 text-center">
                    <p className="text-sm text-muted-foreground">Total Steps</p>
                    <p className="text-2xl font-bold">
                      {selectedTutorial.steps?.length || 0}
                    </p>
                  </div>
                  <div className="bg-muted rounded-md p-3 text-center">
                    <p className="text-sm text-muted-foreground">
                      Total Reward
                    </p>
                    <p className="text-2xl font-bold">
                      {selectedTutorial.totalReward || 0}
                    </p>
                  </div>
                  <div className="bg-muted rounded-md p-3 text-center">
                    <p className="text-sm text-muted-foreground">
                      Completion Rate
                    </p>
                    <p className="text-2xl font-bold">
                      {selectedTutorial.userProgressCount
                        ? Math.round(
                            ((selectedTutorial.completedCount || 0) /
                              selectedTutorial.userProgressCount) *
                              100,
                          ) + "%"
                        : "0%"}
                    </p>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="mb-4 flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Tutorial Steps</h3>
                  <Button size="sm" onClick={handleAddStep}>
                    <Plus className="h-4 w-4 mr-1" /> Add Step
                  </Button>
                </div>

                {isAddingStep || isEditingStep ? (
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        {isAddingStep ? "Add New Step" : "Edit Step"}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="step-title">Title</Label>
                            <Input
                              id="step-title"
                              name="title"
                              value={stepFormData.title}
                              onChange={handleStepFormChange}
                              placeholder="Step title"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="step-type">Step Type</Label>
                            <Select
                              name="stepType"
                              value={stepFormData.stepType}
                              onValueChange={(value) =>
                                setStepFormData((prev) => ({
                                  ...prev,
                                  stepType: value,
                                }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select step type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="text">Text</SelectItem>
                                <SelectItem value="info">Info</SelectItem>
                                <SelectItem value="action">Action</SelectItem>
                                <SelectItem value="quiz">Quiz</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="step-reward">
                              Step Reward
                              <Badge className="ml-2 bg-green-100 text-green-800">
                                Bass Coins
                              </Badge>
                            </Label>
                            <Input
                              id="step-reward"
                              name="stepReward"
                              type="number"
                              min="0"
                              value={stepFormData.stepReward}
                              onChange={handleStepFormChange}
                              placeholder="0"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="step-order">Order</Label>
                            <Input
                              id="step-order"
                              name="order"
                              type="number"
                              min="1"
                              value={stepFormData.order}
                              onChange={handleStepFormChange}
                              placeholder="1"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="step-content">Content</Label>
                          <Textarea
                            id="step-content"
                            name="content"
                            value={stepFormData.content}
                            onChange={handleStepFormChange}
                            placeholder="Step content or instructions"
                            rows={5}
                            required
                          />
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="flex justify-between">
                      <Button variant="outline" onClick={handleCancelStepEdit}>
                        Cancel
                      </Button>
                      <Button
                        onClick={handleStepSubmit}
                        disabled={!stepFormData.title || !stepFormData.content}
                      >
                        {isAddingStep ? "Add Step" : "Save Changes"}
                      </Button>
                    </CardFooter>
                  </Card>
                ) : (
                  <div>
                    {selectedTutorial.steps?.length > 0 ? (
                      <DragDropContext onDragEnd={handleDragEnd}>
                        <Droppable droppableId="steps">
                          {(provided) => (
                            <div
                              {...provided.droppableProps}
                              ref={provided.innerRef}
                              className="space-y-2"
                            >
                              {selectedTutorial.steps.map((step, index) => (
                                <Draggable
                                  key={step.id}
                                  draggableId={step.id.toString()}
                                  index={index}
                                >
                                  {(provided) => (
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      className="border rounded-md p-3 bg-card"
                                    >
                                      <div className="flex justify-between items-start">
                                        <div className="flex items-start gap-2">
                                          <div
                                            {...provided.dragHandleProps}
                                            className="p-1 rounded-md hover:bg-muted cursor-grab"
                                          >
                                            <MoveVertical className="h-5 w-5 text-muted-foreground" />
                                          </div>
                                          <div>
                                            <div className="flex items-center">
                                              <Badge
                                                variant="outline"
                                                className="mr-2 bg-muted"
                                              >
                                                {step.order}
                                              </Badge>
                                              <h4 className="font-medium">
                                                {step.title}
                                              </h4>
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                              {step.content}
                                            </p>
                                            <div className="flex gap-2 mt-2">
                                              <Badge
                                                variant="outline"
                                                className="bg-blue-50 text-blue-700"
                                              >
                                                {step.stepType}
                                              </Badge>
                                              {parseFloat(step.stepReward) >
                                                0 && (
                                                <Badge
                                                  variant="outline"
                                                  className="bg-green-50 text-green-700"
                                                >
                                                  {formatStepReward(
                                                    step.stepReward,
                                                  )}{" "}
                                                  coins
                                                </Badge>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex gap-1">
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleEditStep(step)}
                                          >
                                            <Pencil className="h-4 w-4" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() =>
                                              handleDeleteStep(step.id)
                                            }
                                            className="text-destructive"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </Draggable>
                              ))}
                              {provided.placeholder}
                            </div>
                          )}
                        </Droppable>
                      </DragDropContext>
                    ) : (
                      <div>
                        <div className="mb-4 p-4 border-2 border-blue-500 bg-gray-50 rounded-md overflow-auto max-h-[500px]">
                          <h3 className="font-semibold mb-2 text-lg">Tutorial Steps Data</h3>
                          <div className="bg-white p-4 rounded">
                            {console.log('Selected Tutorial:', selectedTutorial)}
                            <pre className="text-sm whitespace-pre-wrap">
                              {selectedTutorial && selectedTutorial.steps ? 
                                JSON.stringify(selectedTutorial.steps, null, 2) : 
                                'No steps data available'}
                            </pre>
                          </div>
                        </div>
                        <div>
                          <div className="mb-4 p-4 border-2 border-blue-500 bg-gray-50 rounded-md overflow-auto max-h-[500px]">
                            <h3 className="font-semibold mb-2 text-lg">Tutorial Data</h3>
                            <div className="bg-white p-4 rounded">
                              <pre className="text-sm whitespace-pre-wrap">
                                {JSON.stringify(selectedTutorial, null, 2)}
                              </pre>
                            </div>
                          </div>
                          <div className="text-center py-8 border rounded-md">
                            <HelpCircle className="h-10 w-10 mx-auto text-muted-foreground" />
                            <p className="mt-2 text-muted-foreground">
                              No steps have been created for this tutorial yet
                            </p>
                            <Button
                              variant="outline"
                              className="mt-4"
                              onClick={handleAddStep}
                            >
                              <Plus className="h-4 w-4 mr-1" /> Add First Step
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex flex-col items-center justify-center py-12">
              <div className="text-center max-w-md">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">
                  Tutorial Management
                </h3>
                <p className="text-muted-foreground mb-6">
                  Create interactive tutorials to guide users through your
                  platform's features. Select a tutorial from the list or create
                  a new one to get started.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center">
                    <div className="bg-blue-100 p-2 rounded-full">
                      <BookOpen className="h-5 w-5 text-blue-700" />
                    </div>
                    <p className="ml-3 text-left">
                      Create step-by-step tutorials with rich content
                    </p>
                  </div>
                  <div className="flex items-center">
                    <div className="bg-green-100 p-2 rounded-full">
                      <Award className="h-5 w-5 text-green-700" />
                    </div>
                    <p className="ml-3 text-left">
                      Reward users with Bass Coins for completing steps
                    </p>
                  </div>
                  <div className="flex items-center">
                    <div className="bg-purple-100 p-2 rounded-full">
                      <LayoutGrid className="h-5 w-5 text-purple-700" />
                    </div>
                    <p className="ml-3 text-left">
                      Customize triggers, visibility, and user permissions
                    </p>
                  </div>
                </div>
                <Button className="mt-6" onClick={handleAddTutorial}>
                  <Plus className="mr-2 h-4 w-4" /> Create New Tutorial
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Delete tutorial confirmation dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Tutorial</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this tutorial? This action cannot
              be undone and will also delete all steps and user progress
              associated with this tutorial.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-amber-50 border border-amber-200 rounded-md p-3 flex items-start">
            <AlertTriangle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800">
              This will remove any Bass Coins rewards users have earned from
              this tutorial.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDeleteTutorial}>
              Delete Tutorial
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete step confirmation dialog */}
      <Dialog
        open={isDeleteStepDialogOpen}
        onOpenChange={setIsDeleteStepDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Step</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this tutorial step? This action
              cannot be undone. The remaining steps will be automatically
              reordered.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteStepDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDeleteStep}>
              Delete Step
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TutorialManagement;