import { useState } from "react";
import { useLocation, useRoute } from "wouter";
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
import { insertTutorialStepSchema, type TutorialStep } from "@/shared/schema";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import type { z } from "zod";

type FormData = z.infer<typeof insertTutorialStepSchema>;

export default function EditTutorialStepPage() {
  const [match, params] = useRoute("/admin/tutorials/:tutorialId/steps/:stepId");
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: step, isLoading } = useQuery<TutorialStep>({
    queryKey: ['/api/admin/tutorials', params?.tutorialId, 'steps', params?.stepId],
    enabled: !!params?.tutorialId && !!params?.stepId,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(insertTutorialStepSchema),
    defaultValues: {
      title: step?.title || "",
      content: step?.content || "",
      stepType: step?.stepType || "text",
      actionTarget: step?.actionTarget || "",
      stepReward: Number(step?.stepReward) || 0,
      verificationCriteria: step?.verificationCriteria || undefined,
      icon: step?.icon || "",
      highlightElement: step?.highlightElement || "",
      modalConfig: step?.modalConfig || undefined,
    },
  });

  const updateStep = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch(`/api/admin/tutorials/${params?.tutorialId}/steps/${params?.stepId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update step");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tutorials'] });
      toast({
        title: "Step Updated",
        description: "Tutorial step has been updated successfully.",
      });
      setLocation(`/admin/tutorials/${params?.tutorialId}/edit`);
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
    updateStep.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 border-b pb-8">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation(`/admin/tutorials/${params?.tutorialId}/edit`)}
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Edit Tutorial Step</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Modify step content and settings
          </p>
        </div>
      </div>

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
                    <Input placeholder="Enter step title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter step content"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stepType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Step Type</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select step type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="action">Action</SelectItem>
                      <SelectItem value="microreward">Micro Reward</SelectItem>
                      <SelectItem value="completion">Completion</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="stepReward"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Step Reward (Bass Coins)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Enter step reward"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormDescription>
                    The amount of Bass Coins awarded for completing this step
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="actionTarget"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Action Target</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter CSS selector for target element"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    CSS selector for the element to interact with (for action steps)
                  </FormDescription>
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
                    Name of the Lucide icon to display with this step
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="highlightElement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Highlight Element</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter CSS selector for element to highlight"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    CSS selector for the element to highlight during this step
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation(`/admin/tutorials/${params?.tutorialId}/edit`)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateStep.isPending}>
                {updateStep.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </Card>
    </div>
  );
}
