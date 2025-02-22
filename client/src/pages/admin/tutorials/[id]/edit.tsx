import { useState } from "react";
import { useLocation, useRoute, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { insertTutorialSchema, type Tutorial, type TutorialStep } from "@/shared/schema";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";

type FormData = z.infer<typeof insertTutorialSchema>;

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
    resolver: zodResolver(insertTutorialSchema),
    defaultValues: {
      title: tutorial?.title || "",
      description: tutorial?.description || "",
      icon: tutorial?.icon || "",
      totalReward: Number(tutorial?.totalReward) || 0,
      requiredRole: tutorial?.requiredRole || "user",
      status: tutorial?.status || "draft",
      isOnboarding: tutorial?.isOnboarding || false,
      autoStart: tutorial?.autoStart || false,
      steps: tutorial?.steps || [],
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
            Modify tutorial content and steps
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="details">Tutorial Details</TabsTrigger>
          <TabsTrigger value="steps">Steps ({tutorial.steps?.length || 0})</TabsTrigger>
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
                        <Input placeholder="Enter icon name" {...field} />
                      </FormControl>
                      <FormDescription>
                        Enter a Lucide icon name (e.g., "Coins")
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
                          type="number"
                          min="0"
                          step="1"
                          placeholder="Enter total reward"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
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
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Onboarding Tutorial
                        </FormLabel>
                        <FormDescription>
                          Mark this tutorial as part of the onboarding process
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
                  control={form.control}
                  name="autoStart"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Auto Start</FormLabel>
                        <FormDescription>
                          Automatically start this tutorial when conditions are met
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
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Tutorial Steps</h2>
              <Button onClick={() => setLocation(`/admin/tutorials/${params?.id}/steps/new`)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Step
              </Button>
            </div>

            <div className="grid gap-4">
              {tutorial.steps?.map((step, index) => (
                <Card key={step.id} className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold">
                        Step {index + 1}: {step.title}
                      </h3>
                      <p className="text-muted-foreground mt-1">
                        {step.content}
                      </p>
                      <div className="flex items-center gap-4 mt-4">
                        <span className="text-sm text-muted-foreground">
                          Type: {step.stepType}
                        </span>
                        {step.stepReward && (
                          <span className="text-sm text-green-600 dark:text-green-400">
                            Reward: {step.stepReward} Bass Coins
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setLocation(`/admin/tutorials/${params?.id}/steps/${step.id}`)}
                      >
                        Edit Step
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => {
                          // Implement step deletion
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}

              {(!tutorial.steps || tutorial.steps.length === 0) && (
                <Card className="p-6 text-center text-muted-foreground">
                  No steps yet. Add your first step to get started.
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
