import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Plus, Pencil, Trash2, Award, Medal, Trophy } from "lucide-react";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

// Form schema for achievements
const formSchema = z.object({
  name: z.string().min(3, { message: "Name must be at least 3 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  rewardAmount: z.coerce.number().min(1, { message: "Reward must be at least 1" }),
  requirement: z.object({
    type: z.enum(["balance", "streak", "transactions", "posts", "comments", "likes", "followers"]),
    value: z.coerce.number().min(1, { message: "Value must be at least 1" })
  }),
  icon: z.string().optional(),
  tier: z.enum(["bronze", "silver", "gold", "platinum"]),
  category: z.enum(["engagement", "content", "community", "streak"]),
  isActive: z.boolean().default(true)
});

type Achievement = {
  id: number;
  name: string;
  description: string;
  rewardAmount: number;
  requirement: {
    type: string;
    value: number;
  };
  icon?: string;
  tier: "bronze" | "silver" | "gold" | "platinum";
  category: "engagement" | "content" | "community" | "streak";
  isActive: boolean;
  createdAt: string;
};

export default function AchievementsAdmin() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentAchievement, setCurrentAchievement] = useState<Achievement | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [achievementToDelete, setAchievementToDelete] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form for achievement creation/editing
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      rewardAmount: 10,
      requirement: {
        type: "balance",
        value: 1
      },
      tier: "bronze",
      category: "engagement",
      isActive: true
    }
  });

  // Fetch achievements
  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['/api/admin/achievements'],
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error fetching achievements",
        description: error.message
      });
    }
  });

  // Create achievement
  const createMutation = useMutation({
    mutationFn: async (achievement: z.infer<typeof formSchema>) => {
      return apiRequest('/api/admin/achievements', {
        method: 'POST',
        data: achievement
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/achievements'] });
      setIsOpen(false);
      toast({
        title: "Achievement created",
        description: "The achievement has been created successfully"
      });
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error creating achievement",
        description: error.message
      });
    }
  });

  // Update achievement
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: z.infer<typeof formSchema> }) => {
      return apiRequest(`/api/admin/achievements/${id}`, {
        method: 'PUT',
        data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/achievements'] });
      setIsOpen(false);
      toast({
        title: "Achievement updated",
        description: "The achievement has been updated successfully"
      });
      setCurrentAchievement(null);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error updating achievement",
        description: error.message
      });
    }
  });

  // Delete achievement
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/admin/achievements/${id}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/achievements'] });
      setIsDeleteDialogOpen(false);
      setAchievementToDelete(null);
      toast({
        title: "Achievement deleted",
        description: "The achievement has been deleted successfully"
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error deleting achievement",
        description: error.message
      });
    }
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    if (currentAchievement) {
      updateMutation.mutate({ id: currentAchievement.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  }

  function handleEdit(achievement: Achievement) {
    setCurrentAchievement(achievement);
    form.reset({
      name: achievement.name,
      description: achievement.description,
      rewardAmount: achievement.rewardAmount,
      requirement: achievement.requirement,
      icon: achievement.icon,
      tier: achievement.tier,
      category: achievement.category,
      isActive: achievement.isActive
    });
    setIsOpen(true);
  }

  function handleDelete(id: number) {
    setAchievementToDelete(id);
    setIsDeleteDialogOpen(true);
  }

  function getTierIcon(tier: string) {
    switch (tier) {
      case 'bronze':
        return <Award className="w-4 h-4 text-amber-700" />;
      case 'silver':
        return <Award className="w-4 h-4 text-slate-400" />;
      case 'gold':
        return <Medal className="w-4 h-4 text-yellow-500" />;
      case 'platinum':
        return <Trophy className="w-4 h-4 text-blue-500" />;
      default:
        return <Award className="w-4 h-4" />;
    }
  }

  function getCategoryBadge(category: string) {
    switch (category) {
      case 'engagement':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Engagement</Badge>;
      case 'content':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Content</Badge>;
      case 'community':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Community</Badge>;
      case 'streak':
        return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Streak</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  }

  function getRequirementText(requirement: { type: string; value: number }) {
    const { type, value } = requirement;
    switch (type) {
      case 'balance':
        return `Reach ${value} Bass Coins balance`;
      case 'streak':
        return `Maintain a streak of ${value} days`;
      case 'transactions':
        return `Complete ${value} transactions`;
      case 'posts':
        return `Create ${value} posts`;
      case 'comments':
        return `Write ${value} comments`;
      case 'likes':
        return `Receive ${value} likes`;
      case 'followers':
        return `Get ${value} followers`;
      default:
        return `${type}: ${value}`;
    }
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Achievements Management</h1>
          <p className="text-muted-foreground">Manage your site-wide achievements and rewards</p>
        </div>
        <Button onClick={() => {
          setCurrentAchievement(null);
          form.reset({
            name: "",
            description: "",
            rewardAmount: 10,
            requirement: {
              type: "balance",
              value: 1
            },
            tier: "bronze",
            category: "engagement",
            isActive: true
          });
          setIsOpen(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Add Achievement
        </Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="community">Community</TabsTrigger>
          <TabsTrigger value="streak">Streak</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>All Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-6">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Requirement</TableHead>
                      <TableHead>Reward</TableHead>
                      <TableHead>Tier</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {achievements.map((achievement: Achievement) => (
                      <TableRow key={achievement.id}>
                        <TableCell className="font-medium">{achievement.name}</TableCell>
                        <TableCell className="max-w-xs truncate">{achievement.description}</TableCell>
                        <TableCell>{getRequirementText(achievement.requirement)}</TableCell>
                        <TableCell>{achievement.rewardAmount} Bass Coins</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {getTierIcon(achievement.tier)}
                            <span className="capitalize">{achievement.tier}</span>
                          </div>
                        </TableCell>
                        <TableCell>{getCategoryBadge(achievement.category)}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={achievement.isActive ? "default" : "secondary"}>
                            {achievement.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleEdit(achievement)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm" 
                              onClick={() => handleDelete(achievement.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {['engagement', 'content', 'community', 'streak'].map(category => (
          <TabsContent key={category} value={category} className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="capitalize">{category} Achievements</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Requirement</TableHead>
                        <TableHead>Reward</TableHead>
                        <TableHead>Tier</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {achievements
                        .filter((a: Achievement) => a.category === category)
                        .map((achievement: Achievement) => (
                          <TableRow key={achievement.id}>
                            <TableCell className="font-medium">{achievement.name}</TableCell>
                            <TableCell className="max-w-xs truncate">{achievement.description}</TableCell>
                            <TableCell>{getRequirementText(achievement.requirement)}</TableCell>
                            <TableCell>{achievement.rewardAmount} Bass Coins</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                {getTierIcon(achievement.tier)}
                                <span className="capitalize">{achievement.tier}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant={achievement.isActive ? "default" : "secondary"}>
                                {achievement.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => handleEdit(achievement)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="destructive" 
                                  size="sm" 
                                  onClick={() => handleDelete(achievement.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Achievement Form Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{currentAchievement ? "Edit Achievement" : "Create New Achievement"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Achievement name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="rewardAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reward Amount</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" placeholder="10" {...field} />
                      </FormControl>
                      <FormDescription>Bass Coins to award</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe what this achievement is for" 
                        className="min-h-24" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="tier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tier</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select tier" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="bronze">Bronze</SelectItem>
                          <SelectItem value="silver">Silver</SelectItem>
                          <SelectItem value="gold">Gold</SelectItem>
                          <SelectItem value="platinum">Platinum</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="engagement">Engagement</SelectItem>
                          <SelectItem value="content">Content</SelectItem>
                          <SelectItem value="community">Community</SelectItem>
                          <SelectItem value="streak">Streak</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-end space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          Active
                        </FormLabel>
                        <FormDescription>
                          Achievement is {field.value ? "enabled" : "disabled"}
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="requirement.type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requirement Type</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select requirement type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="balance">Bass Coins Balance</SelectItem>
                          <SelectItem value="streak">Streak Days</SelectItem>
                          <SelectItem value="transactions">Transactions</SelectItem>
                          <SelectItem value="posts">Posts</SelectItem>
                          <SelectItem value="comments">Comments</SelectItem>
                          <SelectItem value="likes">Likes</SelectItem>
                          <SelectItem value="followers">Followers</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="requirement.value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requirement Value</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" placeholder="5" {...field} />
                      </FormControl>
                      <FormDescription>
                        {form.watch("requirement.type") === "balance" ? "Bass Coins required" : 
                         form.watch("requirement.type") === "streak" ? "Days required" : 
                         "Count required"}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="icon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Icon</FormLabel>
                    <FormControl>
                      <Input placeholder="Icon name (optional)" {...field} />
                    </FormControl>
                    <FormDescription>Icon name from Lucide icons (e.g. "Award")</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {currentAchievement ? "Update Achievement" : "Create Achievement"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the achievement. Users who have already earned it will lose it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => achievementToDelete && deleteMutation.mutate(achievementToDelete)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}