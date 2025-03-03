import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/hooks/use-toast';

import AdminLayout from '@/components/admin/layout';
import { apiRequest } from '@/lib/queryClient';

// Schema definition for the achievement form
const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  description: z.string().min(5, { message: "Description must be at least 5 characters." }),
  rewardAmount: z.string().transform(val => parseFloat(val)).refine(val => !isNaN(val) && val >= 0, { 
    message: "Reward amount must be a positive number."
  }),
  icon: z.string().optional(),
  tier: z.enum(["bronze", "silver", "gold", "platinum"]),
  category: z.enum(["engagement", "content", "community", "streak"]),
  requirementType: z.enum([
    "balance", 
    "streak", 
    "transactions", 
    "casts", 
    "comments", 
    "collections", 
    "collection_items", 
    "follows",
    "engagement"
  ]),
  requirementValue: z.string().transform(val => parseInt(val)).refine(val => !isNaN(val) && val > 0, {
    message: "Requirement value must be a positive number."
  }),
  isActive: z.boolean().default(true),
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
  const [editId, setEditId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<string>('all');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch achievements
  const { data: achievements = [], isLoading } = useQuery<Achievement[]>({
    queryKey: ['/api/admin/bass-coins/achievements'],
    refetchOnWindowFocus: false,
  });

  // Filter achievements based on active tab
  const filteredAchievements = activeTab === 'all' 
    ? achievements 
    : achievements.filter(a => a.category === activeTab);

  // Form setup
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      rewardAmount: "0",
      icon: "",
      tier: "bronze",
      category: "engagement",
      requirementType: "balance",
      requirementValue: "1",
      isActive: true,
    },
  });

  // Create achievement mutation
  const createMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      // Transform form data to match API expectations
      const data = {
        name: values.name,
        description: values.description,
        rewardAmount: values.rewardAmount,
        icon: values.icon || null,
        tier: values.tier,
        category: values.category,
        requirement: {
          type: values.requirementType,
          value: values.requirementValue,
        },
        isActive: values.isActive,
      };
      
      return apiRequest('/api/admin/bass-coins/achievements', {
        method: 'POST',
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Achievement created",
        description: "The achievement was created successfully.",
      });
      setIsOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/admin/bass-coins/achievements'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create achievement",
        variant: "destructive",
      });
    },
  });

  // Update achievement mutation
  const updateMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      if (!editId) return null;
      
      // Transform form data to match API expectations
      const data = {
        name: values.name,
        description: values.description,
        rewardAmount: values.rewardAmount,
        icon: values.icon || null,
        tier: values.tier,
        category: values.category,
        requirement: {
          type: values.requirementType,
          value: values.requirementValue,
        },
        isActive: values.isActive,
      };
      
      return apiRequest(`/api/admin/bass-coins/achievements/${editId}`, {
        method: 'PUT',
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Achievement updated",
        description: "The achievement was updated successfully.",
      });
      setIsOpen(false);
      setEditId(null);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/admin/bass-coins/achievements'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update achievement",
        variant: "destructive",
      });
    },
  });

  // Delete achievement mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/admin/bass-coins/achievements/${id}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      toast({
        title: "Achievement deleted",
        description: "The achievement was deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/bass-coins/achievements'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete achievement",
        variant: "destructive",
      });
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    if (editId) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  }

  function handleEdit(achievement: Achievement) {
    setEditId(achievement.id);
    form.reset({
      name: achievement.name,
      description: achievement.description,
      rewardAmount: achievement.rewardAmount.toString(),
      icon: achievement.icon || "",
      tier: achievement.tier,
      category: achievement.category,
      requirementType: achievement.requirement.type,
      requirementValue: achievement.requirement.value.toString(),
      isActive: achievement.isActive,
    });
    setIsOpen(true);
  }

  function handleDelete(id: number) {
    if (window.confirm('Are you sure you want to delete this achievement?')) {
      deleteMutation.mutate(id);
    }
  }

  const getRequirementText = (requirement: { type: string; value: number }) => {
    const { type, value } = requirement;
    switch (type) {
      case 'balance':
        return `Reach a balance of ${value} Bass Coins`;
      case 'streak':
        return `Visit for ${value} consecutive days`;
      case 'transactions':
        return `Make ${value} transactions`;
      case 'casts':
        return `Create ${value} casts`;
      case 'comments':
        return `Post ${value} comments`;
      case 'collections':
        return `Create ${value} collections`;
      case 'collection_items':
        return `Add ${value} items to collections`;
      case 'follows':
        return `Follow ${value} creators`;
      case 'engagement':
        return `Reach ${value} engagement actions`;
      default:
        return `${type}: ${value}`;
    }
  };

  const getBadgeColor = (tier: string) => {
    switch (tier) {
      case 'bronze':
        return 'bg-amber-700';
      case 'silver':
        return 'bg-slate-400';
      case 'gold':
        return 'bg-yellow-500';
      case 'platinum':
        return 'bg-cyan-500';
      default:
        return '';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'engagement':
        return 'bg-green-600';
      case 'content':
        return 'bg-blue-600';
      case 'community':
        return 'bg-purple-600';
      case 'streak':
        return 'bg-orange-600';
      default:
        return '';
    }
  };

  return (
    <AdminLayout title="Achievement Management" description="Create, edit and delete achievements">
      <div className="flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-3xl font-bold">Achievement Management</h2>
          <Button onClick={() => { setEditId(null); form.reset(); setIsOpen(true); }}>
            Add New Achievement
          </Button>
        </div>

        <Tabs defaultValue="all" className="mb-6" onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="engagement">Engagement</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="community">Community</TabsTrigger>
            <TabsTrigger value="streak">Streak</TabsTrigger>
          </TabsList>
        </Tabs>

        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <p>Loading achievements...</p>
          </div>
        ) : (
          <Table>
            <TableCaption>A list of all achievements in the system</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Requirement</TableHead>
                <TableHead>Reward</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAchievements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center">
                    No achievements found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAchievements.map((achievement) => (
                  <TableRow key={achievement.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {achievement.icon && (
                          <span className="text-lg">
                            {achievement.icon}
                          </span>
                        )}
                        <div>
                          <p>{achievement.name}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {achievement.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getBadgeColor(achievement.tier)}`}>
                        {achievement.tier.charAt(0).toUpperCase() + achievement.tier.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getCategoryColor(achievement.category)}`}>
                        {achievement.category.charAt(0).toUpperCase() + achievement.category.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>{getRequirementText(achievement.requirement)}</TableCell>
                    <TableCell>{achievement.rewardAmount} Bass Coins</TableCell>
                    <TableCell>
                      <Badge variant={achievement.isActive ? "default" : "outline"}>
                        {achievement.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(achievement)}>
                          Edit
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDelete(achievement.id)}>
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Achievement" : "Create New Achievement"}</DialogTitle>
            <DialogDescription>
              {editId 
                ? "Edit the details of the existing achievement." 
                : "Create a new achievement that users can earn."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="First Comment" {...field} />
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
                        <Input placeholder="5" type="number" min="0" step="0.01" {...field} />
                      </FormControl>
                      <FormDescription>
                        How many Bass Coins are awarded when earned
                      </FormDescription>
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
                      <Textarea placeholder="Leave your first comment on a cast" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="tier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tier</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                        value={field.value}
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
                        value={field.value}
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
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="requirementType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requirement Type</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select requirement type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="balance">Balance</SelectItem>
                          <SelectItem value="streak">Streak</SelectItem>
                          <SelectItem value="transactions">Transactions</SelectItem>
                          <SelectItem value="casts">Casts</SelectItem>
                          <SelectItem value="comments">Comments</SelectItem>
                          <SelectItem value="collections">Collections</SelectItem>
                          <SelectItem value="collection_items">Collection Items</SelectItem>
                          <SelectItem value="follows">Follows</SelectItem>
                          <SelectItem value="engagement">Engagement</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="requirementValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requirement Value</FormLabel>
                      <FormControl>
                        <Input placeholder="1" type="number" min="1" {...field} />
                      </FormControl>
                      <FormDescription>
                        The threshold value to earn this achievement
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
                    <FormLabel>Icon (Lucide Icon Name)</FormLabel>
                    <FormControl>
                      <Input placeholder="message-square" {...field} />
                    </FormControl>
                    <FormDescription>
                      Enter a Lucide icon name like "message-square", "trophy", "award"
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                      />
                    </FormControl>
                    <FormLabel className="m-0">Active</FormLabel>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button 
                  variant="outline" 
                  type="button"
                  onClick={() => setIsOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {(createMutation.isPending || updateMutation.isPending) 
                    ? "Saving..." 
                    : (editId ? "Update" : "Create")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}