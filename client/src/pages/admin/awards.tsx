import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useUser } from "@/hooks/use-user";
import { apiRequest } from "@/lib/queryClient";
import { Trash2Icon, PlusCircleIcon, FishIcon } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

// Define the award tiers
const AWARD_TIERS = ["bronze", "silver", "gold", "platinum"] as const;

// Function to get appropriate emoji for each tier
export function getTierEmoji(tier: string) {
  switch (tier) {
    case "bronze":
      return "🥉";
    case "silver":
      return "🥈";
    case "gold":
      return "🥇";
    case "platinum":
      return "💎";
    default:
      return "🏆";
  }
}

// Award form schema
const awardTypeSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  description: z.string().nullable().optional(),
  iconUrl: z.string().nullable().optional(),
  bassCoinsPrice: z.coerce.number().min(1, { message: "Price must be at least 1 Bass Coin" }),
  tier: z.enum(AWARD_TIERS),
  isActive: z.boolean().default(true),
});

type AwardTypeFormValues = z.infer<typeof awardTypeSchema>;

export default function AwardsAdmin() {
  const { toast } = useToast();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [editAward, setEditAward] = useState<AwardTypeFormValues | null>(null);
  const [deleteAwardId, setDeleteAwardId] = useState<number | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch all award types
  const { data: awardTypes, isLoading } = useQuery({
    queryKey: ["/api/admin/awards/types"],
    queryFn: async () => {
      const response = await fetch("/api/admin/awards/types");
      if (!response.ok) throw new Error("Failed to fetch award types");
      return response.json();
    },
  });

  // Create award type mutation
  const createAwardMutation = useMutation({
    mutationFn: async (data: AwardTypeFormValues) => {
      return apiRequest("/api/admin/awards/types", {
        method: "POST",
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Award created",
        description: "The fishing award has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/awards/types"] });
      setIsCreateDialogOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error creating award",
        description: error.message || "Failed to create award. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update award type mutation
  const updateAwardMutation = useMutation({
    mutationFn: async (data: AwardTypeFormValues) => {
      if (!data.id) throw new Error("Award ID is required for updating");
      return apiRequest(`/api/admin/awards/types/${data.id}`, {
        method: "PUT",
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Award updated",
        description: "The fishing award has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/awards/types"] });
      setEditAward(null);
    },
    onError: (error) => {
      toast({
        title: "Error updating award",
        description: error.message || "Failed to update award. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete award type mutation
  const deleteAwardMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/admin/awards/types/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: (data) => {
      toast({
        title: data.success ? "Award deleted" : "Award deactivated",
        description: data.message || "The fishing award has been processed successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/awards/types"] });
      setDeleteAwardId(null);
      setIsDeleteDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error deleting award",
        description: error.message || "Failed to delete award. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Form setup
  const form = useForm<AwardTypeFormValues>({
    resolver: zodResolver(awardTypeSchema),
    defaultValues: {
      name: "",
      description: "",
      iconUrl: "",
      bassCoinsPrice: 100,
      tier: "bronze",
      isActive: true,
    },
  });

  // Edit form setup
  const editForm = useForm<AwardTypeFormValues>({
    resolver: zodResolver(awardTypeSchema),
    defaultValues: editAward || {
      name: "",
      description: "",
      iconUrl: "",
      bassCoinsPrice: 100,
      tier: "bronze",
      isActive: true,
    },
  });

  // Update edit form when editAward changes
  React.useEffect(() => {
    if (editAward) {
      editForm.reset(editAward);
    }
  }, [editAward, editForm]);

  // Handle create award form submission
  const handleCreateAward = (data: AwardTypeFormValues) => {
    createAwardMutation.mutate(data);
  };

  // Handle update award form submission
  const handleUpdateAward = (data: AwardTypeFormValues) => {
    updateAwardMutation.mutate(data);
  };

  // Handle award deletion
  const handleDeleteAward = () => {
    if (deleteAwardId) {
      deleteAwardMutation.mutate(deleteAwardId);
    }
  };

  // Check if user has permission
  if (!user?.isAdmin) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold">Unauthorized</h1>
        <p className="mt-2">You need admin privileges to access this page.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center">
          <FishIcon className="mr-2" /> Fishing Awards Management
        </h1>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <PlusCircleIcon className="h-4 w-4 mr-2" />
          Create New Award
        </Button>
      </div>

      <p className="text-muted-foreground mb-6">
        Manage fishing-themed awards that users can give to casts and comments. Awards cost Bass Coins and reward
        content creators.
      </p>

      <Tabs defaultValue="all">
        <TabsList className="mb-4">
          <TabsTrigger value="all">All Awards</TabsTrigger>
          <TabsTrigger value="bronze">Bronze {getTierEmoji("bronze")}</TabsTrigger>
          <TabsTrigger value="silver">Silver {getTierEmoji("silver")}</TabsTrigger>
          <TabsTrigger value="gold">Gold {getTierEmoji("gold")}</TabsTrigger>
          <TabsTrigger value="platinum">Platinum {getTierEmoji("platinum")}</TabsTrigger>
        </TabsList>

        {/* All Awards Tab */}
        <TabsContent value="all">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              <p>Loading awards...</p>
            ) : awardTypes && awardTypes.length > 0 ? (
              awardTypes.map((award: AwardTypeFormValues) => (
                <AwardCard
                  key={award.id}
                  award={award}
                  onEdit={() => setEditAward(award)}
                  onDelete={() => {
                    setDeleteAwardId(award.id!);
                    setIsDeleteDialogOpen(true);
                  }}
                />
              ))
            ) : (
              <p>No awards found. Create your first award to get started.</p>
            )}
          </div>
        </TabsContent>

        {/* Tier Tabs */}
        {AWARD_TIERS.map((tier) => (
          <TabsContent key={tier} value={tier}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {isLoading ? (
                <p>Loading awards...</p>
              ) : awardTypes && awardTypes.length > 0 ? (
                awardTypes
                  .filter((award: AwardTypeFormValues) => award.tier === tier)
                  .map((award: AwardTypeFormValues) => (
                    <AwardCard
                      key={award.id}
                      award={award}
                      onEdit={() => setEditAward(award)}
                      onDelete={() => {
                        setDeleteAwardId(award.id!);
                        setIsDeleteDialogOpen(true);
                      }}
                    />
                  ))
              ) : (
                <p>No {tier} awards found.</p>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Create Award Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Create New Fishing Award</DialogTitle>
            <DialogDescription>
              Create a new award that users can give to fishing content they appreciate.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreateAward)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Award Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Big Catch" {...field} />
                    </FormControl>
                    <FormDescription>A distinctive name for your award</FormDescription>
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
                      <Textarea placeholder="e.g. For exceptional fishing content" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormDescription>Explain when this award should be given</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="iconUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/icon.png" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormDescription>URL to the award icon image</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bassCoinsPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bass Coins Price</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} />
                      </FormControl>
                      <FormDescription>Cost in Bass Coins</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="tier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Award Tier</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a tier" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {AWARD_TIERS.map((tier) => (
                            <SelectItem key={tier} value={tier}>
                              {tier.charAt(0).toUpperCase() + tier.slice(1)} {getTierEmoji(tier)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>The prestige level of this award</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 mt-6">
                      <div className="space-y-0.5">
                        <FormLabel>Active Status</FormLabel>
                        <FormDescription>Make this award available to users</FormDescription>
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

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createAwardMutation.isPending}>
                  {createAwardMutation.isPending ? "Creating..." : "Create Award"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Award Dialog */}
      <Dialog open={!!editAward} onOpenChange={(open) => !open && setEditAward(null)}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Edit Fishing Award</DialogTitle>
            <DialogDescription>
              Update the details of this fishing award.
            </DialogDescription>
          </DialogHeader>

          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleUpdateAward)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Award Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Big Catch" {...field} />
                    </FormControl>
                    <FormDescription>A distinctive name for your award</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g. For exceptional fishing content" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormDescription>Explain when this award should be given</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="iconUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/icon.png" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormDescription>URL to the award icon image</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="bassCoinsPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bass Coins Price</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} />
                      </FormControl>
                      <FormDescription>Cost in Bass Coins</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="tier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Award Tier</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a tier" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {AWARD_TIERS.map((tier) => (
                            <SelectItem key={tier} value={tier}>
                              {tier.charAt(0).toUpperCase() + tier.slice(1)} {getTierEmoji(tier)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>The prestige level of this award</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 mt-6">
                      <div className="space-y-0.5">
                        <FormLabel>Active Status</FormLabel>
                        <FormDescription>Make this award available to users</FormDescription>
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

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditAward(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={updateAwardMutation.isPending}>
                  {updateAwardMutation.isPending ? "Updating..." : "Update Award"}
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
              This action will either delete the award if it has never been used, or deactivate it if it has been given to content.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteAwardId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAward} disabled={deleteAwardMutation.isPending}>
              {deleteAwardMutation.isPending ? "Processing..." : "Continue"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Individual award card component
function AwardCard({ 
  award, 
  onEdit, 
  onDelete 
}: { 
  award: AwardTypeFormValues; 
  onEdit: () => void; 
  onDelete: () => void;
}) {
  return (
    <Card className={`overflow-hidden ${!award.isActive ? 'opacity-60' : ''}`}>
      <CardHeader className={`bg-${award.tier} text-${award.tier}-foreground pb-2`}>
        <div className="flex justify-between items-start">
          <CardTitle className="flex items-center">
            {award.name} {getTierEmoji(award.tier)}
          </CardTitle>
          <div className="flex space-x-1">
            {!award.isActive && <Badge variant="outline">Inactive</Badge>}
            <Badge>{award.tier.charAt(0).toUpperCase() + award.tier.slice(1)}</Badge>
          </div>
        </div>
        <CardDescription className="text-foreground/70">
          {award.bassCoinsPrice} Bass Coins
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <p className="text-sm">{award.description || "No description available."}</p>
        {award.iconUrl && (
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-1">Icon:</p>
            <img 
              src={award.iconUrl} 
              alt={`${award.name} icon`}
              className="h-12 w-12 object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "https://placehold.co/48x48?text=Icon";
              }}
            />
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between border-t pt-4">
        <Button variant="ghost" size="sm" onClick={onEdit} target="_blank">
          Edit
        </Button>
        <Button variant="destructive" size="sm" onClick={onDelete} target="_blank">
          <Trash2Icon className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}