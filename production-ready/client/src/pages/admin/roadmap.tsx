import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, MessageCircle, ThumbsUp } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

// Form schema for roadmap items
const roadmapFormSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters long").max(100, "Title cannot exceed 100 characters"),
  description: z.string().min(10, "Description must be at least 10 characters long"),
  category: z.string().min(2, "Category must be at least 2 characters long").max(50, "Category cannot exceed 50 characters"),
  status: z.enum(["planned", "in-progress", "completed"]),
  priority: z.number().optional(),
});

type RoadmapFormData = z.infer<typeof roadmapFormSchema>;

// Type definitions
type RoadmapItem = {
  id: number;
  title: string;
  description: string;
  category: string;
  status: "planned" | "in-progress" | "completed";
  priority: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  voteCount: number;
  creator?: {
    id: number;
    username: string;
    avatarUrl: string | null;
  } | null;
};

export default function AdminRoadmap() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<RoadmapItem | null>(null);

  // Form for adding/editing roadmap items
  const form = useForm<RoadmapFormData>({
    resolver: zodResolver(roadmapFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      status: "planned",
      priority: 0,
    },
  });

  // Load roadmap items
  const { data: roadmapItems, isLoading } = useQuery({
    queryKey: ["/api/roadmap"],
    queryFn: async () => {
      const response = await fetch("/api/roadmap");
      if (!response.ok) {
        throw new Error("Failed to fetch roadmap items");
      }
      return response.json() as Promise<RoadmapItem[]>;
    },
  });

  // Load roadmap stats
  const { data: roadmapStats } = useQuery({
    queryKey: ["/api/roadmap/stats/summary"],
    queryFn: async () => {
      const response = await fetch("/api/roadmap/stats/summary");
      if (!response.ok) {
        throw new Error("Failed to fetch roadmap statistics");
      }
      return response.json();
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: RoadmapFormData) => {
      const response = await fetch("/api/roadmap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create roadmap item");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap"] });
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap/stats/summary"] });
      toast({
        title: "Success",
        description: "Roadmap item created successfully",
      });
      setIsModalOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create roadmap item",
        variant: "destructive",
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RoadmapFormData }) => {
      const response = await fetch(`/api/roadmap/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update roadmap item");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap"] });
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap/stats/summary"] });
      toast({
        title: "Success",
        description: "Roadmap item updated successfully",
      });
      setIsModalOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update roadmap item",
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/roadmap/${id}`, {
        method: "DELETE",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete roadmap item");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap"] });
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap/stats/summary"] });
      toast({
        title: "Success",
        description: "Roadmap item deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete roadmap item",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: RoadmapFormData) => {
    if (selectedItem) {
      updateMutation.mutate({ id: selectedItem.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (item: RoadmapItem) => {
    setSelectedItem(item);
    form.reset({
      title: item.title,
      description: item.description,
      category: item.category,
      status: item.status,
      priority: item.priority,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this roadmap item?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleAddNew = () => {
    setSelectedItem(null);
    form.reset({
      title: "",
      description: "",
      category: "",
      status: "planned",
      priority: 0,
    });
    setIsModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "planned":
        return "bg-blue-100 text-blue-800";
      case "in-progress":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) return <div>Loading roadmap items...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Roadmap Management</h2>
        <Button onClick={handleAddNew}>
          <Plus className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Items</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Votes</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roadmapItems && roadmapItems.length > 0 ? (
                roadmapItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.title}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-sm ${getStatusColor(item.status)}`}>
                        {item.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <ThumbsUp className="h-4 w-4 mr-1" /> {item.voteCount}
                      </div>
                    </TableCell>
                    <TableCell>{item.priority}</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(item)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4">
                    No roadmap items found. Add your first one!
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="stats" className="space-y-6">
          {roadmapStats ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Status Overview</CardTitle>
                  <CardDescription>Items by status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Planned</span>
                      <Badge variant="outline" className="bg-blue-100">
                        {roadmapStats.statusCounts?.planned || 0}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>In Progress</span>
                      <Badge variant="outline" className="bg-yellow-100">
                        {roadmapStats.statusCounts?.["in-progress"] || 0}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Completed</span>
                      <Badge variant="outline" className="bg-green-100">
                        {roadmapStats.statusCounts?.completed || 0}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Categories</CardTitle>
                  <CardDescription>Items by category</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {roadmapStats.categoryCounts && Object.entries(roadmapStats.categoryCounts).map(([category, count]) => (
                      <div key={category} className="flex justify-between">
                        <span>{category}</span>
                        <Badge variant="outline">
                          {count}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Voted Features</CardTitle>
                  <CardDescription>Most requested items</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {roadmapStats.topVoted && roadmapStats.topVoted.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center">
                        <span className="truncate max-w-[200px]">{item.title}</span>
                        <div className="flex items-center">
                          <ThumbsUp className="h-4 w-4 mr-1" />
                          <span>{item.voteCount}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Comments</CardTitle>
                  <CardDescription>Latest community feedback</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {roadmapStats.recentComments && roadmapStats.recentComments.map((comment: any) => (
                      <div key={comment.id} className="flex items-start gap-2 border-b pb-2">
                        <MessageCircle className="h-4 w-4 mt-1 flex-shrink-0" />
                        <div>
                          <div className="text-sm font-medium">{comment.username}</div>
                          <div className="text-sm truncate max-w-[200px]">{comment.content}</div>
                          <div className="text-xs text-gray-500">on "{comment.roadmapItemTitle}"</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div>Loading statistics...</div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{selectedItem ? "Edit Roadmap Item" : "Add Roadmap Item"}</DialogTitle>
            <DialogDescription>
              {selectedItem
                ? "Update the details of this roadmap item."
                : "Add a new feature or improvement to the roadmap."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Feature title" {...field} />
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
                        placeholder="Describe the feature or improvement"
                        className="min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., UI, Performance, Feature" {...field} />
                      </FormControl>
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
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="planned">Planned</SelectItem>
                          <SelectItem value="in-progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="priority"
                render={({ field: { value, onChange, ...field } }) => (
                  <FormItem>
                    <FormLabel>Priority (Lower number = higher priority)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                        value={value || ""}
                        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Items with lower priority numbers will be shown first.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {selectedItem ? "Update Item" : "Add Item"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}