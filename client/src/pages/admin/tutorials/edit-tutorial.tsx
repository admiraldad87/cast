import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Tutorial, TutorialStep } from "@shared/schema";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Plus, Trash2 } from "lucide-react";

type FormData = Omit<Tutorial, 'id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'updatedBy'>;

export default function EditTutorialPage() {
  const [match, params] = useRoute("/admin/tutorials/:id/edit");
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("details");

  const { data: tutorial, isLoading } = useQuery<Tutorial & { steps: TutorialStep[] }>({
    queryKey: ['/api/admin/tutorials', params?.id],
    enabled: !!params?.id,
  });

  const form = useForm<FormData>({
    defaultValues: {
      title: tutorial?.title || "",
      description: tutorial?.description || "",
      icon: tutorial?.icon || "",
      totalReward: tutorial?.totalReward || 0,
      requiredRole: tutorial?.requiredRole || "user",
      status: tutorial?.status || "draft",
      isOnboarding: tutorial?.isOnboarding || false,
      autoStart: tutorial?.autoStart || false,
    },
  });

  const updateTutorial = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch(`/api/admin/tutorials/${params?.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update tutorial");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tutorials'] });
      toast({
        title: "Tutorial Updated",
        description: "Your tutorial has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    updateTutorial.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!tutorial) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Tutorial Not Found</h2>
        <Button onClick={() => setLocation("/admin/tutorials")}>
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Tutorials
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 border-b pb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/admin/tutorials")}
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Edit Tutorial</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Modify tutorial content and settings
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="steps">Steps</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <Card className="p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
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
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter tutorial description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter Lucide icon name" {...field} />
                      </FormControl>
                      <FormDescription>
                        Name of the Lucide icon to display with this tutorial
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="totalReward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Reward (Bass Coins)</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          placeholder="Enter total reward"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        The total amount of Bass Coins awarded for completing this
                        tutorial
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="requiredRole"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Required Role</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select required role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="guest">Guest</SelectItem>
                          <SelectItem value="user">User</SelectItem>
                          <SelectItem value="creator">Creator</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="published">Published</SelectItem>
                          <SelectItem value="archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isOnboarding"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-0.5">
                        <FormLabel>Onboarding Tutorial</FormLabel>
                        <FormDescription>
                          Show this tutorial during user onboarding
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="autoStart"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-0.5">
                        <FormLabel>Auto Start</FormLabel>
                        <FormDescription>
                          Automatically start this tutorial when conditions are met
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation("/admin/tutorials")}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateTutorial.isPending}>
                    {updateTutorial.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </Form>
          </Card>
        </TabsContent>

        <TabsContent value="steps">
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Tutorial Steps</h3>
                <Button
                  onClick={() =>
                    setLocation(`/admin/tutorials/${params?.id}/steps/new`)
                  }
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Step
                </Button>
              </div>

              <div className="space-y-4">
                {tutorial.steps?.map((step, index) => (
                  <Card key={step.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">
                          {index + 1}. {step.title}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {step.stepType} step
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setLocation(
                              `/admin/tutorials/${params?.id}/steps/${step.id}`,
                            )
                          }
                        >
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            // TODO: Implement step deletion
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}

                {!tutorial.steps?.length && (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">
                      No steps added yet. Click "Add Step" to create your first
                      tutorial step.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}