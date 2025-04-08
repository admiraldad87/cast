import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ThumbsUp, MessageCircle, Filter, SlidersHorizontal } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useAuth } from "../hooks/use-auth";
import { format } from "date-fns";

// Form schema for comments
const commentFormSchema = z.object({
  content: z.string().min(3, "Comment must be at least 3 characters long"),
});

type CommentFormData = z.infer<typeof commentFormSchema>;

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
  hasVoted?: boolean;
  creator?: {
    id: number;
    username: string;
    avatarUrl: string | null;
  } | null;
};

type RoadmapComment = {
  id: number;
  content: string;
  createdAt: string;
  userId: number;
  user: {
    id: number;
    username: string;
    avatarUrl: string | null;
  };
};

export default function RoadmapPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const [selectedItem, setSelectedItem] = useState<RoadmapItem | null>(null);
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [filter, setFilter] = useState({
    category: "all",
    status: "all",
    sort: "votes" as "votes" | "newest" | "priority",
  });

  // Form for adding comments
  const commentForm = useForm<CommentFormData>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: {
      content: "",
    },
  });

  // Build query parameter string for filtering
  const getQueryParams = () => {
    const params = new URLSearchParams();
    if (filter.category && filter.category !== "all") params.append("category", filter.category);
    if (filter.status && filter.status !== "all") params.append("status", filter.status);
    if (filter.sort) params.append("sort", filter.sort);
    return params.toString() ? `?${params.toString()}` : "";
  };

  // Load roadmap items with filters
  const { data: roadmapItems, isLoading } = useQuery({
    queryKey: ["/api/roadmap", filter],
    queryFn: async () => {
      const response = await fetch(`/api/roadmap${getQueryParams()}`);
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

  // Load item details including comments
  const { data: itemDetails, isLoading: isLoadingDetails } = useQuery({
    queryKey: ["/api/roadmap/item", selectedItem?.id],
    queryFn: async () => {
      if (!selectedItem) return null;
      const response = await fetch(`/api/roadmap/${selectedItem.id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch roadmap item details");
      }
      return response.json() as Promise<{
        roadmapItem: RoadmapItem;
        comments: RoadmapComment[];
        hasVoted: boolean;
      }>;
    },
    enabled: !!selectedItem,
  });

  // Vote mutation
  const voteMutation = useMutation({
    mutationFn: async (itemId: number) => {
      const response = await fetch(`/api/roadmap/${itemId}/vote`, {
        method: "POST",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to vote for item");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap"] });
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap/item", selectedItem?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap/stats/summary"] });
      toast({
        title: "Success",
        description: "Vote recorded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to vote",
        variant: "destructive",
      });
    },
  });

  // Comment mutation
  const commentMutation = useMutation({
    mutationFn: async ({ itemId, content }: { itemId: number; content: string }) => {
      const response = await fetch(`/api/roadmap/${itemId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to add comment");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roadmap/item", selectedItem?.id] });
      toast({
        title: "Success",
        description: "Comment added successfully",
      });
      setIsCommentModalOpen(false);
      commentForm.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add comment",
        variant: "destructive",
      });
    },
  });

  const handleVote = (itemId: number) => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please log in to vote for roadmap items",
        variant: "destructive",
      });
      return;
    }
    voteMutation.mutate(itemId);
  };

  const handleAddComment = (data: CommentFormData) => {
    if (!selectedItem) return;
    commentMutation.mutate({
      itemId: selectedItem.id,
      content: data.content,
    });
  };

  const handleViewDetails = (item: RoadmapItem) => {
    setSelectedItem(item);
    setIsDetailModalOpen(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return format(new Date(dateString), "MMM d, yyyy");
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

  if (isLoading) return <div>Loading roadmap...</div>;

  return (
    <div className="container py-6 space-y-8">
      <div className="flex flex-col md:flex-row md:justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Product Roadmap</h1>
          <p className="text-muted-foreground">
            Vote for features you'd like to see and track our development progress
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Select 
            value={filter.status} 
            onValueChange={(value) => setFilter((prev) => ({ ...prev, status: value }))}
          >
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="planned">Planned</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          
          <Select 
            value={filter.sort} 
            onValueChange={(value) => setFilter((prev) => ({ ...prev, sort: value as "votes" | "newest" | "priority" }))}
          >
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="votes">Most Votes</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="priority">Priority</SelectItem>
            </SelectContent>
          </Select>
          
          {roadmapStats?.categoryCounts && (
            <Select 
              value={filter.category} 
              onValueChange={(value) => setFilter((prev) => ({ ...prev, category: value }))}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {Object.keys(roadmapStats.categoryCounts).map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">Features</TabsTrigger>
          <TabsTrigger value="stats">Stats & Progress</TabsTrigger>
        </TabsList>
        
        <TabsContent value="items" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roadmapItems && roadmapItems.length > 0 ? (
              roadmapItems.map((item) => (
                <Card key={item.id} className="overflow-hidden h-full flex flex-col">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <Badge className={getStatusColor(item.status)}>
                        {item.status}
                      </Badge>
                      <Badge variant="outline">{item.category}</Badge>
                    </div>
                    <CardTitle className="mt-2 cursor-pointer hover:text-primary transition-colors" onClick={() => handleViewDetails(item)}>
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-grow pb-2">
                    <p className="text-muted-foreground line-clamp-3">
                      {item.description}
                    </p>
                  </CardContent>
                  <CardFooter className="flex justify-between pt-2 border-t mt-auto">
                    <Button 
                      variant={item.hasVoted ? "default" : "outline"} 
                      size="sm"
                      onClick={() => handleVote(item.id)}
                      disabled={!isAuthenticated}
                    >
                      <ThumbsUp className="h-4 w-4 mr-1" />
                      {item.voteCount}
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        setSelectedItem(item);
                        setIsDetailModalOpen(true);
                      }}
                    >
                      <MessageCircle className="h-4 w-4 mr-1" />
                      Details
                    </Button>
                  </CardFooter>
                </Card>
              ))
            ) : (
              <div className="col-span-full py-12 text-center">
                <p className="text-muted-foreground">No roadmap items found with the current filters.</p>
                {(filter.category && filter.category !== "all") || (filter.status && filter.status !== "all") ? (
                  <Button variant="outline" className="mt-4" onClick={() => setFilter({ category: "all", status: "all", sort: "votes" })}>
                    Clear Filters
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="stats" className="space-y-8">
          {roadmapStats ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Feature Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>Planned</span>
                          <span>{roadmapStats.statusCounts?.planned || 0} items</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-blue-500 h-2 rounded-full" 
                            style={{ 
                              width: `${(roadmapStats.statusCounts?.planned || 0) / 
                                ((roadmapStats.statusCounts?.planned || 0) + 
                                 (roadmapStats.statusCounts?.["in-progress"] || 0) + 
                                 (roadmapStats.statusCounts?.completed || 0)) * 100}%` 
                            }}
                          />
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>In Progress</span>
                          <span>{roadmapStats.statusCounts?.["in-progress"] || 0} items</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-yellow-500 h-2 rounded-full" 
                            style={{ 
                              width: `${(roadmapStats.statusCounts?.["in-progress"] || 0) / 
                                ((roadmapStats.statusCounts?.planned || 0) + 
                                 (roadmapStats.statusCounts?.["in-progress"] || 0) + 
                                 (roadmapStats.statusCounts?.completed || 0)) * 100}%` 
                            }}
                          />
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>Completed</span>
                          <span>{roadmapStats.statusCounts?.completed || 0} items</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full" 
                            style={{ 
                              width: `${(roadmapStats.statusCounts?.completed || 0) / 
                                ((roadmapStats.statusCounts?.planned || 0) + 
                                 (roadmapStats.statusCounts?.["in-progress"] || 0) + 
                                 (roadmapStats.statusCounts?.completed || 0)) * 100}%` 
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Most Requested</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {roadmapStats.topVoted && roadmapStats.topVoted.map((item: any, index: number) => (
                        <div 
                          key={item.id} 
                          className="flex justify-between items-center py-1 cursor-pointer hover:bg-muted px-2 rounded"
                          onClick={() => {
                            const fullItem = roadmapItems?.find(ri => ri.id === item.id);
                            if (fullItem) handleViewDetails(fullItem);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">{index + 1}.</span>
                            <span className="truncate max-w-[150px]">{item.title}</span>
                          </div>
                          <div className="flex items-center">
                            <ThumbsUp className="h-3 w-3 mr-1" />
                            <span>{item.voteCount}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recently Completed</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {roadmapStats.recentlyCompleted && roadmapStats.recentlyCompleted.length > 0 ? (
                        roadmapStats.recentlyCompleted.map((item: any) => (
                          <div 
                            key={item.id} 
                            className="flex justify-between items-center py-1 cursor-pointer hover:bg-muted px-2 rounded"
                            onClick={() => {
                              const fullItem = roadmapItems?.find(ri => ri.id === item.id);
                              if (fullItem) handleViewDetails(fullItem);
                            }}
                          >
                            <span className="truncate max-w-[200px]">{item.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(item.completedAt)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-muted-foreground py-4">
                          No completed items yet.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {roadmapStats.categoryCounts && Object.keys(roadmapStats.categoryCounts).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Categories</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.entries(roadmapStats.categoryCounts).map(([category, count]) => (
                        <div 
                          key={category} 
                          className="border rounded p-3 text-center cursor-pointer hover:bg-muted transition-colors"
                          onClick={() => setFilter(prev => ({ ...prev, category }))}
                        >
                          <div className="text-lg font-medium">{count}</div>
                          <div className="text-sm text-muted-foreground truncate">{category}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <div>Loading statistics...</div>
          )}
        </TabsContent>
      </Tabs>

      {/* Item Details Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="sm:max-w-[700px]">
          {selectedItem && itemDetails && itemDetails.roadmapItem ? (
            <>
              <DialogHeader>
                <div className="flex gap-2 mb-2">
                  <Badge className={getStatusColor(itemDetails.roadmapItem.status)}>
                    {itemDetails.roadmapItem.status}
                  </Badge>
                  <Badge variant="outline">{itemDetails.roadmapItem.category}</Badge>
                </div>
                <DialogTitle className="text-xl">{itemDetails.roadmapItem.title}</DialogTitle>
                <DialogDescription>
                  {itemDetails.roadmapItem.creator && (
                    <div className="text-sm">
                      Submitted by {itemDetails.roadmapItem.creator.username} on{" "}
                      {formatDate(itemDetails.roadmapItem.createdAt)}
                    </div>
                  )}
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-6">
                <div className="mt-2">
                  <h4 className="text-sm font-medium mb-1">Description</h4>
                  <p className="whitespace-pre-wrap">{itemDetails.roadmapItem.description}</p>
                </div>
                
                <div className="flex justify-between items-center">
                  <Button 
                    variant={itemDetails.hasVoted ? "default" : "outline"} 
                    onClick={() => handleVote(itemDetails.roadmapItem.id)}
                    disabled={!isAuthenticated}
                  >
                    <ThumbsUp className="h-4 w-4 mr-2" />
                    {itemDetails.hasVoted ? "Voted" : "Vote"} ({itemDetails.roadmapItem.voteCount})
                  </Button>
                  
                  {isAuthenticated && (
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setIsCommentModalOpen(true);
                      }}
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Add Comment
                    </Button>
                  )}
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Comments ({itemDetails.comments ? itemDetails.comments.length : 0})</h4>
                  {itemDetails.comments && itemDetails.comments.length > 0 ? (
                    <div className="space-y-4">
                      {itemDetails.comments.map((comment) => (
                        <div key={comment.id} className="border rounded-lg p-3">
                          <div className="flex justify-between items-start mb-2">
                            <div className="font-medium">
                              {comment.user.username}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {formatDate(comment.createdAt)}
                            </div>
                          </div>
                          <p className="whitespace-pre-wrap">{comment.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">
                      No comments yet. Be the first to share your thoughts!
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="py-8 text-center">Loading item details...</div>
          )}
        </DialogContent>
      </Dialog>

      {/* Comment Modal */}
      <Dialog open={isCommentModalOpen} onOpenChange={setIsCommentModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Comment</DialogTitle>
            <DialogDescription>
              Share your thoughts about this feature
            </DialogDescription>
          </DialogHeader>
          
          <Form {...commentForm}>
            <form onSubmit={commentForm.handleSubmit(handleAddComment)} className="space-y-6">
              <FormField
                control={commentForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Comment</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Share your thoughts..."
                        className="min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCommentModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Submit Comment
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}