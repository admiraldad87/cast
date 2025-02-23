import { useQuery, useMutation } from "@tanstack/react-query";
import { Form, useForm } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { Loader2, Plus, Coins } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

// Form validation schema
const tutorialSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  icon: z.string().optional(),
  totalReward: z.string().optional(),
  requiredRole: z.string().default("user"),
  status: z.string().default("draft"),
  isOnboarding: z.boolean().default(false),
  autoStart: z.boolean().default(false),
  skippable: z.boolean().default(true),
  triggerPage: z.string().optional(),
});

export default function AdminTutorials() {
  const { toast } = useToast();
  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      icon: "",
      totalReward: "0",
      requiredRole: "user",
      status: "draft",
      isOnboarding: false,
      autoStart: false,
      skippable: true,
      triggerPage: "",
    },
  });

  // Fetch tutorials
  const { data: tutorials, isLoading } = useQuery({
    queryKey: ["/api/admin/tutorials"],
  });

  // Create tutorial mutation
  const createTutorial = useMutation({
    mutationFn: async (values: z.infer<typeof tutorialSchema>) => {
      const res = await fetch("/api/admin/tutorials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error("Failed to create tutorial");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tutorials"] });
      toast({
        title: "Success",
        description: "Tutorial created successfully",
      });
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Seed tutorial mutation
  const seedTutorial = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/tutorials/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error("Failed to seed tutorial");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tutorials"] });
      toast({
        title: "Success",
        description: "Tutorial seeded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Tutorial Management</h1>
        <div className="space-x-2">
          <Button 
            onClick={() => seedTutorial.mutate()}
            disabled={seedTutorial.isPending}
          >
            {seedTutorial.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Coins className="h-4 w-4 mr-2" />
            )}
            Seed Bass Coins Tutorial
          </Button>
          <Button onClick={() => form.reset()}>
            <Plus className="h-4 w-4 mr-2" />
            New Tutorial
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-4">
          <h2 className="text-xl font-semibold mb-4">Create Tutorial</h2>
          <Form
            form={form}
            onSubmit={(values) => createTutorial.mutate(values)}
          >
            <div className="space-y-4">
              <Input
                {...form.register("title")}
                placeholder="Tutorial Title"
              />
              <Input
                {...form.register("description")}
                placeholder="Description"
              />
              <Input
                {...form.register("icon")}
                placeholder="Icon"
              />
              <Input
                {...form.register("totalReward")}
                placeholder="Bass Coins Reward"
                type="number"
              />
              <Input
                {...form.register("triggerPage")}
                placeholder="Trigger Page (e.g., /profile)"
              />
              <Button 
                type="submit" 
                disabled={createTutorial.isPending}
              >
                {createTutorial.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                Create Tutorial
              </Button>
            </div>
          </Form>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Existing Tutorials</h2>
          {tutorials?.map((tutorial: any) => (
            <Card key={tutorial.id} className="p-4">
              <h3 className="font-semibold">{tutorial.title}</h3>
              <p className="text-sm text-muted-foreground">
                {tutorial.description}
              </p>
              <div className="mt-2 text-sm">
                <span className="text-muted-foreground">Reward: </span>
                <span>{tutorial.totalReward} Bass Coins</span>
              </div>
              <div className="mt-2 text-sm">
                <span className="text-muted-foreground">Steps: </span>
                <span>{tutorial.steps?.length || 0}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
